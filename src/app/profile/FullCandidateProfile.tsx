"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { RiArrowRightLine, RiSparklingFill } from "react-icons/ri";
import {
  useAuth,
  type CandidateEducation,
  type CandidateProject,
  resolveProfileVisibility,
  type ProfileVisibilityMode,
  type WorkExperience,
} from "@/context/AuthContext";
import { getPublicProfilePath, validateUsername } from "@/lib/validation/username";
import type { RecommendedCommunityGroup } from "@/lib/community/constants";
import CandidateDetailSkeleton from "@/app/components/CandidateDetailSkeleton";
import {
  computeProfileCompletion,
  extractCandidateViewData,
  splitFeaturedProject,
} from "./profile-view-helpers";
import {
  FeaturedProjectSection,
  MoreProjectsSection,
} from "./ProjectSections";
import {
  saveProfilePatch,
  updateProfileVisibilityApi,
  uploadCroppedAvatarFile,
  type ProfileModalType,
} from "./modals/profile-modal-helpers";
import ProfileModalsHost from "./modals/ProfileModalsHost";
import ProfileHero from "./sections/ProfileHero";
import ProfileSidebar from "./sections/ProfileSidebar";
import ProfileCredentialsSections from "./sections/ProfileCredentialsSections";
import ProfilePreferencesAndLinksSections from "./sections/ProfilePreferencesAndLinksSections";
import ProfileSignInPrompt from "./sections/ProfileSignInPrompt";

