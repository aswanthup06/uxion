"use client";

import { useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { RiBriefcase4Fill, RiCloseLine, RiMapPin2Fill } from "react-icons/ri";
import toast from "react-hot-toast";
import type { CandidateProfile } from "@/context/AuthContext";
import type { JobCategory } from "@/data/categories";
import { getCategoryForRole } from "@/data/roles";
import Modal from "@/app/components/Modal";
import CategorySelect from "../CategorySelect";
import RoleInput from "../RoleInput";
import PreferencesLocationTab from "./PreferencesLocationTab";
import {
  ModalFooterActions,
  saveProfilePatch,
} from "./profile-modal-helpers";

const MAX_CANDIDATE_CATEGORIES = 3;
const MAX_TARGET_ROLES = 5;
const MAX_TARGET_LOCATIONS = 5;

interface PreferencesModalProps {
  isOpen: boolean;
  profile: CandidateProfile | null;
  user: User;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function listsDiffer(current: string[], initial: string[]): boolean {
  if (current.length !== initial.length) return true;
  const a = current.map((v) => v.trim().toLowerCase());
  const b = initial.map((v) => v.trim().toLowerCase());
  return a.some((v, idx) => v !== b[idx]);
}

function buildRoleCategoryInit(roles: string[], categories: string[]) {
  const roleMap: Record<string, string> = {};
  for (const r of roles) {
    roleMap[r] = getCategoryForRole(r);
  }
  const roleCoveredCats = new Set(Object.values(roleMap));
  return {
    roleMap,
    manualCats: new Set(categories.filter((c) => !roleCoveredCats.has(c))),
  };
}

function PreferencesModalForm({
  profile,
  user,
  isSaving,
  onSavingChange,
  onClose,
  onSaved,
}: Omit<PreferencesModalProps, "isOpen"> & {
  isSaving: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const initialCategories =
    profile?.categories && profile.categories.length > 0
      ? profile.categories
      : (user.user_metadata?.categories as string[]) || [];
  const initialTargetRoles =
    profile?.target_roles && profile.target_roles.length > 0
      ? profile.target_roles
      : (user.user_metadata?.target_roles as string[]) || [];
  const initialTargetLocations =
    profile?.target_locations && profile.target_locations.length > 0
      ? profile.target_locations
      : (user.user_metadata?.target_locations as string[]) || [];
  const initialWorkModes =
    profile?.work_modes && profile.work_modes.length > 0
      ? profile.work_modes
      : (user.user_metadata?.work_modes as string[]) || ["Remote", "Hybrid"];

  const [preferencesTab, setPreferencesTab] = useState<"roles" | "location">(
    "roles"
  );
  const [categoriesList, setCategoriesList] =
    useState<string[]>(initialCategories);
  const [targetRolesList, setTargetRolesList] =
    useState<string[]>(initialTargetRoles);
  const [targetLocationsList, setTargetLocationsList] = useState<string[]>(
    initialTargetLocations
  );
  const [newLocationInput, setNewLocationInput] = useState("");
  const [workModesList, setWorkModesList] =
    useState<string[]>(initialWorkModes);

  const initMaps = useMemo(
    () => buildRoleCategoryInit(initialTargetRoles, initialCategories),
    // Snapshot initial role-category provenance once per modal open
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const roleCategoryMapRef = useRef<Record<string, string>>(initMaps.roleMap);
  const manualCategoriesRef = useRef<Set<string>>(initMaps.manualCats);

  const hasChanged =
    listsDiffer(categoriesList, initialCategories) ||
    listsDiffer(targetRolesList, initialTargetRoles) ||
    listsDiffer(targetLocationsList, initialTargetLocations) ||
    listsDiffer(workModesList, initialWorkModes);

  const addTargetRole = (val: string, explicitCategory?: JobCategory) => {
    const trimmed = val.replace(/,/g, "").trim();
    if (!trimmed) return;
    if (
      !targetRolesList.some((r) => r.toLowerCase() === trimmed.toLowerCase())
    ) {
      if (targetRolesList.length >= MAX_TARGET_ROLES) {
        toast.error(`You can select up to ${MAX_TARGET_ROLES} target roles`);
        return;
      }
      setTargetRolesList((prev) => [...prev, trimmed]);

      const matchedCategory = explicitCategory || getCategoryForRole(trimmed);
      roleCategoryMapRef.current[trimmed] = matchedCategory;
      setCategoriesList((prev) => {
        if (
          prev.includes(matchedCategory) ||
          prev.length >= MAX_CANDIDATE_CATEGORIES
        ) {
          return prev;
        }
        return [...prev, matchedCategory];
      });
    }
  };

  const removeTargetRole = (roleToRemove: string) => {
    const remainingRoles = targetRolesList.filter((r) => r !== roleToRemove);
    const removedCategory =
      roleCategoryMapRef.current[roleToRemove] ||
      getCategoryForRole(roleToRemove);
    delete roleCategoryMapRef.current[roleToRemove];

    setTargetRolesList(remainingRoles);

    const stillCoveredByRole = remainingRoles.some(
      (r) =>
        (roleCategoryMapRef.current[r] || getCategoryForRole(r)) ===
        removedCategory
    );
    if (!stillCoveredByRole && !manualCategoriesRef.current.has(removedCategory)) {
      setCategoriesList((prev) => prev.filter((c) => c !== removedCategory));
    }
  };

  const toggleCategory = (cat: string) => {
    if (categoriesList.includes(cat)) {
      manualCategoriesRef.current.delete(cat);
      setCategoriesList((prev) => prev.filter((c) => c !== cat));
      return;
    }
    if (categoriesList.length >= MAX_CANDIDATE_CATEGORIES) {
      toast.error(
        `You can select up to ${MAX_CANDIDATE_CATEGORIES} categories`
      );
      return;
    }
    manualCategoriesRef.current.add(cat);
    setCategoriesList((prev) => [...prev, cat]);
  };

  const addTargetLocation = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (
      !targetLocationsList.some(
        (l) => l.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      if (targetLocationsList.length >= MAX_TARGET_LOCATIONS) {
        toast.error(
          `You can select up to ${MAX_TARGET_LOCATIONS} target locations`
        );
        return;
      }
      setTargetLocationsList((prev) => [...prev, trimmed]);
    }
    setNewLocationInput("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasChanged || isSaving) return;

    onSavingChange(true);
    try {
      await saveProfilePatch({
        categories: categoriesList.filter(Boolean),
        target_roles: targetRolesList.filter(Boolean),
        target_locations: targetLocationsList.filter(Boolean),
        work_modes: workModesList.filter(Boolean),
      });
      await onSaved();
      toast.success("Profile updated successfully!");
      onClose();
    } catch (err: unknown) {
      console.error("Preferences save error:", err);
      toast.error(
        err instanceof Error ? err.message : "Failed to update profile"
      );
    } finally {
      onSavingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="border-b border-border-subtle bg-surface-subtle/30 px-5 py-2.5">
        <div className="grid grid-cols-2 gap-1.5 rounded-control bg-surface-base p-1 border border-border-subtle">
          <button
            type="button"
            onClick={() => setPreferencesTab("roles")}
            className={`flex items-center justify-center gap-2 rounded-control px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              preferencesTab === "roles"
                ? "bg-brand text-text-inverse shadow-subtle"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <RiBriefcase4Fill size={13} />
            <span>Roles &amp; Categories</span>
          </button>
          <button
            type="button"
            onClick={() => setPreferencesTab("location")}
            className={`flex items-center justify-center gap-2 rounded-control px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              preferencesTab === "location"
                ? "bg-brand text-text-inverse shadow-subtle"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <RiMapPin2Fill size={13} />
            <span>Location &amp; Work Mode</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6 max-h-[65vh]">
        {preferencesTab === "roles" ? (
          <>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
                    Target Roles (Up to {MAX_TARGET_ROLES})
                  </label>
                  <p className="text-2xs text-text-muted">
                    Search or type any role — matching categories are added automatically.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-2xs font-medium text-text-muted">
                    {targetRolesList.length}/{MAX_TARGET_ROLES}
                  </span>
                  {targetRolesList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setTargetRolesList([]);
                        roleCategoryMapRef.current = {};
                        setCategoriesList((prev) =>
                          prev.filter((c) => manualCategoriesRef.current.has(c))
                        );
                      }}
                      className="text-2xs text-text-muted hover:text-status-error transition cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {targetRolesList.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {targetRolesList.map((role) => (
                    <span
                      key={role}
                      className="inline-flex items-center gap-1.5 rounded-pill border border-brand/20 bg-brand-soft/40 px-2.5 py-1 text-xs font-medium text-brand"
                    >
                      <span>{role}</span>
                      <button
                        type="button"
                        onClick={() => removeTargetRole(role)}
                        className="text-brand/60 hover:text-status-error transition cursor-pointer"
                      >
                        <RiCloseLine size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <RoleInput
                selectedRoles={targetRolesList}
                onSelectRole={(title, category) => addTargetRole(title, category)}
              />
            </div>

            <div className="space-y-2.5 border-t border-border-subtle pt-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
                    Categories (Up to {MAX_CANDIDATE_CATEGORIES})
                  </label>
                  <p className="text-2xs text-text-muted">
                    Auto-selected from your roles — or add/remove manually.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-2xs font-medium text-text-muted">
                    {categoriesList.length}/{MAX_CANDIDATE_CATEGORIES}
                  </span>
                  {categoriesList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        manualCategoriesRef.current.clear();
                        setCategoriesList([]);
                      }}
                      className="text-2xs text-text-muted hover:text-status-error transition cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {categoriesList.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {categoriesList.map((cat, idx) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 rounded-pill border border-brand/20 bg-brand-soft/40 px-2.5 py-1 text-xs font-medium text-brand"
                    >
                      <span>{cat}</span>
                      {idx === 0 && categoriesList.length > 1 && (
                        <span className="rounded-pill bg-brand/15 px-1.5 py-0.2 text-[10px] font-semibold text-brand">
                          Primary
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className="text-brand/60 hover:text-status-error transition cursor-pointer"
                        aria-label={`Remove ${cat}`}
                      >
                        <RiCloseLine size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <CategorySelect
                selectedCategories={categoriesList}
                maxCategories={MAX_CANDIDATE_CATEGORIES}
                onToggleCategory={toggleCategory}
              />
            </div>
          </>
        ) : (
          <PreferencesLocationTab
            targetLocationsList={targetLocationsList}
            maxLocations={MAX_TARGET_LOCATIONS}
            newLocationInput={newLocationInput}
            workModesList={workModesList}
            onLocationInputChange={setNewLocationInput}
            onAddLocation={addTargetLocation}
            onRemoveLocation={(loc) =>
              setTargetLocationsList((prev) => prev.filter((l) => l !== loc))
            }
            onClearLocations={() => setTargetLocationsList([])}
            onToggleWorkMode={(mode) =>
              setWorkModesList((prev) =>
                prev.includes(mode)
                  ? prev.filter((m) => m !== mode)
                  : [...prev, mode]
              )
            }
          />
        )}
      </div>

      <ModalFooterActions
        isSaving={isSaving}
        canSubmit={hasChanged && !isSaving}
        submitLabel="Save Preferences"
        onCancel={onClose}
      />
    </form>
  );
}

export default function PreferencesModal(props: PreferencesModalProps) {
  const [isSaving, setIsSaving] = useState(false);

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={() => {
        if (!isSaving) props.onClose();
      }}
      maxWidth="xl"
      className="md:max-w-xl"
      variant="auto"
      headerClassName="px-5 py-4 border-b border-border-subtle"
      bodyClassName="p-0 overflow-hidden"
      title="Job & Target Preferences"
      description="Set your target roles, categories, locations, and work modes."
    >
      <PreferencesModalForm
        profile={props.profile}
        user={props.user}
        isSaving={isSaving}
        onSavingChange={setIsSaving}
        onClose={props.onClose}
        onSaved={props.onSaved}
      />
    </Modal>
  );
}
