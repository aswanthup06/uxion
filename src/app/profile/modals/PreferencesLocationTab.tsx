"use client";

import {
  RiAddLine,
  RiCheckLine,
  RiCloseLine,
  RiComputerFill,
} from "react-icons/ri";
import LocationInput from "../LocationInput";

interface PreferencesLocationTabProps {
  targetLocationsList: string[];
  maxLocations: number;
  newLocationInput: string;
  workModesList: string[];
  onLocationInputChange: (val: string) => void;
  onAddLocation: (val: string) => void;
  onRemoveLocation: (loc: string) => void;
  onClearLocations: () => void;
  onToggleWorkMode: (mode: string) => void;
}

export default function PreferencesLocationTab({
  targetLocationsList,
  maxLocations,
  newLocationInput,
  workModesList,
  onLocationInputChange,
  onAddLocation,
  onRemoveLocation,
  onClearLocations,
  onToggleWorkMode,
}: PreferencesLocationTabProps) {
  return (
    <>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Target Locations (Up to {maxLocations})
            </label>
            <p className="text-2xs text-text-muted">
              Search preferred cities or states (set Remote under Work Mode below).
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-2xs font-medium text-text-muted">
              {targetLocationsList.length}/{maxLocations}
            </span>
            {targetLocationsList.length > 0 && (
              <button
                type="button"
                onClick={onClearLocations}
                className="text-2xs text-text-muted hover:text-status-error transition cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {targetLocationsList.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {targetLocationsList.map((loc) => {
              const isRemote = loc.toLowerCase().includes("remote");
              return (
                <span
                  key={loc}
                  className={`inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-medium ${
                    isRemote
                      ? "border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-300"
                      : "border-transparent bg-surface-card text-text-primary"
                  }`}
                >
                  {isRemote && <RiComputerFill size={11} />}
                  <span>{loc}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveLocation(loc)}
                    className="text-text-muted hover:text-status-error transition cursor-pointer"
                  >
                    <RiCloseLine size={12} />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        <div className="flex gap-2 items-center">
          <div className="flex-1">
            <LocationInput
              includeStates
              value={newLocationInput}
              onChange={onLocationInputChange}
              onSelectOption={onAddLocation}
              placeholder="Search city or state (e.g. Kerala, Bengaluru, Kochi...)"
            />
          </div>
          <button
            type="button"
            disabled={!newLocationInput.trim()}
            onClick={() => onAddLocation(newLocationInput)}
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RiAddLine size={13} className="mr-1" />
            Add
          </button>
        </div>
      </div>

      <div className="space-y-2.5 border-t border-border-subtle pt-5">
        <div>
          <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
            Work Mode Availability
          </label>
          <p className="text-2xs text-text-muted">
            Select all work styles you are open to.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {(["Remote", "Hybrid", "On-site"] as const).map((mode) => {
            const isSelected = workModesList.includes(mode);
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onToggleWorkMode(mode)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-control px-4 py-2 text-xs font-semibold transition ${
                  isSelected
                    ? "bg-brand text-text-inverse shadow-subtle"
                    : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
                }`}
              >
                {isSelected ? (
                  <RiCheckLine size={13} />
                ) : (
                  <RiAddLine size={13} />
                )}
                <span>{mode}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