export default function FullCandidateProfile() {
  const { user, profile, isLoading, refreshProfile } = useAuth();

  const [activeModal, setActiveModal] = useState<ProfileModalType>(null);
  const [editingExperience, setEditingExperience] =
    useState<WorkExperience | null>(null);
  const [editingEducation, setEditingEducation] =
    useState<CandidateEducation | null>(null);
  const [editingProject, setEditingProject] =
    useState<CandidateProject | null>(null);
  const [selectedProject, setSelectedProject] =
    useState<CandidateProject | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [isUpdatingVisibility, setIsUpdatingVisibility] = useState(false);
  const [recommendedGroups, setRecommendedGroups] = useState<
    RecommendedCommunityGroup[]
  >([]);
  const hasAutoOpenedOnboarding = useRef(false);

  const completion = useMemo(
    () => computeProfileCompletion(profile, user),
    [profile, user]
  );

  useEffect(() => {
    if (hasAutoOpenedOnboarding.current || isLoading || !user || !profile) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get("onboarding") === "1" && !completion.isComplete) {
      hasAutoOpenedOnboarding.current = true;
      setActiveModal("quick-setup");
      params.delete("onboarding");
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`;
      window.history.replaceState({}, "", nextUrl);
    }
  }, [completion.isComplete, isLoading, profile, user]);

  const currentVisibility: ProfileVisibilityMode = resolveProfileVisibility(
    profile?.visibility,
    profile?.is_public
  );

  const viewData = useMemo(
    () => extractCandidateViewData(profile, user),
    [profile, user]
  );
  const {
    name,
    initials,
    avatarUrl,
    email,
    headline,
    location,
    phone,
    summary,
    resumeUrl,
    resumeName,
    skills,
    experiences,
    experienceYears: savedExperienceYears,
    displayExperienceYears,
    educations,
    projects,
    categories,
    targetRoles,
    targetLocations,
    workModes,
    activeLinks,
  } = viewData;

  const { featuredProject, otherProjects } = splitFeaturedProject(projects);

  const categoriesKey = categories.join(",");
  const locationsKey = targetLocations.join(",");
  const workModesKey = workModes.join(",");

  useEffect(() => {
    if (!categoriesKey) return;

    const controller = new AbortController();
    const params = new URLSearchParams({ categories: categoriesKey });
    if (locationsKey) params.set("locations", locationsKey);
    if (workModesKey) params.set("workModes", workModesKey);

    fetch(`/api/communities?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.recommended)) {
          setRecommendedGroups(data.recommended);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [categoriesKey, locationsKey, workModesKey]);

  const visibleRecommendedGroups = categoriesKey ? recommendedGroups : [];

  const openModal = (type: ProfileModalType) => {
    if (type === "experience") setEditingExperience(null);
    if (type === "education") setEditingEducation(null);
    if (type === "project") setEditingProject(null);
    setActiveModal(type);
  };

  const openExperienceModal = (exp?: WorkExperience) => {
    setEditingExperience(exp ?? null);
    setActiveModal("experience");
  };

  const openEducationModal = (edu?: CandidateEducation) => {
    setEditingEducation(edu ?? null);
    setActiveModal("education");
  };

  const openProjectModal = (proj?: CandidateProject) => {
    setEditingProject(proj ?? null);
    setActiveModal("project");
  };

  const updateProfileVisibility = async (
    nextVisibility: ProfileVisibilityMode
  ) => {
    if (!user || isUpdatingVisibility || nextVisibility === currentVisibility) {
      return;
    }

    setIsUpdatingVisibility(true);
    try {
      await updateProfileVisibilityApi(nextVisibility);
      await refreshProfile();
      toast.success(
        nextVisibility === "public"
          ? "Your profile is now public on Talents!"
          : nextVisibility === "unlisted"
            ? "Profile set to Unlisted (resume links still work)."
            : "Your profile is now locked to Private."
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to update visibility.";
      toast.error(msg);
    } finally {
      setIsUpdatingVisibility(false);
    }
  };

  const handleCroppedAvatarUpload = async (croppedFile: File) => {
    if (!user) return;

    setIsUploadingAvatar(true);
    const toastId = toast.loading("Updating profile photo...");
    try {
      await uploadCroppedAvatarFile(croppedFile);
      toast.success("Profile photo updated!", { id: toastId });
      setPendingAvatarFile(null);
      await refreshProfile();
    } catch (err: unknown) {
      console.error("Avatar upload error:", err);
      const msg = err instanceof Error ? err.message : "Error uploading avatar";
      toast.error(msg, { id: toastId, duration: 6000 });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const runProfileArrayMutation = async (
    payload: Record<string, unknown>,
    successMsg: string,
    errorFallback: string
  ) => {
    if (!user) return;
    setIsSaving(true);
    try {
      await saveProfilePatch(payload, errorFallback);
      await refreshProfile();
      toast.success(successMsg);
    } catch (err: unknown) {
      console.error(errorFallback, err);
      toast.error(err instanceof Error ? err.message : errorFallback);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteExperience = async (id: string) => {
    const sorted = experiences
      .filter((item) => item.id !== id)
      .sort((a, b) => (b.start_date || "").localeCompare(a.start_date || ""));
    await runProfileArrayMutation(
      { experiences: sorted },
      "Experience removed",
      "Failed to save experience"
    );
  };

  const handleDeleteEducation = async (id: string) => {
    const sorted = educations
      .filter((item) => item.id !== id)
      .sort((a, b) => (b.start_year || "").localeCompare(a.start_year || ""));
    await runProfileArrayMutation(
      { educations: sorted },
      "Education removed",
      "Failed to save education"
    );
  };

  const handleDeleteProject = async (id: string) => {
    const remaining = projects.filter((item) => item.id !== id);
    const hasFeatured = remaining.some((item) => item.is_featured);
    const updatedList =
      remaining.length > 0 && !hasFeatured
        ? remaining.map((item, idx) => ({ ...item, is_featured: idx === 0 }))
        : remaining;

    if (selectedProject?.id === id) {
      setSelectedProject(null);
    }
    await runProfileArrayMutation(
      { projects: updatedList },
      "Project removed",
      "Failed to save project"
    );
  };

  const handleSetFeaturedProject = async (id: string) => {
    const updatedList = projects.map((item) => ({
      ...item,
      is_featured: item.id === id,
    }));
    const updatedSelected = updatedList.find((item) => item.id === id) || null;
    if (selectedProject && updatedSelected && selectedProject.id === id) {
      setSelectedProject(updatedSelected);
    }
    await runProfileArrayMutation(
      { projects: updatedList },
      "Featured project updated!",
      "Failed to save project"
    );
  };

  const copyToClipboard = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(msg);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const currentUsernameCheck = validateUsername(profile?.username);
  const currentUsername = currentUsernameCheck.valid
    ? currentUsernameCheck.normalized
    : null;
  const publicProfilePath = user
    ? getPublicProfilePath({ id: user.id, username: currentUsername })
    : "";

  const handleCopyPublicLink = async () => {
    if (!user) return;
    const publicUrl = `${window.location.origin}${publicProfilePath}`;
    await copyToClipboard(publicUrl, "Public profile link copied!");
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  if (isLoading || (user && !profile)) {
    return <CandidateDetailSkeleton />;
  }

  if (!user) {
    return <ProfileSignInPrompt />;
  }

  return (
    <div className="flex-1 overflow-x-hidden bg-surface-base text-text-primary antialiased selection:bg-brand-soft selection:text-brand">
      <style>{`
        @keyframes hero-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .hero-in {
          opacity: 0;
          animation: hero-in 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) forwards;
          animation-delay: var(--d, 0ms);
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-in { opacity: 1; animation: none; }
        }
      `}</style>

      <ProfileHero
        name={name}
        initials={initials}
        avatarUrl={avatarUrl}
        headline={headline}
        location={location}
        summary={summary}
        resumeUrl={resumeUrl}
        resumeName={resumeName}
        displayExperienceYears={displayExperienceYears}
        isImmediateJoiner={
          profile?.notice_period?.trim().toLowerCase() === "immediate" &&
          profile?.show_immediate_badge !== false
        }
        activeLinks={activeLinks}
        isUploadingAvatar={isUploadingAvatar}
        onSelectAvatarFile={setPendingAvatarFile}
        onOpenModal={openModal}
      />

      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-8 sm:pb-20">
        {completion.pct < 70 && (
          <div className="mb-6 flex flex-col gap-3 rounded-card bg-surface-subtle p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-pill bg-brand-soft px-2.5 py-0.5 text-2xs font-semibold text-brand">
                  <RiSparklingFill size={12} /> {completion.pct}% Complete
                </span>
                <span className="text-xs font-semibold text-text-primary">
                  Finish your core profile in 60 seconds
                </span>
              </div>
              <p className="text-xs text-text-secondary">
                Add your role, location, skills, and bio in one quick step so recruiters can discover and shortlist you.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openModal("quick-setup")}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition-colors hover:bg-brand-hover"
            >
              <span>Quick Setup (60s)</span>
              <RiArrowRightLine size={14} />
            </button>
          </div>
        )}

        {featuredProject && (
          <FeaturedProjectSection
            project={featuredProject}
            onPreview={setSelectedProject}
            editable
            isSaving={isSaving}
            onEdit={openProjectModal}
            onDelete={handleDeleteProject}
            onAddNew={() => openProjectModal()}
          />
        )}

        <div className="grid gap-6 pt-2 sm:gap-10 sm:pt-4 lg:grid-cols-[17rem_1fr] lg:gap-14">
          <ProfileSidebar
            profile={profile}
            user={user}
            headline={headline}
            skillsCount={skills.length}
            resumeUrl={resumeUrl}
            email={email}
            phone={phone}
            currentUsername={currentUsername}
            currentVisibility={currentVisibility}
            isUpdatingVisibility={isUpdatingVisibility}
            copiedLink={copiedLink}
            onOpenModal={openModal}
            onCopyEmail={() => copyToClipboard(email, "Email copied")}
            onCopyPublicLink={handleCopyPublicLink}
            onUpdateVisibility={updateProfileVisibility}
          />

          <div className="min-w-0 space-y-8 sm:space-y-10">
            <ProfileCredentialsSections
              experiences={experiences}
              educations={educations}
              isSaving={isSaving}
              onAddOrEditExperience={openExperienceModal}
              onDeleteExperience={handleDeleteExperience}
              onAddOrEditEducation={openEducationModal}
              onDeleteEducation={handleDeleteEducation}
            />

            <MoreProjectsSection
              totalProjectsCount={projects.length}
              otherProjects={otherProjects}
              onPreview={setSelectedProject}
              editable
              isSaving={isSaving}
              onAddNew={() => openProjectModal()}
              onEdit={openProjectModal}
              onDelete={handleDeleteProject}
              onSetFeatured={handleSetFeaturedProject}
            />

            <ProfilePreferencesAndLinksSections
              categories={categories}
              targetRoles={targetRoles}
              targetLocations={targetLocations}
              workModes={workModes}
              skills={skills}
              resumeUrl={resumeUrl}
              resumeName={resumeName}
              activeLinks={activeLinks}
              recommendedGroups={visibleRecommendedGroups}
              onOpenModal={openModal}
            />
          </div>
        </div>
      </div>

      <ProfileModalsHost
        activeModal={activeModal}
        profile={profile}
        user={user}
        experiences={experiences}
        educations={educations}
        projects={projects}
        featuredProjectId={featuredProject?.id ?? null}
        savedExperienceYears={savedExperienceYears}
        resumeUrl={resumeUrl}
        resumeName={resumeName}
        editingExperience={editingExperience}
        editingEducation={editingEducation}
        editingProject={editingProject}
        selectedProject={selectedProject}
        pendingAvatarFile={pendingAvatarFile}
        isUploadingAvatar={isUploadingAvatar}
        isSaving={isSaving}
        onCloseModal={() => setActiveModal(null)}
        onCloseSelectedProject={() => setSelectedProject(null)}
        onCloseAvatarCrop={() => setPendingAvatarFile(null)}
        onConfirmAvatarUpload={handleCroppedAvatarUpload}
        onSaved={refreshProfile}
        onDeleteExperience={handleDeleteExperience}
        onDeleteEducation={handleDeleteEducation}
        onDeleteProject={handleDeleteProject}
        onSetFeaturedProject={handleSetFeaturedProject}
      />
    </div>
  );
}
