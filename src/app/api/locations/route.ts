// src/app/api/locations/route.ts
// Public read-only API endpoint for global countries, states/regions, and cities.
// Serves hierarchical selectors with zero external API dependencies.

import { NextRequest, NextResponse } from "next/server";
import {
  COUNTRIES,
  getStatesForCountry,
  getCitiesForState,
  resolveLocationAliases,
  CANONICAL_CITIES,
} from "@/lib/supabase/locations-data";
import { State, City } from "country-state-city";

// Pre-compute India cities on the server to keep heavy geographic package out of client bundles
let cachedIndiaCities: Array<{ name: string; state: string; countryCode: string }> | null = null;

function getIndiaCscCities() {
  if (!cachedIndiaCities) {
    const states = State.getStatesOfCountry("IN") || [];
    const stateMap = new Map(states.map((s) => [s.isoCode, s.name]));
    cachedIndiaCities = (City.getCitiesOfCountry("IN") || []).map((c) => ({
      name: c.name,
      state: stateMap.get(c.stateCode) || c.stateCode,
      countryCode: "IN",
    }));
  }
  return cachedIndiaCities;
}

// Fast Levenshtein distance for typo-tolerant location search
function getLevenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i;
    for (let j = 1; j <= b.length; j++) {
      const val = a[i - 1] === b[j - 1] ? row[j - 1] : Math.min(row[j - 1], row[j], prev) + 1;
      row[j - 1] = prev;
      prev = val;
    }
    row[b.length] = prev;
  }
  return row[b.length];
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const country = searchParams.get("country");
    const state = searchParams.get("state");
    const query = searchParams.get("q");
    const type = searchParams.get("type");

    // 0. Extended cities endpoint (country-state-city served from server)
    if (type === "cities" || searchParams.get("cities") === "true") {
      if (!country || country.toUpperCase() === "IN") {
        const cities = getIndiaCscCities();
        if (query) {
          const qLower = query.trim().toLowerCase();
          const commaIdx = qLower.indexOf(",");
          const cityPart = commaIdx !== -1 ? qLower.slice(0, commaIdx).trim() : qLower;
          const statePart = commaIdx !== -1 ? qLower.slice(commaIdx + 1).trim() : "";

          const results: Array<{ name: string; state: string; countryCode: string }> = [];
          const seen = new Set<string>();

          const addResult = (name: string, state: string, countryCode: string) => {
            const key = `${name.toLowerCase()}::${state.toLowerCase()}`;
            if (!seen.has(key)) {
              seen.add(key);
              results.push({ name, state, countryCode });
            }
          };

          // Helper to check match against query or compound city/state
          const matches = (name: string, state: string, aliases: string[] = []) => {
            const nLower = name.toLowerCase();
            const sLower = state.toLowerCase();
            const fullLower = `${nLower}, ${sLower}`;

            if (fullLower.includes(qLower) || nLower.includes(qLower) || sLower.includes(qLower)) {
              return true;
            }
            if (cityPart && nLower.includes(cityPart)) {
              if (!statePart || sLower.includes(statePart)) return true;
            }
            return aliases.some((a) => {
              const aLower = a.toLowerCase();
              return aLower.includes(qLower) || aLower.includes(cityPart);
            });
          };

          // 1. Pass 1: Match canonical tech hubs & aliases first (e.g. Kochi, Bengaluru, Bangalore, Ernakulam, Gurgaon)
          for (const c of CANONICAL_CITIES) {
            if (matches(c.name, c.state, c.aliases)) {
              addResult(c.name, c.state, c.countryCode);
            }
          }

          // 2. Pass 2: Match extended tier-2/tier-3 Indian cities
          for (const c of cities) {
            if (results.length >= 30) break;
            if (matches(c.name, c.state)) {
              addResult(c.name, c.state, c.countryCode);
            }
          }

          // 3. Pass 3: Typo-tolerant / Fuzzy match if results are few and cityPart is >= 4 chars
          if (results.length < 5 && cityPart.length >= 4) {
            const maxDist = cityPart.length >= 7 ? 2 : 1;

            // Check canonical cities with fuzzy distance
            for (const c of CANONICAL_CITIES) {
              if (results.length >= 25) break;
              const nLower = c.name.toLowerCase();
              const dist = getLevenshteinDistance(cityPart, nLower);
              const aliasDists = c.aliases.map((a) => getLevenshteinDistance(cityPart, a.toLowerCase()));
              const minAliasDist = aliasDists.length ? Math.min(...aliasDists) : 99;

              if (dist <= maxDist || minAliasDist <= maxDist) {
                addResult(c.name, c.state, c.countryCode);
              }
            }

            // Check extended cities with fuzzy distance
            for (const c of cities) {
              if (results.length >= 25) break;
              const nLower = c.name.toLowerCase();
              if (getLevenshteinDistance(cityPart, nLower) <= maxDist) {
                addResult(c.name, c.state, c.countryCode);
              }
            }
          }

          return NextResponse.json(results, {
            headers: {
              "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
            },
          });
        }
        return NextResponse.json(cities, {
          headers: {
            "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
          },
        });
      }
    }

    // 1. Alias expansion search
    if (query) {
      const resolved = resolveLocationAliases(query);
      return NextResponse.json({ query, matchedTerms: resolved });
    }

    // 2. Cities for a state
    if (country && state) {
      const cities = getCitiesForState(country, state);
      return NextResponse.json(cities, {
        headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
      });
    }

    // 3. States for a country
    if (country) {
      const states = getStatesForCountry(country);
      return NextResponse.json(states, {
        headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
      });
    }

    // 4. All supported countries
    return NextResponse.json(COUNTRIES, {
      headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" },
    });
  } catch (error) {
    console.error("Error in /api/locations:", error);
    return NextResponse.json({ error: "Failed to load location data" }, { status: 500 });
  }
}
