"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ADMIN_SWR_KEYS } from "@/lib/admin/swr";
import toast from "react-hot-toast";
import {
  RiAddLine,
  RiAlertFill,
  RiBriefcase2Fill,
  RiCheckLine,
  RiCloseLine,
  RiDeleteBin6Fill,
  RiExternalLinkLine,
  RiGroupFill,
  RiLinkM,
  RiMapPin2Fill,
  RiPencilFill,
  RiRefreshLine,
  RiSaveFill,
  RiSparklingFill,
  RiWhatsappFill,
} from "react-icons/ri";
import Modal from "@/app/components/Modal";
import Checkbox from "@/app/components/Checkbox";
import SelectMenu from "@/app/components/SelectMenu";
import LocationTagInput from "@/app/components/LocationTagInput";
import { JOB_CATEGORIES } from "@/data/categories";
import {
  COMMUNITY_REGIONS,
  DEFAULT_COMMUNITY_SETTINGS,
  type CommunityGroupRecord,
  type CommunitySettings,
} from "@/lib/community/constants";
import {
  findMatchingCanonicalCities,
  getStatesForCountry,
  resolveLocationAliases,
} from "@/lib/supabase/locations-data";

type StatusFilter = "all" | "dedicated" | "fallback" | "inactive";

export default function AdminCommunitiesPage() {
  const [refreshing, setRefreshing] = useState(false);

  const [commonLinkDraft, setCommonLinkDraft] = useState(
    DEFAULT_COMMUNITY_SETTINGS.commonInviteLink,
  );
  const [channelLinkDraft, setChannelLinkDraft] = useState(
    DEFAULT_COMMUNITY_SETTINGS.updatesChannelLink,
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [locDropdownOpen, setLocDropdownOpen] = useState(false);
  const [locHighlightIdx, setLocHighlightIdx] = useState(-1);
  const locBoxRef = useRef<HTMLDivElement>(null);
  const locInputRef = useRef<HTMLInputElement>(null);

  // Inline invite-link edits keyed by group id
  const [linkDrafts, setLinkDrafts] = useState<Record<string, string>>({});
  const [savingGroupId, setSavingGroupId] = useState<string | null>(null);

  // Add / Edit modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<CommunityGroupRecord | null>(
    null,
  );
  const [formCategory, setFormCategory] = useState<string>(JOB_CATEGORIES[0]);
  const [formApplyAllCategories, setFormApplyAllCategories] = useState(false);
  const [formRegionPreset, setFormRegionPreset] = useState<string>("");
  const [formRegionKey, setFormRegionKey] = useState("");
  const [formGroupName, setFormGroupName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formInviteLink, setFormInviteLink] = useState("");
  const [formStateMatches, setFormStateMatches] = useState<string[]>([]);
  const [formIsRemote, setFormIsRemote] = useState(false);
  const [formIsOtherStates, setFormIsOtherStates] = useState(false);
  const [formIsActive, setFormIsActive] = useState(true);
  const [submittingForm, setSubmittingForm] = useState(false);

  const {
    data: overviewData,
    isLoading: overviewLoading,
    mutate: mutateCommunities,
  } = useSWR<Record<string, unknown>>(ADMIN_SWR_KEYS.communities, {
    onError: () => {
      toast.error("Could not load community data");
    },
  });

  const loading = overviewLoading && overviewData === undefined;
  const tableMissing = Boolean(overviewData?.tableMissing);
  const settings: CommunitySettings = useMemo(
    () =>
      (overviewData?.settings as CommunitySettings | undefined) ||
      DEFAULT_COMMUNITY_SETTINGS,
    [overviewData],
  );
  const groups: CommunityGroupRecord[] = useMemo(
    () =>
      Array.isArray(overviewData?.groups)
        ? (overviewData.groups as CommunityGroupRecord[])
        : [],
    [overviewData],
  );
  const jobCounts = useMemo(
    () =>
      (overviewData?.jobCountsByCategory as Record<string, number> | undefined) ||
      {},
    [overviewData],
  );
  const candidateCounts = useMemo(
    () =>
      (overviewData?.candidateCountsByCategory as
        | Record<string, number>
        | undefined) || {},
    [overviewData],
  );

  const prevSyncedOverviewRef = useRef<{
    commonInviteLink: string;
    updatesChannelLink: string;
    groupLinks: Record<string, string>;
    initialized: boolean;
  }>({
    commonInviteLink: DEFAULT_COMMUNITY_SETTINGS.commonInviteLink,
    updatesChannelLink: DEFAULT_COMMUNITY_SETTINGS.updatesChannelLink,
    groupLinks: {},
    initialized: false,
  });

  useEffect(() => {
    if (!overviewData) return;
    const prevSynced = prevSyncedOverviewRef.current;

    setCommonLinkDraft((current) =>
      !prevSynced.initialized || current === prevSynced.commonInviteLink
        ? settings.commonInviteLink
        : current,
    );
    setChannelLinkDraft((current) =>
      !prevSynced.initialized || current === prevSynced.updatesChannelLink
        ? settings.updatesChannelLink
        : current,
    );

    const nextGroupLinks: Record<string, string> = {};
    for (const g of groups) {
      nextGroupLinks[g.id] = g.inviteLink || "";
    }

    setLinkDrafts((current) => {
      const updated: Record<string, string> = {};
      for (const g of groups) {
        const nextVal = g.inviteLink || "";
        const prevVal = prevSynced.groupLinks[g.id];
        const curVal = current[g.id];
        updated[g.id] =
          !prevSynced.initialized ||
          curVal === undefined ||
          curVal === prevVal
            ? nextVal
            : curVal;
      }
      return updated;
    });

    prevSyncedOverviewRef.current = {
      commonInviteLink: settings.commonInviteLink,
      updatesChannelLink: settings.updatesChannelLink,
      groupLinks: nextGroupLinks,
      initialized: true,
    };
  }, [overviewData, settings, groups]);

  const loadOverview = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      try {
        await mutateCommunities();
      } catch (err) {
        console.error(err);
        toast.error("Could not load community data");
      } finally {
        setRefreshing(false);
      }
    },
    [mutateCommunities],
  );

  const stats = useMemo(() => {
    let dedicated = 0;
    let fallback = 0;
    let inactive = 0;
    for (const g of groups) {
      if (!g.isActive) inactive++;
      if (g.isCommonFallback) fallback++;
      else dedicated++;
    }
    return {
      total: groups.length,
      dedicated,
      fallback,
      inactive,
    };
  }, [groups]);

  const settingsDirty =
    commonLinkDraft.trim() !== settings.commonInviteLink.trim() ||
    channelLinkDraft.trim() !== settings.updatesChannelLink.trim();

  const allCategoryOptions = useMemo(() => {
    const known = new Set<string>(JOB_CATEGORIES);
    for (const g of groups) {
      if (g.category) known.add(g.category);
    }
    return Array.from(known);
  }, [groups]);

  useEffect(() => {
    if (!locDropdownOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        locBoxRef.current &&
        !locBoxRef.current.contains(event.target as Node)
      ) {
        setLocDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [locDropdownOpen]);

  const locationSuggestions = useMemo(() => {
    const options: Array<{ label: string; value: string; meta: string }> = [];
    const seen = new Set<string>();
    const add = (label: string, value: string, meta: string) => {
      const key = value.toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      options.push({ label, value, meta });
    };

    for (const r of COMMUNITY_REGIONS) {
      const shortName = r.name.replace(/\s*(?:Jobs\s*Group|Jobs)$/i, "").trim();
      add(shortName, shortName, r.description);
    }

    for (const g of groups) {
      const shortName = g.groupName.replace(/\s*(?:Jobs\s*Group|Jobs)$/i, "").trim();
      add(shortName, shortName, g.description || "Community region");
      for (const kw of g.stateMatches) {
        add(kw, kw, `Matches ${shortName}`);
      }
    }

    const q = search.trim().toLowerCase();
    if (!q) {
      return options.slice(0, 12);
    }

    // Add matching canonical cities & Indian states when searching
    for (const st of getStatesForCountry("IN")) {
      if (st.name.toLowerCase().includes(q) || st.code.toLowerCase() === q) {
        add(st.name, st.name, "State · India");
      }
    }
    for (const c of findMatchingCanonicalCities(q)) {
      add(`${c.name}, ${c.state}`, c.name, `City · ${c.state}`);
    }

    const aliases = resolveLocationAliases(q);
    return options
      .filter((opt) => {
        const hay = `${opt.label} ${opt.value} ${opt.meta}`.toLowerCase();
        return hay.includes(q) || aliases.some((a) => hay.includes(a));
      })
      .slice(0, 12);
  }, [groups, search]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const aliases = q ? resolveLocationAliases(q) : [];
    return groups.filter((g) => {
      if (categoryFilter !== "all" && g.category !== categoryFilter) {
        return false;
      }
      if (statusFilter === "dedicated" && g.isCommonFallback) return false;
      if (statusFilter === "fallback" && !g.isCommonFallback) return false;
      if (statusFilter === "inactive" && g.isActive) return false;
      if (!q) return true;
      const locHaystack = [
        g.groupName,
        g.description,
        g.isRemote ? "remote" : "",
        ...g.stateMatches,
      ]
        .join(" ")
        .toLowerCase();
      return (
        locHaystack.includes(q) || aliases.some((a) => locHaystack.includes(a))
      );
    });
  }, [groups, categoryFilter, statusFilter, search]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/communities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_settings",
          commonInviteLink: commonLinkDraft,
          updatesChannelLink: channelLinkDraft,
          updatesChannelName: settings.updatesChannelName,
          updatesChannelDescription: settings.updatesChannelDescription,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save settings");
      toast.success("Common fallback & channel links updated");
      await loadOverview(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/admin/communities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed_defaults" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to seed groups");
      toast.success("Synced default 15 categories × 9 regions");
      await loadOverview(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Seed failed");
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveInlineLink = async (group: CommunityGroupRecord) => {
    const nextLink = (linkDrafts[group.id] ?? "").trim();
    setSavingGroupId(group.id);
    try {
      const res = await fetch("/api/admin/communities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: group.id,
          inviteLink: nextLink,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update link");
      toast.success(
        nextLink
          ? `Saved dedicated link for ${group.groupName}`
          : `${group.groupName} now uses the common link`,
      );
      await loadOverview(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSavingGroupId(null);
    }
  };

  const handleToggleActive = async (group: CommunityGroupRecord) => {
    setSavingGroupId(group.id);
    try {
      const res = await fetch("/api/admin/communities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: group.id,
          isActive: !group.isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to toggle visibility");
      toast.success(
        !group.isActive
          ? `${group.groupName} is now live`
          : `${group.groupName} hidden from public`,
      );
      await loadOverview(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Toggle failed");
    } finally {
      setSavingGroupId(null);
    }
  };

  const openCreateModal = () => {
    setEditingGroup(null);
    setFormCategory(
      categoryFilter !== "all" ? categoryFilter : JOB_CATEGORIES[0],
    );
    setFormApplyAllCategories(false);
    setFormRegionPreset("");
    setFormRegionKey("");
    setFormGroupName("");
    setFormDescription("");
    setFormInviteLink("");
    setFormStateMatches([]);
    setFormIsRemote(false);
    setFormIsOtherStates(false);
    setFormIsActive(true);
    setEditorOpen(true);
  };

  const applyRegionPreset = (regionKey: string) => {
    setFormRegionPreset(regionKey);
    const preset = COMMUNITY_REGIONS.find((r) => r.regionKey === regionKey);
    if (!preset) return;
    setFormRegionKey(preset.regionKey);
    setFormGroupName(preset.name);
    setFormDescription(preset.description);
    setFormStateMatches(preset.stateMatches);
    setFormIsRemote(preset.isRemote);
    setFormIsOtherStates(preset.isOtherStates);
  };

  const openEditModal = (group: CommunityGroupRecord) => {
    setEditingGroup(group);
    setFormCategory(group.category);
    setFormApplyAllCategories(false);
    setFormRegionPreset(group.regionKey);
    setFormRegionKey(group.regionKey);
    setFormGroupName(group.groupName);
    setFormDescription(group.description);
    setFormInviteLink(group.inviteLink || "");
    setFormStateMatches(group.stateMatches);
    setFormIsRemote(group.isRemote);
    setFormIsOtherStates(group.isOtherStates);
    setFormIsActive(group.isActive);
    setEditorOpen(true);
  };

  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingForm(true);
    try {
      const payload = {
        ...(editingGroup ? { id: editingGroup.id } : {}),
        ...(!editingGroup && formApplyAllCategories
          ? {
              applyToAllCategories: true,
              categories: allCategoryOptions,
            }
          : {}),
        category: formCategory,
        regionKey: formRegionKey || formGroupName,
        groupName: formGroupName,
        description: formDescription,
        inviteLink: formInviteLink,
        stateMatches: formStateMatches,
        isRemote: formIsRemote,
        isOtherStates: formIsOtherStates,
        isActive: formIsActive,
      };

      const res = await fetch("/api/admin/communities", {
        method: editingGroup ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save group");

      toast.success(
        editingGroup
          ? "Community group updated"
          : formApplyAllCategories
            ? `Region added across ${json.createdCount ?? allCategoryOptions.length} categories`
            : "Community group created",
      );
      setEditorOpen(false);
      await loadOverview(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleDeleteGroup = async (group: CommunityGroupRecord) => {
    if (
      !window.confirm(
        `Delete "${group.groupName}" under ${group.category}?`,
      )
    ) {
      return;
    }

    setSavingGroupId(group.id);
    try {
      const res = await fetch(
        `/api/admin/communities?id=${encodeURIComponent(group.id)}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete group");
      toast.success("Community group deleted");
      setEditorOpen(false);
      await loadOverview(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setSavingGroupId(null);
    }
  };

  return (
    <div className="flex-1 bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-[1360px] space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Top bar */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-control bg-brand-soft text-brand">
                <RiWhatsappFill className="h-4 w-4" />
              </span>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                  WhatsApp Communities
                </h1>
                <p className="text-xs text-text-secondary sm:text-sm">
                  Manage state &amp; field groups linked to job listings and candidate categories.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/communities"
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
            >
              <span>View Public Page</span>
              <RiExternalLinkLine size={13} />
            </Link>
            <button
              type="button"
              onClick={() => void loadOverview(true)}
              disabled={refreshing}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
            >
              <RiRefreshLine
                size={13}
                className={refreshing ? "animate-spin text-brand" : ""}
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              disabled={tableMissing}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-control bg-brand px-3.5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:opacity-50"
            >
              <RiAddLine size={14} />
              <span>Add Group</span>
            </button>
          </div>
        </header>

        {/* Table missing notice */}
        {tableMissing && (
          <div className="flex flex-col gap-3 rounded-card border border-status-warning-border bg-status-warning-bg p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <RiAlertFill
                size={16}
                className="mt-0.5 shrink-0 text-status-warning"
              />
              <div>
                <p className="text-sm font-semibold text-text-primary">
                  Database tables not created yet
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Run migration{" "}
                  <code className="rounded bg-surface-card px-1.5 py-0.5 font-mono text-2xs">
                    supabase/migrations/20261202000001_create_community_groups.sql
                  </code>{" "}
                  in your Supabase SQL editor to enable database group management.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Stats strip */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-card bg-surface-card p-4 shadow-2xs">
            <p className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Total Groups
            </p>
            <p className="mt-1.5 text-2xl font-bold text-text-primary">
              {loading ? "—" : stats.total}
            </p>
          </div>
          <div className="rounded-card bg-surface-card p-4 shadow-2xs">
            <p className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Dedicated Links
            </p>
            <p className="mt-1.5 text-2xl font-bold text-brand">
              {loading ? "—" : stats.dedicated}
            </p>
          </div>
          <div className="rounded-card bg-surface-card p-4 shadow-2xs">
            <p className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Using Common Link
            </p>
            <p className="mt-1.5 text-2xl font-bold text-text-primary">
              {loading ? "—" : stats.fallback}
            </p>
          </div>
          <div className="rounded-card bg-surface-card p-4 shadow-2xs">
            <p className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Hidden
            </p>
            <p className="mt-1.5 text-2xl font-bold text-text-secondary">
              {loading ? "—" : stats.inactive}
            </p>
          </div>
        </section>

        {/* Default Group & Channel Links */}
        <section className="rounded-card bg-surface-card p-5 shadow-2xs">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">
                Default Group &amp; Channel Links
              </h2>
              <p className="text-xs text-text-muted">
                Groups without their own link automatically use this default WhatsApp group link.
              </p>
            </div>
            {!tableMissing && groups.length < 135 && (
              <button
                type="button"
                onClick={handleSeedDefaults}
                disabled={seeding}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-control bg-brand-soft px-3 text-xs font-semibold text-brand transition hover:bg-brand-soft-hover disabled:opacity-50"
              >
                <RiSparklingFill size={13} />
                <span>{seeding ? "Syncing..." : "Restore Missing Groups"}</span>
              </button>
            )}
          </div>

          <form
            onSubmit={handleSaveSettings}
            className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          >
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-text-secondary">
                Default WhatsApp Group Link (fallback)
              </span>
              <input
                type="url"
                value={commonLinkDraft}
                onChange={(e) => setCommonLinkDraft(e.target.value)}
                placeholder="https://chat.whatsapp.com/..."
                disabled={tableMissing}
                className="h-9 w-full rounded-control bg-surface-subtle px-3 text-xs text-text-primary outline-none transition focus:bg-surface-card focus:ring-2 focus:ring-brand/40 disabled:opacity-60"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-text-secondary">
                Updates Channel Link
              </span>
              <input
                type="url"
                value={channelLinkDraft}
                onChange={(e) => setChannelLinkDraft(e.target.value)}
                placeholder="https://whatsapp.com/channel/..."
                disabled={tableMissing}
                className="h-9 w-full rounded-control bg-surface-subtle px-3 text-xs text-text-primary outline-none transition focus:bg-surface-card focus:ring-2 focus:ring-brand/40 disabled:opacity-60"
              />
            </label>

            <button
              type="submit"
              disabled={!settingsDirty || savingSettings || tableMissing}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RiSaveFill size={13} />
              <span>{savingSettings ? "Saving..." : "Save Links"}</span>
            </button>
          </form>
        </section>

        {/* Filter Toolbar + Category Demand Summary */}
        <section className="rounded-card bg-surface-card p-5 shadow-2xs space-y-4">
          <div className="grid gap-3 md:grid-cols-[1.2fr_1fr_auto]">
            <div ref={locBoxRef} className="relative">
              <RiMapPin2Fill
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand"
              />
              <input
                ref={locInputRef}
                type="text"
                role="combobox"
                aria-expanded={locDropdownOpen}
                aria-controls="admin-community-location-listbox"
                aria-autocomplete="list"
                value={search}
                onFocus={() => setLocDropdownOpen(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setLocDropdownOpen(true);
                  setLocHighlightIdx(-1);
                }}
                onKeyDown={(e) => {
                  if (!locDropdownOpen) {
                    if (e.key === "ArrowDown") {
                      setLocDropdownOpen(true);
                      e.preventDefault();
                    }
                    return;
                  }
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setLocHighlightIdx((prev) =>
                      locationSuggestions.length > 0
                        ? (prev + 1) % locationSuggestions.length
                        : -1,
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setLocHighlightIdx((prev) =>
                      locationSuggestions.length > 0
                        ? prev <= 0
                          ? locationSuggestions.length - 1
                          : prev - 1
                        : -1,
                    );
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    if (
                      locHighlightIdx >= 0 &&
                      locHighlightIdx < locationSuggestions.length
                    ) {
                      setSearch(locationSuggestions[locHighlightIdx].value);
                    }
                    setLocDropdownOpen(false);
                  } else if (e.key === "Escape") {
                    setLocDropdownOpen(false);
                  }
                }}
                placeholder="Search state, city, or region..."
                className="h-9 w-full rounded-control bg-surface-subtle pl-9 pr-8 text-xs text-text-primary outline-none transition focus:bg-surface-card focus:ring-2 focus:ring-brand/40"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setLocHighlightIdx(-1);
                    setLocDropdownOpen(true);
                    locInputRef.current?.focus();
                  }}
                  aria-label="Clear location search"
                  className="absolute right-2 top-1/2 grid h-5 w-5 -translate-y-1/2 cursor-pointer place-items-center rounded-pill text-text-muted transition hover:bg-surface-muted hover:text-text-primary"
                >
                  <RiCloseLine size={12} />
                </button>
              )}

              {locDropdownOpen && (
                <div
                  id="admin-community-location-listbox"
                  role="listbox"
                  className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-panel bg-surface-card shadow-modal ring-1 ring-surface-muted"
                >
                  <div className="flex items-center justify-between bg-surface-subtle/60 px-3 py-1.5 text-3xs font-semibold uppercase tracking-wider text-text-muted">
                    <span>Suggested Locations</span>
                    <span className="font-normal normal-case tracking-normal">
                      {locationSuggestions.length} found
                    </span>
                  </div>
                  <div className="max-h-60 overflow-y-auto overscroll-contain p-1.5 no-scrollbar">
                    {locationSuggestions.length === 0 ? (
                      <p className="px-3 py-3 text-center text-xs text-text-muted">
                        No matching locations
                      </p>
                    ) : (
                      locationSuggestions.map((item, idx) => {
                        const isSelected =
                          search.trim().toLowerCase() ===
                          item.value.toLowerCase();
                        const isHighlighted = idx === locHighlightIdx;
                        return (
                          <button
                            key={`${item.value}-${item.meta}`}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onMouseEnter={() => setLocHighlightIdx(idx)}
                            onClick={() => {
                              setSearch(item.value);
                              setLocDropdownOpen(false);
                            }}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-card px-2.5 py-2 text-left transition-colors ${
                              isSelected
                                ? "bg-brand-soft text-brand"
                                : isHighlighted
                                  ? "bg-surface-subtle text-text-primary"
                                  : "text-text-primary hover:bg-surface-subtle"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <RiMapPin2Fill
                                size={13}
                                className={
                                  isSelected
                                    ? "shrink-0 text-brand"
                                    : "shrink-0 text-text-secondary"
                                }
                              />
                              <span className="min-w-0">
                                <span className="block truncate text-xs font-medium">
                                  {item.label}
                                </span>
                                {item.meta && (
                                  <span className="block truncate text-3xs text-text-muted">
                                    {item.meta}
                                  </span>
                                )}
                              </span>
                            </span>
                            {isSelected && (
                              <RiCheckLine size={13} className="shrink-0 text-brand" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <SelectMenu
              compact
              value={categoryFilter}
              onChange={setCategoryFilter}
              placeholder="All Categories"
              searchPlaceholder="Search category..."
              options={[
                {
                  label: `All Categories (${allCategoryOptions.length})`,
                  value: "all",
                  meta: `${groups.length} total groups`,
                },
                ...allCategoryOptions.map((cat) => ({
                  label: cat,
                  value: cat,
                  meta: `Jobs: ${jobCounts[cat] || 0} · Candidates: ${candidateCounts[cat] || 0}`,
                })),
              ]}
            />

            <div className="flex flex-wrap items-center gap-1 rounded-control bg-surface-subtle p-1">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "dedicated", label: "Dedicated" },
                  { id: "fallback", label: "Common" },
                  { id: "inactive", label: "Hidden" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`cursor-pointer rounded-control px-2.5 py-1 text-2xs font-semibold transition ${
                    statusFilter === tab.id
                      ? "bg-surface-card text-brand shadow-2xs"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {categoryFilter !== "all" && (
            <div className="flex flex-wrap items-center gap-4 rounded-control bg-surface-subtle px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-text-primary">
                {categoryFilter}
              </span>
              <span className="inline-flex items-center gap-1.5 text-text-secondary">
                <RiBriefcase2Fill size={13} className="text-brand" />
                {jobCounts[categoryFilter] || 0} live jobs
              </span>
              <span className="inline-flex items-center gap-1.5 text-text-secondary">
                <RiGroupFill size={13} className="text-brand" />
                {candidateCounts[categoryFilter] || 0} candidate profiles
              </span>
            </div>
          )}

          {/* Groups List */}
          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="flex animate-pulse flex-col gap-3 rounded-card bg-surface-subtle/65 p-3.5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-24 rounded-control bg-surface-muted" />
                      <div className="h-3 w-16 rounded-control bg-surface-card" />
                    </div>
                    <div className="h-4 w-56 max-w-full rounded-control bg-surface-muted" />
                  </div>
                  <div className="flex items-center gap-2 lg:w-[420px]">
                    <div className="h-8 flex-1 rounded-control bg-surface-card" />
                    <div className="h-8 w-16 rounded-control bg-surface-muted" />
                    <div className="h-8 w-8 rounded-control bg-surface-card" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="rounded-control bg-surface-subtle p-8 text-center">
              <p className="text-sm font-semibold text-text-primary">
                {tableMissing
                  ? "Waiting for Supabase migration"
                  : "No community groups match your filters"}
              </p>
              <p className="mt-1 text-xs text-text-muted">
                {tableMissing
                  ? "Apply the community_groups migration SQL, then click Refresh."
                  : "Try clearing filters or seed default groups above."}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredGroups.map((group) => {
                const draftVal = linkDrafts[group.id] ?? "";
                const isDirty = draftVal.trim() !== (group.inviteLink || "");
                const isBusy = savingGroupId === group.id;

                return (
                  <div
                    key={group.id}
                    className={`flex flex-col gap-3 rounded-card p-3.5 transition lg:flex-row lg:items-center lg:justify-between ${
                      group.isActive
                        ? "bg-surface-subtle/65"
                        : "bg-surface-subtle/35 opacity-70"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-2xs font-semibold text-brand">
                          {group.category}
                        </span>
                        <span
                          className={`text-3xs font-semibold ${
                            group.isCommonFallback
                              ? "text-text-muted"
                              : "text-status-success"
                          }`}
                        >
                          {group.isCommonFallback
                            ? "Using common link"
                            : "Dedicated link"}
                        </span>
                        {!group.isActive && (
                          <span className="text-3xs font-semibold text-status-warning">
                            Hidden
                          </span>
                        )}
                        <span className="text-3xs text-text-muted">
                          Jobs: {jobCounts[group.category] || 0} · Candidates:{" "}
                          {candidateCounts[group.category] || 0}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-baseline gap-2">
                        <h3 className="text-sm font-semibold text-text-primary">
                          {group.groupName}
                        </h3>
                        {group.description && (
                          <span className="text-xs text-text-muted">
                            {group.description}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Inline link editor + actions */}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:w-[480px]">
                      <div className="relative flex-1">
                        <RiLinkM
                          size={13}
                          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted"
                        />
                        <input
                          type="url"
                          value={draftVal}
                          onChange={(e) =>
                            setLinkDrafts((prev) => ({
                              ...prev,
                              [group.id]: e.target.value,
                            }))
                          }
                          placeholder={`Common link (${settings.commonInviteLink.slice(0, 34)}...)`}
                          className="h-8 w-full rounded-control bg-surface-card pl-8 pr-2.5 text-xs text-text-primary outline-none transition focus:ring-2 focus:ring-brand/40"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!isDirty || isBusy}
                          onClick={() => void handleSaveInlineLink(group)}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-control bg-brand px-2.5 text-2xs font-semibold text-text-inverse transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <RiCheckLine size={12} />
                          <span>Save</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleActive(group)}
                          className="inline-flex h-8 cursor-pointer items-center rounded-control bg-surface-card px-2.5 text-2xs font-semibold text-text-secondary transition hover:text-brand"
                          title={group.isActive ? "Hide from public" : "Show on public"}
                        >
                          {group.isActive ? "Hide" : "Show"}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEditModal(group)}
                          aria-label={`Edit ${group.groupName}`}
                          className="grid h-8 w-8 cursor-pointer place-items-center rounded-control bg-surface-card text-text-secondary transition hover:text-brand"
                        >
                          <RiPencilFill size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Create / Edit Group Modal */}
      <Modal
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingGroup ? "Edit Community Group" : "Add Community Group"}
        description="Leave Invite Link empty to inherit your global common WhatsApp link."
        maxWidth="md"
      >
        <form onSubmit={handleSubmitModal} className="space-y-4">
          {!editingGroup && (
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-card bg-brand-soft/60 px-3 py-2.5 text-xs">
              <span>
                <span className="block font-semibold text-text-primary">
                  Add region to all {allCategoryOptions.length} categories
                </span>
                <span className="block text-3xs text-text-muted">
                  Creates this region across every category in one click
                </span>
              </span>
              <Checkbox
                checked={formApplyAllCategories}
                onChange={(e) => setFormApplyAllCategories(e.target.checked)}
              />
            </label>
          )}

          <SelectMenu
            label="Job / Candidate Category"
            value={formCategory}
            onChange={setFormCategory}
            disabled={!editingGroup && formApplyAllCategories}
            placeholder={
              formApplyAllCategories
                ? `All ${allCategoryOptions.length} categories`
                : "Select category"
            }
            searchPlaceholder="Search category..."
            options={allCategoryOptions.map((cat) => ({
              label: cat,
              value: cat,
              meta: `${jobCounts[cat] || 0} jobs · ${candidateCounts[cat] || 0} candidates`,
            }))}
          />

          {!editingGroup && (
            <SelectMenu
              label="Quick Region Suggestion (optional)"
              value={formRegionPreset}
              onChange={applyRegionPreset}
              placeholder="Pick a region template or enter custom below..."
              searchPlaceholder="Search region..."
              options={COMMUNITY_REGIONS.map((region) => ({
                label: region.name,
                value: region.regionKey,
                meta: region.description,
              }))}
            />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-text-secondary">
                Group Name
              </span>
              <input
                type="text"
                required
                value={formGroupName}
                onChange={(e) => setFormGroupName(e.target.value)}
                placeholder="e.g. Kerala Jobs Group"
                className="h-9 w-full rounded-control bg-surface-subtle px-3 text-xs text-text-primary outline-none focus:ring-2 focus:ring-brand/40"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-text-secondary">
                Region Key (unique per category)
              </span>
              <input
                type="text"
                value={formRegionKey}
                onChange={(e) => setFormRegionKey(e.target.value)}
                disabled={Boolean(editingGroup)}
                placeholder="e.g. kerala"
                className="h-9 w-full rounded-control bg-surface-subtle px-3 text-xs text-text-primary outline-none focus:ring-2 focus:ring-brand/40 disabled:opacity-60"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-text-secondary">
              Description (cities / scope)
            </span>
            <input
              type="text"
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="e.g. Kochi, Kozhikode, Thiruvananthapuram"
              className="h-9 w-full rounded-control bg-surface-subtle px-3 text-xs text-text-primary outline-none focus:ring-2 focus:ring-brand/40"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-text-secondary">
              WhatsApp Invite Link (optional)
            </span>
            <input
              type="url"
              value={formInviteLink}
              onChange={(e) => setFormInviteLink(e.target.value)}
              placeholder="Leave empty to use common fallback link"
              className="h-9 w-full rounded-control bg-surface-subtle px-3 text-xs text-text-primary outline-none focus:ring-2 focus:ring-brand/40"
            />
          </label>

          <LocationTagInput
            label="State & City Match Keywords"
            values={formStateMatches}
            onChange={setFormStateMatches}
            placeholder="Type any state or city (e.g. Gujarat, Ahmedabad, Kochi)..."
          />

          <div className="flex flex-wrap gap-4 pt-1 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <Checkbox
                checked={formIsRemote}
                onChange={(e) => setFormIsRemote(e.target.checked)}
              />
              <span>Remote group</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <Checkbox
                checked={formIsOtherStates}
                onChange={(e) => setFormIsOtherStates(e.target.checked)}
              />
              <span>Other-states catch-all</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <Checkbox
                checked={formIsActive}
                onChange={(e) => setFormIsActive(e.target.checked)}
              />
              <span>Active (publicly visible)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {editingGroup ? (
              <button
                type="button"
                disabled={savingGroupId === editingGroup.id}
                onClick={() => void handleDeleteGroup(editingGroup)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-control px-3 text-xs font-semibold text-status-error transition hover:bg-status-error-bg disabled:opacity-50"
              >
                <RiDeleteBin6Fill size={13} />
                <span>Delete Group</span>
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="h-9 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-secondary transition hover:text-text-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingForm}
                className="h-9 cursor-pointer rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover disabled:opacity-50"
              >
                {submittingForm
                  ? "Saving..."
                  : editingGroup
                    ? "Save Changes"
                    : formApplyAllCategories
                      ? `Create Across ${allCategoryOptions.length} Categories`
                      : "Create Group"}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
