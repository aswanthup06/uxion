"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PROFILE_LIMITS } from "@/lib/validation/profile";

function computeExperienceYears(experiences: WorkExperience[]): number {
  if (!experiences || experiences.length === 0) return 0;
  const now = new Date();
  const currentMonths = now.getFullYear() * 12 + now.getMonth();
  let totalMonths = 0;

  for (const exp of experiences) {
    const parts = (exp.start_date || "").split("-");
    const year = Number(parts[0]);
    const month = Number(parts[1] || 1) - 1;
    if (!Number.isFinite(year)) continue;
    const start = year * 12 + month;

    let end = currentMonths;
    if (!exp.is_current && exp.end_date) {
      const endParts = exp.end_date.split("-");
      const endYear = Number(endParts[0]);
      const endMonth = Number(endParts[1] || 1) - 1;
      if (Number.isFinite(endYear)) {
        end = endYear * 12 + endMonth;
      }
    }

    if (end >= start) {
      totalMonths += Math.max(1, end - start + 1);
    }
  }

  return Math.max(0, Math.round((totalMonths / 12) * 10) / 10);
}
import {
  RiAddLine,
  RiArrowRightUpLine,
  RiBehanceFill,
  RiBriefcase4Fill,
  RiBuilding2Fill,
  RiCameraFill,
  RiCheckLine,
  RiCloseLine,
  RiComputerFill,
  RiDeleteBin6Fill,
  RiDownloadLine,
  RiExternalLinkLine,
  RiEyeFill,
  RiFileTextFill,
  RiGithubFill,
  RiGlobalFill,
  RiImageAddFill,
  RiLink,
  RiLinkedinBoxFill,
  RiLoader4Line,
  RiLockFill,
  RiMapPin2Fill,
  RiPencilFill,
  RiSettings3Fill,
  RiShareFill,
  RiStackFill,
  RiUpload2Line,
  RiWhatsappFill,
} from "react-icons/ri";
import toast from "react-hot-toast";
import {
  useAuth,
  type CandidateCustomLink,
  type CandidateEducation,
  type CandidateProject,
  resolveProfileVisibility,
  type ProfileVisibilityMode,
  type WorkExperience,
} from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { type JobCategory } from "@/data/categories";
import { getCategoryForRole } from "@/data/roles";
import Modal from "@/app/components/Modal";
import Checkbox from "@/app/components/Checkbox";
import CandidateDetailSkeleton from "@/app/components/CandidateDetailSkeleton";
import LocationInput from "./LocationInput";
import RoleInput from "./RoleInput";
import CategorySelect from "./CategorySelect";
import AvatarCropModal from "./AvatarCropModal";
import ProfileProgress from "./ProfileProgress";
import { detectLinkPlatform, LinkPlatformIcon } from "./LinkPlatformIcon";
import {
  compressProjectThumbnail,
  isSupportedImageFile,
  formatBytes,
} from "@/lib/image-compression";
import { normalizeHttpUrl } from "@/lib/validation/url";
import {
  getPublicProfilePath,
  normalizeUsername,
  suggestUsernameFromName,
  validateUsername,
} from "@/lib/validation/username";
import type { RecommendedCommunityGroup } from "@/lib/community/constants";
import {
  extractCandidateViewData,
  formatExperienceDescription,
  formatExperienceMonth,
  sanitizeProjectThumbnailUrl,
  splitFeaturedProject,
} from "./profile-view-helpers";
import {
  FeaturedProjectSection,
  MoreProjectsSection,
  ProjectPreviewModal,
} from "./ProjectSections";

const LINK_ICONS: Record<string, React.ReactNode> = {
  Portfolio: <RiGlobalFill size={13} />,
  LinkedIn: <RiLinkedinBoxFill size={13} />,
  GitHub: <RiGithubFill size={13} />,
};

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
      {children}
    </h2>
  );
}

export default function FullCandidateProfile() {
  const router = useRouter();
  const { user, profile, isLoading, refreshProfile } = useAuth();

  // Sectional Edit Modal State
  type ActiveModalType =
    | "basics"
    | "preferences"
    | "bio"
    | "experience"
    | "education"
    | "project"
    | "skills"
    | "links"
    | "resume"
    | "username"
    | null;
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [selectedProject, setSelectedProject] = useState<CandidateProject | null>(null);

  // Custom /in/<username> slug modal state
  const [usernameInput, setUsernameInput] = useState("");
  const [remoteUsernameCheck, setRemoteUsernameCheck] = useState<{
    slug: string;
    available: boolean;
    reason?: string;
  } | null>(null);
  const [isSavingUsername, setIsSavingUsername] = useState(false);

  // Loading states
  const [isSaving, setIsSaving] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Resume upload states & refs (strict 1MB limit)
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [isDeletingResume, setIsDeletingResume] = useState(false);
  const [isDraggingResume, setIsDraggingResume] = useState(false);
  const resumeFileInputRef = useRef<HTMLInputElement>(null);

  // Profile visibility: "public" (listed), "unlisted" (resume-link only), or "private" (owner only)
  const [isUpdatingVisibility, setIsUpdatingVisibility] = useState(false);
  const currentVisibility: ProfileVisibilityMode = resolveProfileVisibility(
    profile?.visibility,
    profile?.is_public
  );

  const updateProfileVisibility = async (nextVisibility: ProfileVisibilityMode) => {
    if (!user || isUpdatingVisibility || nextVisibility === currentVisibility) return;

    setIsUpdatingVisibility(true);
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const res = await fetch("/api/profile/visibility", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.access_token
            ? { Authorization: `Bearer ${session.access_token}` }
            : {}),
        },
        body: JSON.stringify({ visibility: nextVisibility }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Unable to update profile visibility.");
      }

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

  // Work Experience modal form state
  const [expForm, setExpForm] = useState({
    id: "" as string | null,
    role: "",
    company: "",
    companyUrl: "",
    employmentType: "Full-time",
    startDate: "",
    endDate: "",
    isCurrent: false,
    description: "",
    experienceYears: "",
  });

  // Education modal form state
  const [eduForm, setEduForm] = useState({
    id: "" as string | null,
    degree: "",
    institution: "",
    fieldOfStudy: "",
    startYear: "",
    endYear: "",
    isCurrent: false,
    grade: "",
  });

  // Project modal form & thumbnail upload state
  const [isUploadingProjectThumb, setIsUploadingProjectThumb] = useState(false);
  const [failedThumbPreviewUrl, setFailedThumbPreviewUrl] = useState<string | null>(null);
  const projectThumbInputRef = useRef<HTMLInputElement>(null);
  const [projectForm, setProjectForm] = useState({
    id: "" as string | null,
    draftId: "",
    title: "",
    category: "",
    role: "",
    year: new Date().getFullYear().toString(),
    thumbnailUrl: "",
    description: "",
    impact: "",
    tags: [] as string[],
    newTagInput: "",
    demoUrl: "",
    isFeatured: false,
  });

  // Form State for candidate profile fields
  const [form, setForm] = useState({
    fullName: "",
    headline: "",
    location: "",
    phone: "",
    expectedSalary: "",
    noticePeriod: "",
    summary: "",
    resumeUrl: "",
    resumeName: "",
    portfolioUrl: "",
    linkedinUrl: "",
    githubUrl: "",
    behanceUrl: "",
    experienceYears: "",
  });

  // Snapshot of initial values to detect changes (dirty state)
  const [initialForm, setInitialForm] = useState({
    fullName: "",
    headline: "",
    location: "",
    phone: "",
    expectedSalary: "",
    noticePeriod: "",
    summary: "",
    resumeUrl: "",
    resumeName: "",
    portfolioUrl: "",
    linkedinUrl: "",
    githubUrl: "",
    behanceUrl: "",
    experienceYears: "",
  });

  const MAX_CUSTOM_LINKS = 5;
  const [customLinksList, setCustomLinksList] = useState<CandidateCustomLink[]>([]);
  const [initialCustomLinks, setInitialCustomLinks] = useState<CandidateCustomLink[]>([]);

  // Skills tag editor state
  const [skillsList, setSkillsList] = useState<string[]>([]);
  const [initialSkills, setInitialSkills] = useState<string[]>([]);
  const [newSkillInput, setNewSkillInput] = useState("");

  // Job Preferences state (Categories, Target Roles, Target Locations including Remote, Work Modes)
  const MAX_CANDIDATE_CATEGORIES = 3;
  const MAX_TARGET_ROLES = 5;
  const MAX_TARGET_LOCATIONS = 5;
  const [categoriesList, setCategoriesList] = useState<string[]>([]);
  const [initialCategories, setInitialCategories] = useState<string[]>([]);

  const [targetRolesList, setTargetRolesList] = useState<string[]>([]);
  const [initialTargetRoles, setInitialTargetRoles] = useState<string[]>([]);

  const [targetLocationsList, setTargetLocationsList] = useState<string[]>([]);
  const [initialTargetLocations, setInitialTargetLocations] = useState<string[]>([]);
  const [newLocationInput, setNewLocationInput] = useState("");

  const [workModesList, setWorkModesList] = useState<string[]>([]);
  const [initialWorkModes, setInitialWorkModes] = useState<string[]>([]);
  const [preferencesTab, setPreferencesTab] = useState<"roles" | "location">("roles");
  const roleCategoryMapRef = useRef<Record<string, string>>({});
  const manualCategoriesRef = useRef<Set<string>>(new Set());

  const SUGGESTED_SKILLS = [
    "Figma",
    "Design Systems",
    "Next.js",
    "TypeScript",
    "React",
    "Tailwind CSS",
    "UX Research",
    "Prototyping",
    "User Testing",
    "Wireframing",
    "Interaction Design",
    "Design Tokens",
  ];

  const QUICK_TARGET_LOCATIONS = [
    "Remote · Worldwide",
    "Remote · Pan-India",
    "Bengaluru, Karnataka",
    "Kochi, Kerala",
    "Mumbai, Maharashtra",
    "Hyderabad, Telangana",
    "Pune, Maharashtra",
    "Chennai, Tamil Nadu",
    "Delhi NCR",
    "Kozhikode, Kerala",
  ];

  const openUsernameModal = () => {
    const currentCheck = validateUsername(profile?.username);
    const initialSlug = currentCheck.valid
      ? currentCheck.normalized
      : suggestUsernameFromName(
        profile?.full_name ||
        (user?.user_metadata?.full_name as string | undefined) ||
        (user?.user_metadata?.name as string | undefined),
        user?.email
      );
    setUsernameInput(initialSlug);
    setRemoteUsernameCheck(null);
    setActiveModal("username");
  };

  const usernameValidation = useMemo(
    () => validateUsername(usernameInput),
    [usernameInput]
  );

  const currentProfileUsername = useMemo(() => {
    const check = validateUsername(profile?.username);
    return check.valid ? check.normalized : null;
  }, [profile?.username]);

  const isOwnCurrentUsername =
    currentProfileUsername !== null &&
    usernameValidation.valid &&
    usernameValidation.normalized === currentProfileUsername;

  const { usernameStatus, usernameHint } = useMemo(() => {
    if (activeModal !== "username") {
      return {
        usernameStatus: "idle" as const,
        usernameHint: null as string | null,
      };
    }
    if (!usernameValidation.valid) {
      return {
        usernameStatus: "unavailable" as const,
        usernameHint: usernameValidation.error || "Invalid username.",
      };
    }
    if (isOwnCurrentUsername) {
      return {
        usernameStatus: "available" as const,
        usernameHint: "This is your current profile URL.",
      };
    }
    if (remoteUsernameCheck?.slug === usernameValidation.normalized) {
      return remoteUsernameCheck.available
        ? {
          usernameStatus: "available" as const,
          usernameHint: `zenoway.online/in/${remoteUsernameCheck.slug} is available!`,
        }
        : {
          usernameStatus: "unavailable" as const,
          usernameHint:
            remoteUsernameCheck.reason || "This username is unavailable.",
        };
    }
    return {
      usernameStatus: "checking" as const,
      usernameHint: "Checking availability...",
    };
  }, [
    activeModal,
    usernameValidation,
    isOwnCurrentUsername,
    remoteUsernameCheck,
  ]);

  useEffect(() => {
    if (
      activeModal !== "username" ||
      !usernameValidation.valid ||
      isOwnCurrentUsername
    ) {
      return;
    }

    const slug = usernameValidation.normalized;
    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const res = await fetch(
          `/api/profile/username?username=${encodeURIComponent(slug)}`,
          {
            headers: session?.access_token
              ? { Authorization: `Bearer ${session.access_token}` }
              : undefined,
          }
        );
        const data = await res.json().catch(() => null);
        if (cancelled) return;

        setRemoteUsernameCheck({
          slug,
          available: Boolean(res.ok && data?.available),
          reason: data?.reason || "This username is unavailable.",
        });
      } catch {
        if (!cancelled) {
          setRemoteUsernameCheck(null);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeModal, usernameValidation, isOwnCurrentUsername]);

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isSavingUsername) return;

    const validation = validateUsername(usernameInput);
    if (!validation.valid) {
      toast.error(validation.error || "Please enter a valid username.");
      return;
    }

    setIsSavingUsername(true);
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const res = await fetch("/api/profile/username", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.access_token
            ? { Authorization: `Bearer ${session.access_token}` }
            : {}),
        },
        body: JSON.stringify({ username: validation.normalized }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Unable to save custom URL.");
      }

      await refreshProfile();
      toast.success(`Profile URL saved: /in/${validation.normalized}`);
      setActiveModal(null);
      router.replace(`/in/${validation.normalized}`);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save custom URL."
      );
    } finally {
      setIsSavingUsername(false);
    }
  };

  // Open specific sectional modal
  const openModal = (type: ActiveModalType) => {
    if (type === "username") {
      openUsernameModal();
      return;
    }
    if (type === "project") {
      openProjectModal();
      return;
    }
    if (type === "experience") {
      openExperienceModal();
      return;
    }
    if (type === "education") {
      openEducationModal();
      return;
    }
    const baseForm = {
      fullName:
        profile?.full_name ||
        user?.user_metadata?.full_name ||
        user?.user_metadata?.name ||
        "",
      headline: profile?.headline || "",
      location: profile?.location || "",
      phone: profile?.phone || "",
      expectedSalary:
        profile?.expected_salary ||
        (typeof user?.user_metadata?.expected_salary === "string"
          ? user.user_metadata.expected_salary
          : ""),
      noticePeriod:
        profile?.notice_period ||
        (typeof user?.user_metadata?.notice_period === "string"
          ? user.user_metadata.notice_period
          : ""),
      summary: profile?.summary || "",
      resumeUrl: profile?.resume_url || "",
      resumeName: profile?.resume_name || (profile?.resume_url ? "Candidate_Resume.pdf" : ""),
      portfolioUrl: profile?.portfolio_url || "",
      linkedinUrl: profile?.linkedin_url || "",
      githubUrl: profile?.github_url || "",
      behanceUrl:
        profile?.behance_url ||
        (typeof user?.user_metadata?.behance_url === "string"
          ? user.user_metadata.behance_url
          : ""),
      experienceYears:
        typeof (profile as { experience_years?: number | null })?.experience_years === "number"
          ? String((profile as { experience_years?: number | null }).experience_years)
          : "",
    };
    const baseSkills = profile?.skills || [];
    const baseCategories =
      profile?.categories && profile.categories.length > 0
        ? profile.categories
        : (user?.user_metadata?.categories as string[]) || [];
    const baseRoles =
      profile?.target_roles && profile.target_roles.length > 0
        ? profile.target_roles
        : (user?.user_metadata?.target_roles as string[]) || [];
    const baseLocations =
      profile?.target_locations && profile.target_locations.length > 0
        ? profile.target_locations
        : (user?.user_metadata?.target_locations as string[]) || [];
    const baseModes =
      profile?.work_modes && profile.work_modes.length > 0
        ? profile.work_modes
        : (user?.user_metadata?.work_modes as string[]) || ["Remote", "Hybrid"];
    const baseCustomLinks: CandidateCustomLink[] =
      Array.isArray(profile?.custom_links) && profile.custom_links.length > 0
        ? profile.custom_links
        : Array.isArray(user?.user_metadata?.custom_links)
          ? (user.user_metadata.custom_links as CandidateCustomLink[])
          : [];

    setForm(baseForm);
    setInitialForm(baseForm);
    setCustomLinksList(baseCustomLinks);
    setInitialCustomLinks(baseCustomLinks);
    setSkillsList(baseSkills);
    setInitialSkills(baseSkills);
    setNewSkillInput("");

    setCategoriesList(baseCategories);
    setInitialCategories(baseCategories);

    setTargetRolesList(baseRoles);
    setInitialTargetRoles(baseRoles);

    setTargetLocationsList(baseLocations);
    setInitialTargetLocations(baseLocations);
    setNewLocationInput("");

    setWorkModesList(baseModes);
    setInitialWorkModes(baseModes);
    setPreferencesTab("roles");

    const initialRoleMap: Record<string, string> = {};
    for (const r of baseRoles) {
      initialRoleMap[r] = getCategoryForRole(r);
    }
    roleCategoryMapRef.current = initialRoleMap;
    const roleCoveredCats = new Set(Object.values(initialRoleMap));
    manualCategoriesRef.current = new Set(
      baseCategories.filter((c) => !roleCoveredCats.has(c))
    );

    setActiveModal(type);
  };

  // Add skill to tag list
  const addSkill = (val: string) => {
    const trimmed = val.replace(/,/g, "").trim();
    if (!trimmed) return;
    if (!skillsList.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      if (skillsList.length >= PROFILE_LIMITS.skillsMaxCount) {
        toast.error(`You can add up to ${PROFILE_LIMITS.skillsMaxCount} skills`);
        return;
      }
      setSkillsList((prev) => [...prev, trimmed]);
    }
    setNewSkillInput("");
  };

  // Remove skill
  const removeSkill = (skillToRemove: string) => {
    setSkillsList((prev) => prev.filter((s) => s !== skillToRemove));
  };

  // Target Roles handlers
  const addTargetRole = (val: string, explicitCategory?: JobCategory) => {
    const trimmed = val.replace(/,/g, "").trim();
    if (!trimmed) return;
    if (!targetRolesList.some((r) => r.toLowerCase() === trimmed.toLowerCase())) {
      if (targetRolesList.length >= MAX_TARGET_ROLES) {
        toast.error(`You can select up to ${MAX_TARGET_ROLES} target roles`);
        return;
      }
      setTargetRolesList((prev) => [...prev, trimmed]);

      // Automatically match and add the corresponding category (up to max limit)
      const matchedCategory = explicitCategory || getCategoryForRole(trimmed);
      roleCategoryMapRef.current[trimmed] = matchedCategory;
      setCategoriesList((prev) => {
        if (prev.includes(matchedCategory) || prev.length >= MAX_CANDIDATE_CATEGORIES) {
          return prev;
        }
        return [...prev, matchedCategory];
      });
    }
  };

  const removeTargetRole = (roleToRemove: string) => {
    const remainingRoles = targetRolesList.filter((r) => r !== roleToRemove);
    const removedCategory =
      roleCategoryMapRef.current[roleToRemove] || getCategoryForRole(roleToRemove);
    delete roleCategoryMapRef.current[roleToRemove];

    setTargetRolesList(remainingRoles);

    const stillCoveredByRole = remainingRoles.some(
      (r) => (roleCategoryMapRef.current[r] || getCategoryForRole(r)) === removedCategory
    );
    if (!stillCoveredByRole && !manualCategoriesRef.current.has(removedCategory)) {
      setCategoriesList((prev) => prev.filter((c) => c !== removedCategory));
    }
  };

  const clearAllTargetRoles = () => {
    setTargetRolesList([]);
    roleCategoryMapRef.current = {};
    setCategoriesList((prev) =>
      prev.filter((c) => manualCategoriesRef.current.has(c))
    );
  };

  // Target Locations handlers
  const addTargetLocation = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!targetLocationsList.some((l) => l.toLowerCase() === trimmed.toLowerCase())) {
      if (targetLocationsList.length >= MAX_TARGET_LOCATIONS) {
        toast.error(`You can select up to ${MAX_TARGET_LOCATIONS} target locations`);
        return;
      }
      setTargetLocationsList((prev) => [...prev, trimmed]);
    }
    setNewLocationInput("");
  };

  const removeTargetLocation = (locToRemove: string) => {
    setTargetLocationsList((prev) => prev.filter((l) => l !== locToRemove));
  };

  // Work Mode handler
  const toggleWorkMode = (mode: string) => {
    if (workModesList.includes(mode)) {
      setWorkModesList((prev) => prev.filter((m) => m !== mode));
    } else {
      setWorkModesList((prev) => [...prev, mode]);
    }
  };

  // Open crop modal when user selects a photo
  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!isSupportedImageFile(file)) {
      toast.error("Unsupported image format. Please select a JPG, PNG, or WebP photo.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setPendingAvatarFile(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Upload cropped photo via API
  const handleCroppedAvatarUpload = async (croppedFile: File) => {
    if (!user) return;

    setIsUploadingAvatar(true);
    const toastId = toast.loading("Updating profile photo...");
    try {
      const formData = new FormData();
      formData.append("avatar", croppedFile);

      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || "Failed to upload avatar");
      }

      toast.success("Profile photo updated!", { id: toastId });
      setAvatarError(false);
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

  // Resume PDF direct upload with strict 1MB limit
  const handleResumeFileUpload = async (file: File) => {
    if (!file || !user) return;

    // Strict 1 MB client-side file size validation
    const MAX_RESUME_SIZE = 1 * 1024 * 1024; // 1 MB in bytes
    if (file.size > MAX_RESUME_SIZE) {
      toast.error(
        `File size exceeds the 1 MB limit (${formatBytes(file.size)}). Please choose a PDF under 1 MB.`
      );
      if (resumeFileInputRef.current) resumeFileInputRef.current.value = "";
      return;
    }

    // Format & extension check
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      toast.error("Only PDF documents (.pdf) are supported.");
      if (resumeFileInputRef.current) resumeFileInputRef.current.value = "";
      return;
    }

    setIsUploadingResume(true);
    const toastId = toast.loading(`Uploading ${file.name} (${formatBytes(file.size)})...`);

    try {
      const formData = new FormData();
      formData.append("resume", file);

      const res = await fetch("/api/profile/resume", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || "Failed to upload resume.");
      }

      setForm((prev) => ({
        ...prev,
        resumeUrl: data.resumeUrl,
        resumeName: data.resumeName,
      }));
      setInitialForm((prev) => ({
        ...prev,
        resumeUrl: data.resumeUrl,
        resumeName: data.resumeName,
      }));

      toast.success("Resume PDF uploaded successfully!", { id: toastId });
      await refreshProfile();
    } catch (err: unknown) {
      console.error("Resume upload error:", err);
      const msg = err instanceof Error ? err.message : "Error uploading resume";
      toast.error(msg, { id: toastId, duration: 6000 });
    } finally {
      setIsUploadingResume(false);
      if (resumeFileInputRef.current) resumeFileInputRef.current.value = "";
    }
  };

  // Remove resume PDF
  const handleRemoveResume = async () => {
    if (!user) return;
    setIsDeletingResume(true);
    const toastId = toast.loading("Removing resume...");

    try {
      const res = await fetch("/api/profile/resume", {
        method: "DELETE",
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || "Failed to remove resume.");
      }

      setForm((prev) => ({
        ...prev,
        resumeUrl: "",
        resumeName: "",
      }));
      setInitialForm((prev) => ({
        ...prev,
        resumeUrl: "",
        resumeName: "",
      }));

      toast.success("Resume removed successfully", { id: toastId });
      await refreshProfile();
    } catch (err: unknown) {
      console.error("Resume deletion error:", err);
      const msg = err instanceof Error ? err.message : "Error removing resume";
      toast.error(msg, { id: toastId });
    } finally {
      setIsDeletingResume(false);
    }
  };

  // Save profile to Supabase & user metadata
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);
    try {
      const portfolioNormalized = form.portfolioUrl.trim()
        ? normalizeHttpUrl(form.portfolioUrl)
        : null;
      if (form.portfolioUrl.trim() && !portfolioNormalized) {
        toast.error("Please enter a valid http/https Portfolio URL.");
        setIsSaving(false);
        return;
      }
      const linkedinNormalized = form.linkedinUrl.trim()
        ? normalizeHttpUrl(form.linkedinUrl)
        : null;
      if (form.linkedinUrl.trim() && !linkedinNormalized) {
        toast.error("Please enter a valid http/https LinkedIn URL.");
        setIsSaving(false);
        return;
      }
      const githubNormalized = form.githubUrl.trim()
        ? normalizeHttpUrl(form.githubUrl)
        : null;
      if (form.githubUrl.trim() && !githubNormalized) {
        toast.error("Please enter a valid http/https GitHub URL.");
        setIsSaving(false);
        return;
      }
      const behanceNormalized = form.behanceUrl.trim()
        ? normalizeHttpUrl(form.behanceUrl)
        : null;
      if (form.behanceUrl.trim() && !behanceNormalized) {
        toast.error("Please enter a valid http/https Behance URL.");
        setIsSaving(false);
        return;
      }

      const sanitizedCustomLinks: CandidateCustomLink[] = [];
      for (let i = 0; i < customLinksList.length; i++) {
        const item = customLinksList[i];
        const rawUrl = item.url.trim();
        const rawLabel = item.label.trim();
        if (!rawUrl && !rawLabel) continue;
        const safeUrl = normalizeHttpUrl(rawUrl, 300);
        if (!safeUrl) {
          toast.error(`Please enter a valid http/https URL for custom link #${i + 1}.`);
          setIsSaving(false);
          return;
        }
        const detected = detectLinkPlatform(safeUrl);
        sanitizedCustomLinks.push({
          id: item.id || `link_${i}_${Date.now()}`,
          label: (rawLabel || detected.defaultLabel).slice(0, 40),
          url: safeUrl,
        });
      }

      const payload = {
        full_name: form.fullName.trim() || null,
        headline: form.headline.trim() || null,
        location: form.location.trim() || null,
        phone: form.phone.trim() || null,
        expected_salary: form.expectedSalary.trim() || null,
        notice_period: form.noticePeriod.trim() || null,
        summary: form.summary.trim() || null,
        resume_url: form.resumeUrl.trim() || null,
        resume_name: form.resumeName.trim() || null,
        skills: skillsList.filter(Boolean),
        categories: categoriesList.filter(Boolean),
        target_roles: targetRolesList.filter(Boolean),
        target_locations: targetLocationsList.filter(Boolean),
        work_modes: workModesList.filter(Boolean),
        portfolio_url: portfolioNormalized,
        linkedin_url: linkedinNormalized,
        github_url: githubNormalized,
        behance_url: behanceNormalized,
        experience_years:
          form.experienceYears.trim() === ""
            ? null
            : Number(form.experienceYears),
        custom_links: sanitizedCustomLinks,
      };

      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(result.error || "Failed to update profile");
      }

      await refreshProfile();
      toast.success("Profile updated successfully!");
      setActiveModal(null);
    } catch (err: unknown) {
      console.error("Profile save error:", err);
      const msg = err instanceof Error ? err.message : "Failed to update profile";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  // Work Experience handlers
  const openExperienceModal = (exp?: WorkExperience) => {
    const currentExpYears =
      typeof (profile as { experience_years?: number | null })?.experience_years === "number"
        ? String((profile as { experience_years?: number | null }).experience_years)
        : "";
    if (exp) {
      setExpForm({
        id: exp.id,
        role: exp.role,
        company: exp.company,
        companyUrl: exp.company_url || "",
        employmentType: exp.employment_type || "Full-time",
        startDate: exp.start_date || "",
        endDate: exp.end_date || "",
        isCurrent: Boolean(exp.is_current),
        description: exp.description || "",
        experienceYears: currentExpYears,
      });
    } else {
      setExpForm({
        id: null,
        role: "",
        company: "",
        companyUrl: "",
        employmentType: "Full-time",
        startDate: "",
        endDate: "",
        isCurrent: false,
        description: "",
        experienceYears: currentExpYears,
      });
    }
    setActiveModal("experience");
  };

  const saveExperiencesList = async (
    updatedList: WorkExperience[],
    successMsg: string,
    experienceYears?: number | null
  ) => {
    if (!user) return;
    setIsSaving(true);
    try {
      const sorted = [...updatedList].sort((a, b) =>
        (b.start_date || "").localeCompare(a.start_date || "")
      );

      const payload: Record<string, unknown> = { experiences: sorted };
      if (experienceYears !== undefined) {
        payload.experience_years = experienceYears;
      }

      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(result.error || "Failed to save experience");
      }

      await refreshProfile();
      toast.success(successMsg);
      setActiveModal(null);
    } catch (err: unknown) {
      console.error("Experience save error:", err);
      const msg = err instanceof Error ? err.message : "Failed to save experience";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expForm.id && experiences.length >= PROFILE_LIMITS.experiencesMaxCount) {
      toast.error(`You can add up to ${PROFILE_LIMITS.experiencesMaxCount} experiences`);
      return;
    }
    if (!expForm.role.trim() || !expForm.company.trim() || !expForm.startDate.trim()) {
      toast.error("Please fill in role, company, and start date.");
      return;
    }
    if (!expForm.isCurrent && !expForm.endDate.trim()) {
      toast.error("Please select an end date or check 'Currently working here'.");
      return;
    }

    const rawUrl = expForm.companyUrl.trim();
    const normalizedCompanyUrl = rawUrl ? normalizeHttpUrl(rawUrl, 300) : null;
    if (rawUrl && !normalizedCompanyUrl) {
      toast.error("Please enter a valid company website URL (e.g. https://company.com).");
      return;
    }

    const entry: WorkExperience = {
      id: expForm.id || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`),
      role: expForm.role.trim(),
      company: expForm.company.trim(),
      company_url: normalizedCompanyUrl,
      employment_type: expForm.employmentType || null,
      start_date: expForm.startDate.trim(),
      end_date: expForm.isCurrent ? null : expForm.endDate.trim(),
      is_current: expForm.isCurrent,
      description: expForm.description.trim() || null,
    };

    const updatedList = expForm.id
      ? experiences.map((item) => (item.id === expForm.id ? entry : item))
      : [...experiences, entry];

    const expYearsValue =
      expForm.experienceYears.trim() === ""
        ? null
        : Number(expForm.experienceYears);

    await saveExperiencesList(
      updatedList,
      expForm.id ? "Experience updated!" : "Experience added!",
      expYearsValue
    );
  };

  const handleDeleteExperience = async (id: string) => {
    const updatedList = experiences.filter((item) => item.id !== id);
    await saveExperiencesList(updatedList, "Experience removed");
  };

  // Education handlers
  const openEducationModal = (edu?: CandidateEducation) => {
    if (edu) {
      setEduForm({
        id: edu.id,
        degree: edu.degree,
        institution: edu.institution,
        fieldOfStudy: edu.field_of_study || "",
        startYear: edu.start_year || "",
        endYear: edu.end_year || "",
        isCurrent: Boolean(edu.is_current),
        grade: edu.grade || "",
      });
    } else {
      setEduForm({
        id: null,
        degree: "",
        institution: "",
        fieldOfStudy: "",
        startYear: "",
        endYear: "",
        isCurrent: false,
        grade: "",
      });
    }
    setActiveModal("education");
  };

  const saveEducationsList = async (
    updatedList: CandidateEducation[],
    successMsg: string
  ) => {
    if (!user) return;
    setIsSaving(true);
    try {
      const sorted = [...updatedList].sort((a, b) =>
        (b.start_year || "").localeCompare(a.start_year || "")
      );

      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ educations: sorted }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(result.error || "Failed to save education");
      }

      await refreshProfile();
      toast.success(successMsg);
      setActiveModal(null);
    } catch (err: unknown) {
      console.error("Education save error:", err);
      const msg = err instanceof Error ? err.message : "Failed to save education";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eduForm.id && educations.length >= PROFILE_LIMITS.educationsMaxCount) {
      toast.error(`You can add up to ${PROFILE_LIMITS.educationsMaxCount} education entries`);
      return;
    }
    if (
      !eduForm.degree.trim() ||
      !eduForm.institution.trim() ||
      !eduForm.startYear.trim()
    ) {
      toast.error("Please fill in degree, institution, and start year.");
      return;
    }
    if (!eduForm.isCurrent && !eduForm.endYear.trim()) {
      toast.error("Please enter an end year or check 'Currently studying here'.");
      return;
    }
    const startY = Number(eduForm.startYear.trim());
    if (!/^\d{4}$/.test(eduForm.startYear.trim()) || startY < 1950 || startY > 2035) {
      toast.error("Start year must be a valid 4-digit year between 1950 and 2035.");
      return;
    }
    if (!eduForm.isCurrent) {
      const endY = Number(eduForm.endYear.trim());
      if (!/^\d{4}$/.test(eduForm.endYear.trim()) || endY < 1950 || endY > 2035) {
        toast.error("End year must be a valid 4-digit year between 1950 and 2035.");
        return;
      }
      if (endY < startY) {
        toast.error("End year cannot be earlier than start year.");
        return;
      }
    }

    const entry: CandidateEducation = {
      id:
        eduForm.id ||
        (typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `edu_${Date.now()}`),
      degree: eduForm.degree.trim(),
      institution: eduForm.institution.trim(),
      field_of_study: eduForm.fieldOfStudy.trim() || null,
      start_year: eduForm.startYear.trim(),
      end_year: eduForm.isCurrent ? null : eduForm.endYear.trim(),
      is_current: eduForm.isCurrent,
      grade: eduForm.grade.trim() || null,
    };

    const updatedList = eduForm.id
      ? educations.map((item) => (item.id === eduForm.id ? entry : item))
      : [...educations, entry];

    await saveEducationsList(
      updatedList,
      eduForm.id ? "Education updated!" : "Education added!"
    );
  };

  const handleDeleteEducation = async (id: string) => {
    const updatedList = educations.filter((item) => item.id !== id);
    await saveEducationsList(updatedList, "Education removed");
  };

  // Project handlers
  const openProjectModal = (proj?: CandidateProject) => {
    const draftId =
      proj?.id ||
      (typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `proj_${Date.now()}`);

    if (proj) {
      setProjectForm({
        id: proj.id,
        draftId,
        title: proj.title,
        category: proj.category || "",
        role: proj.role || "",
        year: proj.year || "",
        thumbnailUrl: proj.thumbnail_url || "",
        description: proj.description || "",
        impact: proj.impact || "",
        tags: Array.isArray(proj.tags) ? proj.tags : [],
        newTagInput: "",
        demoUrl: proj.demo_url || "",
        isFeatured: Boolean(proj.is_featured || featuredProject?.id === proj.id),
      });
    } else {
      setProjectForm({
        id: null,
        draftId,
        title: "",
        category: "",
        role: "",
        year: new Date().getFullYear().toString(),
        thumbnailUrl: "",
        description: "",
        impact: "",
        tags: [],
        newTagInput: "",
        demoUrl: "",
        isFeatured: projects.length === 0,
      });
    }
    setActiveModal("project");
  };

  const addProjectTag = (val: string) => {
    const trimmed = val.replace(/,/g, "").trim();
    if (!trimmed) return;
    setProjectForm((prev) => {
      if (prev.tags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
        return { ...prev, newTagInput: "" };
      }
      if (prev.tags.length >= 8) {
        toast.error("You can add up to 8 tags per project");
        return prev;
      }
      return { ...prev, tags: [...prev.tags, trimmed], newTagInput: "" };
    });
  };

  const removeProjectTag = (tagToRemove: string) => {
    setProjectForm((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tagToRemove),
    }));
  };

  const handleProjectThumbnailSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;

    if (!isSupportedImageFile(file)) {
      toast.error("Please choose a valid PNG, JPG, or WebP image.");
      return;
    }

    setIsUploadingProjectThumb(true);
    try {
      const compressed = await compressProjectThumbnail(file);
      URL.revokeObjectURL(compressed.previewUrl);

      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const fd = new FormData();
      fd.append("thumbnail", compressed.file);
      fd.append("projectId", projectForm.draftId || `proj_${Date.now()}`);

      const res = await fetch("/api/profile/project-thumbnail", {
        method: "POST",
        headers: session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : undefined,
        body: fd,
      });

      const data = await res.json();
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || "Failed to upload project thumbnail");
      }

      setProjectForm((prev) => ({ ...prev, thumbnailUrl: data.url }));
      toast.success("Cover image uploaded!");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to upload project image";
      toast.error(msg);
    } finally {
      setIsUploadingProjectThumb(false);
    }
  };

  const saveProjectsList = async (
    updatedList: CandidateProject[],
    successMsg: string
  ) => {
    if (!user) return;
    setIsSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projects: updatedList }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(result.error || "Failed to save project");
      }

      await refreshProfile();
      toast.success(successMsg);
      setActiveModal(null);
    } catch (err: unknown) {
      console.error("Project save error:", err);
      const msg = err instanceof Error ? err.message : "Failed to save project";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectForm.id && projects.length >= PROFILE_LIMITS.projectsMaxCount) {
      toast.error(`You can add up to ${PROFILE_LIMITS.projectsMaxCount} projects`);
      return;
    }
    if (!projectForm.title.trim() || !projectForm.description.trim()) {
      toast.error("Please enter a project title and description.");
      return;
    }

    const rawDemo = projectForm.demoUrl.trim();
    const normalizedDemo = rawDemo ? normalizeHttpUrl(rawDemo) : null;
    if (rawDemo && !normalizedDemo) {
      toast.error("Please enter a valid live / prototype URL (e.g. https://...).");
      return;
    }

    const rawThumb = projectForm.thumbnailUrl.trim();
    const normalizedThumb = rawThumb ? sanitizeProjectThumbnailUrl(rawThumb) : null;
    if (!normalizedThumb) {
      toast.error("Please upload a 16:10 cover image for your project.");
      return;
    }
    if (failedThumbPreviewUrl === rawThumb) {
      toast.error(
        "The existing cover image failed to load. Please upload a valid cover image."
      );
      return;
    }

    // Flush any unsubmitted tag text typed in the input
    const pendingTag = projectForm.newTagInput.replace(/,/g, "").trim();
    const finalTags =
      pendingTag &&
        !projectForm.tags.some((t) => t.toLowerCase() === pendingTag.toLowerCase()) &&
        projectForm.tags.length < 8
        ? [...projectForm.tags, pendingTag]
        : projectForm.tags;

    const entryId =
      projectForm.id ||
      projectForm.draftId ||
      (typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : "project");
    const entry: CandidateProject = {
      id: entryId,
      title: projectForm.title.trim(),
      category: projectForm.category.trim(),
      role: projectForm.role.trim(),
      year: projectForm.year.trim(),
      thumbnail_url: normalizedThumb,
      description: projectForm.description.trim(),
      impact: projectForm.impact.trim() || null,
      tags: finalTags,
      demo_url: normalizedDemo,
      is_featured: projectForm.isFeatured,
    };

    const baseList = projectForm.id
      ? projects.map((item) => (item.id === projectForm.id ? entry : item))
      : [...projects, entry];

    // Enforce a single featured project if the user checked "Feature this project"
    const updatedList = entry.is_featured
      ? baseList.map((item) => ({
        ...item,
        is_featured: item.id === entry.id,
      }))
      : baseList;

    await saveProjectsList(
      updatedList,
      projectForm.id ? "Project updated!" : "Project added!"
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
    await saveProjectsList(updatedList, "Project removed");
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
    await saveProjectsList(updatedList, "Featured project updated!");
  };

  const toggleCategory = (cat: string) => {
    if (categoriesList.includes(cat)) {
      manualCategoriesRef.current.delete(cat);
      setCategoriesList((prev) => prev.filter((c) => c !== cat));
      return;
    }
    if (categoriesList.length >= MAX_CANDIDATE_CATEGORIES) {
      toast.error(`You can select up to ${MAX_CANDIDATE_CATEGORIES} categories`);
      return;
    }
    manualCategoriesRef.current.add(cat);
    setCategoriesList((prev) => [...prev, cat]);
  };

  const hasPreferencesChanged = useMemo(() => {
    if (categoriesList.length !== initialCategories.length) return true;
    if (targetRolesList.length !== initialTargetRoles.length) return true;
    if (targetLocationsList.length !== initialTargetLocations.length) return true;
    if (workModesList.length !== initialWorkModes.length) return true;
    const currentCats = categoriesList.map((c) => c.trim().toLowerCase());
    const initCats = initialCategories.map((c) => c.trim().toLowerCase());
    if (currentCats.some((c, idx) => c !== initCats[idx])) return true;
    const currentRoles = targetRolesList.map((r) => r.trim().toLowerCase());
    const initRoles = initialTargetRoles.map((r) => r.trim().toLowerCase());
    if (currentRoles.some((r, idx) => r !== initRoles[idx])) return true;
    const currentLocs = targetLocationsList.map((l) => l.trim().toLowerCase());
    const initLocs = initialTargetLocations.map((l) => l.trim().toLowerCase());
    if (currentLocs.some((l, idx) => l !== initLocs[idx])) return true;
    const currentModes = workModesList.map((m) => m.trim().toLowerCase());
    const initModes = initialWorkModes.map((m) => m.trim().toLowerCase());
    if (currentModes.some((m, idx) => m !== initModes[idx])) return true;
    return false;
  }, [
    categoriesList,
    initialCategories,
    targetRolesList,
    initialTargetRoles,
    targetLocationsList,
    initialTargetLocations,
    workModesList,
    initialWorkModes,
  ]);

  const canSavePreferences = hasPreferencesChanged && !isSaving;

  // Change detection & validation logic per modal:
  const isBasicsValid = form.fullName.trim().length > 0;
  const hasBasicsChanged =
    form.fullName.trim() !== initialForm.fullName.trim() ||
    form.headline.trim() !== initialForm.headline.trim() ||
    form.location.trim() !== initialForm.location.trim() ||
    form.phone.trim() !== initialForm.phone.trim() ||
    form.expectedSalary.trim() !== initialForm.expectedSalary.trim() ||
    form.noticePeriod.trim() !== initialForm.noticePeriod.trim() ||
    form.experienceYears.trim() !== initialForm.experienceYears.trim();
  const canSaveBasics = isBasicsValid && hasBasicsChanged && !isSaving;

  const hasBioChanged = form.summary.trim() !== initialForm.summary.trim();
  const isBioValid =
    initialForm.summary.trim().length > 0
      ? true
      : form.summary.trim().length > 0;
  const canSaveBio = hasBioChanged && isBioValid && !isSaving;

  const hasSkillsChanged = useMemo(() => {
    if (skillsList.length !== initialSkills.length) return true;
    const currentArr = skillsList.map((s) => s.trim().toLowerCase());
    const initialArr = initialSkills.map((s) => s.trim().toLowerCase());
    return currentArr.some((s, idx) => s !== initialArr[idx]);
  }, [skillsList, initialSkills]);
  const canSaveSkills = hasSkillsChanged && !isSaving;

  const hasCustomLinksChanged = useMemo(() => {
    if (customLinksList.length !== initialCustomLinks.length) return true;
    return customLinksList.some(
      (item, idx) =>
        item.label.trim() !== (initialCustomLinks[idx]?.label || "").trim() ||
        item.url.trim() !== (initialCustomLinks[idx]?.url || "").trim()
    );
  }, [customLinksList, initialCustomLinks]);

  const hasLinksChanged =
    form.portfolioUrl.trim() !== initialForm.portfolioUrl.trim() ||
    form.experienceYears.trim() !== initialForm.experienceYears.trim() ||
    form.linkedinUrl.trim() !== initialForm.linkedinUrl.trim() ||
    form.githubUrl.trim() !== initialForm.githubUrl.trim() ||
    form.behanceUrl.trim() !== initialForm.behanceUrl.trim() ||
    hasCustomLinksChanged;
  const isLinksValid =
    initialForm.portfolioUrl.trim().length > 0 ||
      initialForm.linkedinUrl.trim().length > 0 ||
      initialForm.githubUrl.trim().length > 0 ||
      initialForm.behanceUrl.trim().length > 0 ||
      initialCustomLinks.length > 0
      ? true
      : form.portfolioUrl.trim().length > 0 ||
      form.linkedinUrl.trim().length > 0 ||
      form.githubUrl.trim().length > 0 ||
      form.behanceUrl.trim().length > 0 ||
      customLinksList.some((l) => l.url.trim().length > 0);
  const canSaveLinks = hasLinksChanged && isLinksValid && !isSaving;

  // Copy helper
  const copyToClipboard = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(msg);
    } catch {
      toast.error("Failed to copy");
    }
  };

  // Copy public candidate share link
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

  // Profile data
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
    educations,
    projects,
    categories,
    targetRoles,
    targetLocations,
    workModes,
    activeLinks,
  } = viewData;

  const { featuredProject, otherProjects } = splitFeaturedProject(projects);
  const [recommendedGroups, setRecommendedGroups] = useState<
    RecommendedCommunityGroup[]
  >([]);

  const categoriesKey = categories.join(",");
  const locationsKey = targetLocations.join(",");
  const workModesKey = workModes.join(",");

  useEffect(() => {
    if (!categoriesKey) return;

    const controller = new AbortController();
    const params = new URLSearchParams({
      categories: categoriesKey,
    });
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
      .catch(() => { });

    return () => controller.abort();
  }, [categoriesKey, locationsKey, workModesKey]);

  const visibleRecommendedGroups = categoriesKey ? recommendedGroups : [];

  if (isLoading || (user && !profile)) {
    return <CandidateDetailSkeleton />;
  }

  if (!user) {
    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center bg-surface-base px-4">
        <div className="w-full max-w-sm text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-subtle text-text-muted">
            <RiLockFill size={18} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-text-primary">
            Sign in to view your profile
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            Manage your candidate details, resume, and preferences.
          </p>
          <Link
            href="/login?redirect=/profile"
            className="mt-5 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-control bg-brand text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.99]"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const inputClass =
    "mt-1 min-h-9 w-full rounded-control bg-surface-base px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none";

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

      {/* HERO: Concentric rings behind the avatar */}
      <div className="relative overflow-hidden">
        <div className="relative mx-auto max-w-5xl px-4 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-8">
          <header className="flex flex-col items-center text-center sm:items-start sm:text-left">
            {/* Avatar with concentric radial rings */}
            <div
              className="hero-in relative h-20 w-20 sm:h-24 sm:w-24"
              style={{ "--d": "0ms" } as React.CSSProperties}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[min(56rem,90vw)] w-[min(56rem,90vw)] -translate-x-1/2 -translate-y-1/2 text-brand"
                style={{
                  WebkitMaskImage:
                    "radial-gradient(circle closest-side, black 20%, transparent 100%)",
                  maskImage:
                    "radial-gradient(circle closest-side, black 20%, transparent 100%)",
                }}
              >
                {[
                  { size: "20%", o: 0.22 },
                  { size: "34%", o: 0.17 },
                  { size: "50%", o: 0.13 },
                  { size: "70%", o: 0.09 },
                  { size: "100%", o: 0.06 },
                ].map((r) => (
                  <span
                    key={r.size}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-current"
                    style={{ width: r.size, height: r.size, opacity: r.o }}
                  />
                ))}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/avif"
                className="hidden"
                onChange={handleAvatarFileSelect}
                disabled={isUploadingAvatar}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingAvatar}
                title="Change profile photo"
                aria-label="Change profile photo"
                className="relative group inline-block cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed"
              >
                {avatarUrl && !avatarError ? (
                  <Image
                    src={avatarUrl}
                    alt={name}
                    width={96}
                    height={96}
                    priority
                    onError={() => setAvatarError(true)}
                    className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-full object-cover ring-4 ring-surface-base shadow-subtle transition duration-200 group-hover:brightness-90"
                  />
                ) : (
                  <div className="relative flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full bg-brand text-xl sm:text-2xl font-bold text-text-inverse ring-4 ring-surface-base shadow-subtle transition duration-200 group-hover:brightness-90">
                    {initials}
                  </div>
                )}

                {/* Hover Camera Overlay & Loading Indicator */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-[2px] transition duration-200 group-hover:opacity-100"
                >
                  {isUploadingAvatar ? (
                    <RiLoader4Line size={22} className="animate-spin text-white" />
                  ) : (
                    <>
                      <RiCameraFill size={16} />
                      <span className="mt-0.5 text-[10px] font-semibold tracking-wide">Photo</span>
                    </>
                  )}
                </span>

                {/* Floating Badge (always visible on bottom-right of avatar) */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-0.5 -right-0.5 z-20 flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-surface-card text-text-primary shadow-md ring-2 ring-surface-base transition group-hover:bg-brand group-hover:text-text-inverse dark:bg-surface-subtle"
                >
                  {isUploadingAvatar ? (
                    <RiLoader4Line size={12} className="animate-spin" />
                  ) : (
                    <RiCameraFill size={13} />
                  )}
                </span>
              </button>
            </div>

            {/* Candidate Title & Headline */}
            <h1
              className="hero-in mt-3.5 text-3xl font-bold tracking-tight sm:mt-4 sm:text-5xl lg:text-6xl break-words"
              style={{ "--d": "160ms" } as React.CSSProperties}
            >
              {name}
            </h1>
            <p
              className="hero-in mt-2 text-base text-text-secondary sm:text-lg lg:text-xl leading-snug sm:leading-normal"
              style={{ "--d": "240ms" } as React.CSSProperties}
            >
              {headline || (
                <span className="italic text-text-muted">
                  No headline set yet · Click &quot;Edit profile&quot; to describe your role
                </span>
              )}
            </p>

            {/* Location & Links Bar */}
            <div
              className="hero-in mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2 text-xs sm:mt-5 sm:gap-x-5 sm:text-sm"
              style={{ "--d": "320ms" } as React.CSSProperties}
            >
              {location ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-text-secondary">
                  <RiMapPin2Fill size={14} className="text-brand" />
                  {location}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => openModal("basics")}
                  className="inline-flex cursor-pointer items-center gap-1 text-text-muted hover:text-brand hover:underline"
                >
                  <RiMapPin2Fill size={13} />
                  <span>+ Add location</span>
                </button>
              )}

              {(form.experienceYears.trim() !== "" ||
                computeExperienceYears(experiences) > 0) && (() => {
                  const displayYears =
                    form.experienceYears.trim() !== ""
                      ? Number(form.experienceYears)
                      : computeExperienceYears(experiences);
                  return (
                    <span className="inline-flex items-center gap-1.5 font-medium text-text-secondary">
                      <RiBriefcase4Fill size={13} className="text-brand" />
                      {displayYears === 0 ? "Fresher" : `${displayYears} yrs experience`}
                    </span>
                  );
                })()}

              {activeLinks.length > 0 && (
                <div className="basis-full h-0" aria-hidden="true" />
              )}

              {activeLinks.map((l) => (
                <a
                  key={`${l.label}-${l.href}`}
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-brand transition hover:underline"
                >
                  <LinkPlatformIcon url={l.href} size={13} />
                  <span>{l.label}</span>
                </a>
              ))}

              {activeLinks.length < 9 && (
                <button
                  type="button"
                  onClick={() => openModal("links")}
                  className="inline-flex cursor-pointer items-center gap-1 font-medium text-brand transition hover:underline"
                >
                  <RiLink size={12} />
                  <span>{activeLinks.length === 0 ? "Add links (Portfolio, LinkedIn, GitHub, Behance...)" : "Add link"}</span>
                </button>
              )}
            </div>

            {/* About / Summary (above buttons) */}
            <div
              className="hero-in mt-4 w-full max-w-2xl sm:mt-5"
              style={{ "--d": "360ms" } as React.CSSProperties}
            >
              {summary ? (
                <div className="space-y-1.5">
                  <p className="text-sm leading-relaxed text-text-secondary whitespace-pre-line">
                    {summary}
                  </p>
                  <button
                    type="button"
                    onClick={() => openModal("bio")}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    <RiPencilFill size={11} />
                    <span>Edit summary</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openModal("bio")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-surface-card px-3 py-1.5 text-xs font-medium text-text-muted transition hover:text-brand"
                >
                  <RiAddLine size={13} />
                  <span>Add a short bio / summary</span>
                </button>
              )}
            </div>

            {/* Compact Action Buttons (h-9) */}
            <div
              className="hero-in mt-6 flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:mt-7 sm:gap-3"
              style={{ "--d": "400ms" } as React.CSSProperties}
            >
              <button
                type="button"
                onClick={() => openModal("basics")}
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover shadow-subtle active:scale-[0.98]"
              >
                <RiPencilFill size={13} />
                <span>Edit Profile</span>
              </button>

              <Link
                href="/profile/preview"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
              >
                <RiEyeFill size={13} />
                <span>Preview</span>
              </Link>

              {resumeUrl ? (
                <>
                  <a
                    href="/api/profile/resume"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                  >
                    <RiEyeFill size={13} />
                    <span>View Resume</span>
                  </a>
                  <a
                    href="/api/profile/resume?download=1"
                    download={resumeName}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                  >
                    <RiDownloadLine size={13} />
                    <span>Download PDF</span>
                  </a>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => openModal("resume")}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft"
                >
                  <RiUpload2Line size={13} />
                  <span>Upload Resume</span>
                </button>
              )}
            </div>
          </header>
        </div>
      </div>

      {/* MAIN CONTAINER: 2-COLUMN EDITORIAL (Sticky facts left + story right) */}
      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-8 sm:pb-20">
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

          {/* ---------- LEFT: Recruiter Facts & Account Details ---------- */}
          <aside className="space-y-4 sm:space-y-6 lg:sticky lg:top-14 lg:self-start lg:space-y-7">

            {/* Profile completion progress */}
            <ProfileProgress
              profile={profile}
              user={user}
              onOpenModal={openModal}
            />

            {/* At a glance (Mobile responsive 2-column or desktop stack) */}
            <section className="space-y-4 rounded-control bg-surface-card p-4 lg:rounded-none lg:bg-transparent lg:p-0">
              <div className="flex items-baseline justify-between gap-2">
                <Heading>At a glance</Heading>
                <button
                  type="button"
                  onClick={() => openModal("basics")}
                  className="text-xs font-semibold text-brand hover:underline lg:hidden"
                >
                  Edit
                </button>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:text-sm lg:block lg:space-y-3">
                {headline && (
                  <div className="min-w-0">
                    <dt className="text-2xs text-text-muted">Role focus</dt>
                    <dd className="mt-0.5 text-text-secondary truncate sm:whitespace-normal">
                      {headline}
                    </dd>
                  </div>
                )}

                {skills.length > 0 && (
                  <div className="min-w-0">
                    <dt className="text-2xs text-text-muted">Skills</dt>
                    <dd className="mt-0.5 text-text-secondary truncate">{skills.length} listed</dd>
                  </div>
                )}

                <div className="min-w-0">
                  <dt className="text-2xs text-text-muted">Resume</dt>
                  <dd className="mt-0.5 text-brand font-medium truncate">
                    {resumeUrl ? "Attached & active" : "None uploaded"}
                  </dd>
                </div>

                {profile?.expected_salary && (
                  <div className="min-w-0">
                    <dt className="text-2xs text-text-muted">Expected CTC (Private)</dt>
                    <dd className="mt-0.5 text-text-secondary truncate">
                      {profile.expected_salary}
                    </dd>
                  </div>
                )}

                {profile?.notice_period && (
                  <div className="min-w-0">
                    <dt className="text-2xs text-text-muted">Notice Period (Private)</dt>
                    <dd className="mt-0.5 text-text-secondary truncate">
                      {profile.notice_period}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            {/* Contact Details */}
            <section className="space-y-4 rounded-control bg-surface-card p-4 lg:rounded-none lg:bg-transparent lg:p-0">
              <Heading>Contact</Heading>
              <div className="space-y-1.5 text-xs sm:text-sm">
                <a
                  href={`mailto:${email}`}
                  className="block break-all text-text-secondary transition hover:text-brand"
                >
                  {email}
                </a>
                {phone ? (
                  <a
                    href={`tel:${phone.replace(/\s/g, "")}`}
                    className="block text-text-secondary transition hover:text-brand"
                  >
                    {phone}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => openModal("basics")}
                    className="block text-2xs italic text-text-muted hover:text-brand"
                  >
                    + Add phone number
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => copyToClipboard(email, "Email copied")}
                  className="cursor-pointer text-xs font-medium text-brand transition hover:underline"
                >
                  Copy email
                </button>
              </div>
            </section>

            {/* Account & Privacy */}
            <section className="space-y-4 rounded-control bg-surface-card p-4 lg:rounded-none lg:bg-transparent lg:p-0">
              <Heading>Account &amp; Privacy</Heading>
              <div className="space-y-3.5 text-xs">
                {/* Custom /in/<username> Public URL */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-text-primary">
                      Public URL
                    </span>
                    <button
                      type="button"
                      onClick={openUsernameModal}
                      className="cursor-pointer text-xs font-medium text-brand transition hover:underline"
                    >
                      {currentUsername ? "Edit" : "Claim"}
                    </button>
                  </div>
                  <p className="truncate text-2xs text-text-muted">
                    {currentUsername ? (
                      <button
                        type="button"
                        onClick={handleCopyPublicLink}
                        className="cursor-pointer font-medium text-text-secondary hover:text-brand hover:underline"
                        title="Copy public profile URL"
                      >
                        zenoway.online/in/{currentUsername}
                      </button>
                    ) : (
                      "Claim zenoway.online/in/your-name"
                    )}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-text-primary">
                      Profile visibility
                    </span>
                    <p className="mt-0.5 text-2xs leading-relaxed text-text-muted">
                      {currentVisibility === "public"
                        ? "Listed on Talents. Email, phone & resume stay private."
                        : currentVisibility === "unlisted"
                          ? "Hidden from Talents, but your resume link works for recruiters."
                          : "Locked. Only you can view your profile."}
                    </p>
                  </div>
                  <div
                    role="group"
                    aria-label="Profile visibility mode"
                    className="grid grid-cols-3 gap-1 rounded-control bg-surface-subtle p-1"
                  >
                    {(
                      [
                        { mode: "public", label: "Public" },
                        { mode: "unlisted", label: "Unlisted" },
                        { mode: "private", label: "Private" },
                      ] as const
                    ).map(({ mode, label }) => {
                      const active = currentVisibility === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          disabled={isUpdatingVisibility}
                          aria-pressed={active}
                          onClick={() => updateProfileVisibility(mode)}
                          className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-control px-2 py-1.5 text-2xs font-semibold transition-colors disabled:opacity-50 ${active
                            ? "bg-surface-card text-brand shadow-subtle"
                            : "text-text-secondary hover:text-text-primary"
                            }`}
                        >
                          {isUpdatingVisibility && active ? (
                            <RiLoader4Line size={11} className="animate-spin" />
                          ) : null}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyPublicLink}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand-soft py-2 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft/80"
                >
                  {copiedLink ? (
                    <>
                      <RiCheckLine size={13} />
                      <span>Public Link Copied</span>
                    </>
                  ) : (
                    <>
                      <RiShareFill size={13} />
                      <span>Copy Public Link</span>
                    </>
                  )}
                </button>

                <div>
                  <Link
                    href="/settings"
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-control bg-surface-subtle py-2 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                  >
                    <RiSettings3Fill size={13} />
                    <span>Account Settings</span>
                  </Link>
                </div>
              </div>
            </section>
          </aside>

          {/* ---------- RIGHT: Editorial Story & Credentials ---------- */}
          <div className="min-w-0 space-y-8 sm:space-y-10">
            {/* Work Experience Timeline Section */}
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <Heading>Work Experience</Heading>
                <button
                  type="button"
                  onClick={() => openExperienceModal()}
                  className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                >
                  + Add experience
                </button>
              </div>

              {experiences.length > 0 ? (
                <div className="space-y-5">
                  {experiences.map((exp) => (
                    <div key={exp.id} className="group space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-text-primary leading-snug">
                            {exp.role}
                          </h3>
                          <p className="text-xs font-medium text-text-secondary">
                            {exp.company_url && /^https?:\/\//i.test(exp.company_url) ? (
                              <a
                                href={exp.company_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-brand transition hover:underline"
                              >
                                <span>{exp.company}</span>
                                <RiArrowRightUpLine size={11} />
                              </a>
                            ) : (
                              exp.company
                            )}
                            {exp.employment_type && (
                              <>
                                <span className="mx-1.5 text-text-muted">·</span>
                                <span className="text-text-secondary font-normal">
                                  {exp.employment_type}
                                </span>
                              </>
                            )}
                            <span className="mx-1.5 text-text-muted">·</span>
                            <span className="text-text-muted font-normal">
                              {formatExperienceMonth(exp.start_date)} –{" "}
                              {exp.is_current ? "Present" : formatExperienceMonth(exp.end_date)}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openExperienceModal(exp)}
                            className="p-1 text-text-muted hover:text-brand cursor-pointer transition-colors"
                            title="Edit experience"
                            aria-label={`Edit ${exp.role}`}
                          >
                            <RiPencilFill size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleDeleteExperience(exp.id)}
                            className="p-1 text-text-muted hover:text-status-error cursor-pointer transition-colors disabled:opacity-40"
                            title="Delete experience"
                            aria-label={`Delete ${exp.role}`}
                          >
                            <RiDeleteBin6Fill size={13} />
                          </button>
                        </div>
                      </div>

                      {exp.description && (
                        <p className="text-xs leading-relaxed text-text-secondary whitespace-pre-line pt-0.5">
                          {formatExperienceDescription(exp.description)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-control bg-surface-card p-5 text-center">
                  <p className="text-xs text-text-muted">
                    No work experience added yet. Freshers can add internships or showcase a project instead.
                  </p>
                  <button
                    type="button"
                    onClick={() => openExperienceModal()}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
                  >
                    <RiAddLine size={13} />
                    <span>Add Experience</span>
                  </button>
                </div>
              )}
            </section>

            {/* Education Section */}
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <Heading>Education</Heading>
                <button
                  type="button"
                  onClick={() => openEducationModal()}
                  className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                >
                  + Add education
                </button>
              </div>

              {educations.length > 0 ? (
                <div className="space-y-5">
                  {educations.map((edu) => (
                    <div key={edu.id} className="group space-y-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-text-primary leading-snug">
                            {edu.degree}
                            {edu.field_of_study ? ` · ${edu.field_of_study}` : ""}
                          </h3>
                          <p className="text-xs font-medium text-text-secondary">
                            <span>{edu.institution}</span>
                            <span className="mx-1.5 text-text-muted">·</span>
                            <span className="text-text-muted font-normal">
                              {edu.start_year} –{" "}
                              {edu.is_current ? "Present" : edu.end_year || ""}
                            </span>
                            {edu.grade && (
                              <>
                                <span className="mx-1.5 text-text-muted">·</span>
                                <span className="text-brand font-medium">
                                  {edu.grade}
                                </span>
                              </>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEducationModal(edu)}
                            className="p-1 text-text-muted hover:text-brand cursor-pointer transition-colors"
                            title="Edit education"
                            aria-label={`Edit ${edu.degree}`}
                          >
                            <RiPencilFill size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleDeleteEducation(edu.id)}
                            className="p-1 text-text-muted hover:text-status-error cursor-pointer transition-colors disabled:opacity-40"
                            title="Delete education"
                            aria-label={`Delete ${edu.degree}`}
                          >
                            <RiDeleteBin6Fill size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-control bg-surface-card p-5 text-center">
                  <p className="text-xs text-text-muted">
                    Add your degree, college, diploma, or certification to complete your profile.
                  </p>
                  <button
                    type="button"
                    onClick={() => openEducationModal()}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
                  >
                    <RiAddLine size={13} />
                    <span>Add Education</span>
                  </button>
                </div>
              )}
            </section>

            {/* Projects / Portfolio Showcase */}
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

            {/* Job Preferences & Matching Communities */}
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <Heading>Job Preferences</Heading>
                <button
                  type="button"
                  onClick={() => openModal("preferences")}
                  className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                >
                  {categories.length > 0 || targetRoles.length > 0 || targetLocations.length > 0 ? "Edit preferences" : "+ Add preferences"}
                </button>
              </div>

              {categories.length > 0 || targetRoles.length > 0 || targetLocations.length > 0 || workModes.length > 0 ? (
                <div className="grid gap-5 sm:grid-cols-2">
                  {/* Target Roles */}
                  {targetRoles.length > 0 && (
                    <div className="space-y-2">
                      <span className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                        <RiBriefcase4Fill size={12} className="text-brand" />
                        Target Roles
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {targetRoles.map((role) => (
                          <span
                            key={role}
                            className="inline-flex items-center rounded-pill bg-surface-card px-2.5 py-1 text-2xs font-medium text-text-secondary dark:bg-surface-subtle"
                          >
                            {role}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Categories */}
                  {categories.length > 0 && (
                    <div className="space-y-2">
                      <span className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                        <RiStackFill size={12} className="text-brand" />
                        Categories
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {categories.map((cat, idx) => (
                          <span
                            key={cat}
                            className="inline-flex items-center gap-1.5 rounded-pill bg-surface-card px-2.5 py-1 text-2xs font-medium text-text-secondary dark:bg-surface-subtle"
                          >
                            <span>{cat}</span>
                            {idx === 0 && categories.length > 1 && (
                              <span className="text-[10px] font-semibold text-brand">Primary</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Target Locations */}
                  {targetLocations.length > 0 && (
                    <div className="space-y-2">
                      <span className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                        <RiMapPin2Fill size={12} className="text-brand" />
                        Target Locations
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {targetLocations.map((loc) => {
                          const isRemote = loc.toLowerCase().includes("remote");
                          return (
                            <span
                              key={loc}
                              className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-2xs font-medium ${isRemote
                                ? "bg-brand-soft text-brand"
                                : "bg-surface-card text-text-secondary dark:bg-surface-subtle"
                                }`}
                            >
                              {isRemote && <RiComputerFill size={11} />}
                              <span>{loc}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Work Modes */}
                  {workModes.length > 0 && (
                    <div className="space-y-2">
                      <span className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                        <RiBuilding2Fill size={12} className="text-brand" />
                        Work Modes
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {workModes.map((mode) => (
                          <span
                            key={mode}
                            className="inline-flex items-center rounded-pill bg-surface-card px-2.5 py-1 text-2xs font-medium text-text-secondary dark:bg-surface-subtle"
                          >
                            {mode}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-control bg-surface-card p-5 text-center">
                  <p className="text-xs text-text-muted">
                    No target roles, categories, or locations set yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => openModal("preferences")}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
                  >
                    <RiAddLine size={13} />
                    <span>Add Preferences</span>
                  </button>
                </div>
              )}
            </section>

            {/* Skills Section */}
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <Heading>Skills</Heading>
                <button
                  type="button"
                  onClick={() => openModal("skills")}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Edit skills
                </button>
              </div>

              {skills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <span
                      key={s}
                      className="rounded-pill bg-surface-card px-3 py-1 text-xs font-medium text-text-secondary transition-colors hover:bg-brand-soft hover:text-brand dark:bg-surface-subtle"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="rounded-control bg-surface-card p-5 text-center">
                  <p className="text-xs text-text-muted">
                    No skills added. Add tools like Figma, Next.js, Design Systems, React, or TypeScript.
                  </p>
                  <button
                    type="button"
                    onClick={() => openModal("skills")}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
                  >
                    <RiAddLine size={13} />
                    <span>Add Skills</span>
                  </button>
                </div>
              )}
            </section>

            {/* Resume Section */}
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <Heading>Resume &amp; Documents</Heading>
                <button
                  type="button"
                  onClick={() => openModal("resume")}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  {resumeUrl ? "Update resume" : "+ Upload resume"}
                </button>
              </div>

              {resumeUrl ? (
                <div className="flex flex-col gap-4 rounded-control bg-surface-card p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
                      <RiFileTextFill size={18} />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-text-primary truncate max-w-[220px] sm:max-w-xs">
                        {resumeName}
                      </h3>
                      <p className="text-xs text-text-muted">
                        ATS-ready candidate resume · Max 1 MB
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <a
                      href="/api/profile/resume"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand underline-offset-4 hover:underline"
                    >
                      <RiEyeFill size={13} />
                      <span>View Resume</span>
                    </a>
                    <a
                      href="/api/profile/resume?download=1"
                      download={resumeName}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary underline-offset-4 hover:text-brand hover:underline"
                    >
                      <RiDownloadLine size={13} />
                      <span>Download PDF</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="rounded-control bg-surface-card p-5 text-center">
                  <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-brand-soft text-brand">
                    <RiFileTextFill size={16} />
                  </span>
                  <p className="mt-2 text-xs font-semibold text-text-primary">
                    No resume uploaded yet
                  </p>
                  <p className="mt-1 text-2xs text-text-muted">
                    Profiles with resumes receive 3x more views from hiring teams. PDF format, up to 1 MB.
                  </p>
                  <button
                    type="button"
                    onClick={() => openModal("resume")}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
                  >
                    <RiUpload2Line size={13} />
                    <span>Upload Resume (PDF)</span>
                  </button>
                </div>
              )}
            </section>

            {/* Portfolios & Online Links */}
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <Heading>Online Portfolios &amp; Links</Heading>
                <button
                  type="button"
                  onClick={() => openModal("links")}
                  className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                >
                  {activeLinks.length > 0 ? "Edit links" : "+ Add links"}
                </button>
              </div>

              {activeLinks.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  {activeLinks.map((l) => (
                    <a
                      key={`${l.label}-${l.href}`}
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-control bg-surface-card p-3 text-xs text-brand transition-colors hover:bg-brand-soft"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <LinkPlatformIcon url={l.href} size={13} className="shrink-0" />
                        <span className="font-semibold truncate">{l.label}</span>
                      </span>
                      <RiArrowRightUpLine size={13} className="shrink-0" />
                    </a>
                  ))}

                  {/* Add more link card slot */}
                  {activeLinks.length < 8 && (
                    <button
                      type="button"
                      onClick={() => openModal("links")}
                      className="flex items-center justify-center gap-1.5 rounded-control bg-brand-soft/60 p-3 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft cursor-pointer"
                    >
                      <RiLink size={14} />
                      <span>Add more link</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-control bg-surface-card p-4 text-center">
                  <p className="text-xs text-text-muted">
                    Connect your portfolio, GitHub, or LinkedIn to showcase your work.
                  </p>
                  <button
                    type="button"
                    onClick={() => openModal("links")}
                    className="mt-2 text-xs font-semibold text-brand hover:underline"
                  >
                    + Add links
                  </button>
                </div>
              )}
            </section>

            {/* Matching WhatsApp Groups (Last Section) */}
            {visibleRecommendedGroups.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <RiWhatsappFill size={13} className="text-brand" />
                    <Heading>Matching WhatsApp Groups</Heading>
                  </div>
                  <Link
                    href="/communities"
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    Browse all
                  </Link>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {visibleRecommendedGroups.slice(0, 3).map((group) => (
                    <a
                      key={group.id}
                      href={group.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-2 rounded-control bg-surface-card p-3 transition-colors hover:bg-brand-soft hover:text-brand"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-text-primary group-hover:text-brand">
                          {group.groupName}
                        </p>
                        <p className="truncate text-3xs text-text-muted">
                          {group.isCommonFallback
                            ? "Zenoway General Community"
                            : group.category}
                        </p>
                      </div>
                      <RiArrowRightUpLine
                        size={13}
                        className="shrink-0 text-text-muted transition-colors group-hover:text-brand"
                      />
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          SECTIONAL MODALS: BASICS, BIO, SKILLS, RESUME, LINKS
         ========================================================================= */}

      {/* 1. BASICS MODAL */}
      <Modal
        isOpen={activeModal === "basics"}
        onClose={() => {
          if (!isSaving) setActiveModal(null);
        }}
        maxWidth="lg"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title="Edit Profile Basics"
        description="Update your full name, headline, location, and contact phone."
      >
        <form onSubmit={handleSaveProfile} className="flex flex-col">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 max-h-[70vh] pb-6">
            <div>
              <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
                Full Name <span className="text-status-error">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={100}
                placeholder="e.g. Aarav Sharma"
                value={form.fullName}
                onChange={(e) =>
                  setForm({ ...form, fullName: e.target.value })
                }
                className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Total Experience
                </label>
                <span className="text-[11px] text-text-muted">
                  Auto-calculated: {computeExperienceYears(experiences)} yrs
                </span>
              </div>
              {(() => {
                const autoExp = computeExperienceYears(experiences);
                const autoY = Math.floor(autoExp);
                const autoM = Math.round((autoExp - autoY) * 12);
                const raw = form.experienceYears.trim();
                const parsed = raw !== "" ? Number(raw) : null;
                const yVal =
                  parsed !== null && Number.isFinite(parsed)
                    ? String(Math.floor(parsed))
                    : "";
                const mVal =
                  parsed !== null && Number.isFinite(parsed)
                    ? String(Math.round((parsed - Math.floor(parsed)) * 12))
                    : "";
                const updateExp = (nextY: string, nextM: string) => {
                  if (nextY.trim() === "" && nextM.trim() === "") {
                    setForm({ ...form, experienceYears: "" });
                    return;
                  }
                  const y = Math.max(0, Math.min(50, Math.floor(Number(nextY) || 0)));
                  const m = Math.max(0, Math.min(11, Math.floor(Number(nextM) || 0)));
                  const combined = Math.round((y + m / 12) * 10) / 10;
                  setForm({ ...form, experienceYears: String(combined) });
                };
                const isFresher = parsed === 0;
                return (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          max={50}
                          placeholder={String(autoY)}
                          value={yVal}
                          onChange={(e) => updateExp(e.target.value, mVal)}
                          className="h-9 w-full rounded-control bg-surface-base pl-3 pr-12 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-text-muted">
                          yrs
                        </span>
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          max={11}
                          placeholder={String(autoM)}
                          value={mVal}
                          onChange={(e) => updateExp(yVal, e.target.value)}
                          className="h-9 w-full rounded-control bg-surface-base pl-3 pr-12 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-text-muted">
                          mos
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, experienceYears: isFresher ? "" : "0" })
                      }
                      className={`cursor-pointer rounded-pill px-2.5 py-1 text-3xs font-semibold transition ${isFresher
                          ? "bg-brand text-text-inverse"
                          : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
                        }`}
                    >
                      Fresher (0 yrs)
                    </button>
                  </div>
                );
              })()}
            </div>

            <div>
              <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
                Role Headline
              </label>
              <RoleInput
                value={form.headline}
                maxLength={140}
                onChange={(val) => setForm({ ...form, headline: val })}
                onSelectRole={(title, category) => {
                  setForm((prev) => ({ ...prev, headline: title }));
                  if (
                    category &&
                    !categoriesList.includes(category) &&
                    categoriesList.length < 3
                  ) {
                    setCategoriesList((prev) =>
                      prev.includes(category) || prev.length >= 3
                        ? prev
                        : [...prev, category]
                    );
                  }
                }}
                placeholder="e.g. Senior Product Designer · Design Systems & Prototypes"
              />
              {form.headline.trim() && (
                <p className="mt-1.5 flex items-center gap-1.5 text-2xs text-text-muted">
                  <span>Category:</span>
                  <span className="rounded-pill bg-surface-subtle px-2 py-0.5 font-medium text-text-primary">
                    {getCategoryForRole(form.headline)}
                  </span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
                Location
              </label>
              <LocationInput
                value={form.location}
                onChange={(val) =>
                  setForm({ ...form, location: val })
                }
                placeholder="e.g. Bengaluru, Kochi, Mumbai..."
              />
            </div>

            <div>
              <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
                Phone (Private)
              </label>
              <input
                type="tel"
                maxLength={20}
                placeholder="e.g. +91 98765 43210"
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
                className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
                  Expected CTC (Private)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  placeholder="e.g. ₹18 – 24 LPA"
                  value={form.expectedSalary}
                  onChange={(e) =>
                    setForm({ ...form, expectedSalary: e.target.value })
                  }
                  className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
                  Notice Period (Private)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="e.g. 30 days / Immediate"
                  value={form.noticePeriod}
                  onChange={(e) =>
                    setForm({ ...form, noticePeriod: e.target.value })
                  }
                  className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {["Immediate", "15 days", "30 days", "60 days", "90 days"].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setForm({ ...form, noticePeriod: preset })}
                    className={`cursor-pointer rounded-pill px-2.5 py-1 text-3xs font-semibold transition ${form.noticePeriod === preset
                      ? "bg-brand text-text-inverse"
                      : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
                      }`}
                  >
                    {preset}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSaveBasics}
              className="inline-flex h-8.5 items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
            >
              {isSaving ? (
                <>
                  <RiLoader4Line size={13} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* 2. JOB & TARGET PREFERENCES MODAL */}
      <Modal
        isOpen={activeModal === "preferences"}
        onClose={() => {
          if (!isSaving) setActiveModal(null);
        }}
        maxWidth="xl"
        className="md:max-w-xl"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title="Job & Target Preferences"
        description="Set your target roles, categories, locations, and work modes."
      >
        <form onSubmit={handleSaveProfile} className="flex flex-col">
          {/* Segmented 2-Tab Navigation */}
          <div className="border-b border-border-subtle bg-surface-subtle/30 px-5 py-2.5">
            <div className="grid grid-cols-2 gap-1.5 rounded-control bg-surface-base p-1 border border-border-subtle">
              <button
                type="button"
                onClick={() => setPreferencesTab("roles")}
                className={`flex items-center justify-center gap-2 rounded-control px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${preferencesTab === "roles"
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
                className={`flex items-center justify-center gap-2 rounded-control px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${preferencesTab === "location"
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
                {/* 1. Target Roles */}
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
                          onClick={clearAllTargetRoles}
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

                {/* 2. Categories */}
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
              <>
                {/* 3. Target Locations */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
                        Target Locations (Up to {MAX_TARGET_LOCATIONS})
                      </label>
                      <p className="text-2xs text-text-muted">
                        Search preferred cities or states (set Remote under Work Mode below).
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-2xs font-medium text-text-muted">
                        {targetLocationsList.length}/{MAX_TARGET_LOCATIONS}
                      </span>
                      {targetLocationsList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setTargetLocationsList([])}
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
                            className={`inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-medium ${isRemote
                              ? "border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-300"
                              : "border-transparent bg-surface-card text-text-primary"
                              }`}
                          >
                            {isRemote && <RiComputerFill size={11} />}
                            <span>{loc}</span>
                            <button
                              type="button"
                              onClick={() => removeTargetLocation(loc)}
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
                        onChange={(val) => setNewLocationInput(val)}
                        onSelectOption={(val) => addTargetLocation(val)}
                        placeholder="Search city or state (e.g. Kerala, Bengaluru, Kochi...)"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!newLocationInput.trim()}
                      onClick={() => addTargetLocation(newLocationInput)}
                      className="inline-flex h-9 shrink-0 items-center justify-center rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <RiAddLine size={13} className="mr-1" />
                      Add
                    </button>
                  </div>
                </div>

                {/* 4. Work Mode Availability */}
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
                          onClick={() => toggleWorkMode(mode)}
                          className={`inline-flex cursor-pointer items-center gap-2 rounded-control px-4 py-2 text-xs font-semibold transition ${isSelected
                            ? "bg-brand text-text-inverse shadow-subtle"
                            : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
                            }`}
                        >
                          {isSelected ? <RiCheckLine size={13} /> : <RiAddLine size={13} />}
                          <span>{mode}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSavePreferences}
              className="inline-flex h-8.5 items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
            >
              {isSaving ? (
                <>
                  <RiLoader4Line size={13} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Preferences</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* 3. BIO / ABOUT MODAL */}
      <Modal
        isOpen={activeModal === "bio"}
        onClose={() => {
          if (!isSaving) setActiveModal(null);
        }}
        maxWidth="lg"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title="Edit About & Bio"
        description="Highlight your background, design principles, and role focus."
      >
        <form onSubmit={handleSaveProfile} className="flex flex-col">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3 max-h-[70vh]">
            <div>
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Professional Bio / Summary
              </label>
              <textarea
                rows={6}
                maxLength={500}
                placeholder="Describe your design craft, leadership, key milestones, and what roles you are targeting..."
                value={form.summary}
                onChange={(e) =>
                  setForm({ ...form, summary: e.target.value })
                }
                className={`${inputClass} min-h-[132px] resize-none leading-relaxed`}
              />
              <div className="mt-1.5 flex items-center justify-between gap-2 text-2xs text-text-muted">
                <p>
                  Tip: 2–4 sentences focusing on your craft strengths, industries you know well, and the impact you deliver.
                </p>
                <span className="shrink-0 tabular-nums">
                  {form.summary.length} / 500
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSaveBio}
              className="inline-flex h-8.5 items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
            >
              {isSaving ? (
                <>
                  <RiLoader4Line size={13} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Bio</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* EXPERIENCE MODAL (ADD / EDIT WORK HISTORY) */}
      <Modal
        isOpen={activeModal === "experience"}
        onClose={() => {
          if (!isSaving) setActiveModal(null);
        }}
        maxWidth="lg"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title={expForm.id ? "Edit Experience" : "Add Work Experience"}
        description="Add full-time roles, internships, or freelance projects to your work timeline."
      >
        <form onSubmit={handleSaveExperience} className="flex flex-col">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 max-h-[70vh]">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Role / Job Title <span className="text-status-error">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  placeholder="e.g. UI Developer"
                  value={expForm.role}
                  onChange={(e) => setExpForm({ ...expForm, role: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Company Name <span className="text-status-error">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  placeholder="e.g. Uxion Studio"
                  value={expForm.company}
                  onChange={(e) => setExpForm({ ...expForm, company: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Work Type <span className="text-status-error">*</span>
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {["Full-time", "Part-time", "Contract", "Freelance", "Internship"].map((type) => {
                  const active = expForm.employmentType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        setExpForm({
                          ...expForm,
                          employmentType: type,
                        })
                      }
                      className={`cursor-pointer rounded-control px-3 py-1.5 text-xs font-medium transition-colors ${active
                          ? "bg-brand text-text-inverse font-semibold shadow-subtle"
                          : "bg-surface-subtle text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                        }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Company Website <span className="font-normal normal-case">(Optional)</span>
              </label>
              <input
                type="url"
                maxLength={300}
                placeholder="https://company.com"
                value={expForm.companyUrl}
                onChange={(e) => setExpForm({ ...expForm, companyUrl: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Start Date <span className="text-status-error">*</span>
                </label>
                <input
                  type="month"
                  required
                  value={expForm.startDate}
                  onChange={(e) => setExpForm({ ...expForm, startDate: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  End Date {!expForm.isCurrent && <span className="text-status-error">*</span>}
                </label>
                <input
                  type="month"
                  required={!expForm.isCurrent}
                  disabled={expForm.isCurrent}
                  value={expForm.isCurrent ? "" : expForm.endDate}
                  onChange={(e) => setExpForm({ ...expForm, endDate: e.target.value })}
                  className={`${inputClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                />
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-text-primary select-none">
              <Checkbox
                checked={expForm.isCurrent}
                onChange={(e) =>
                  setExpForm({
                    ...expForm,
                    isCurrent: e.target.checked,
                    endDate: e.target.checked ? "" : expForm.endDate,
                  })
                }
              />
              <span>I currently work here</span>
            </label>

            <div>
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Description & Key Impact
              </label>
              <textarea
                rows={4}
                maxLength={500}
                placeholder="Briefly describe your responsibilities, projects shipped, or measurable impact..."
                value={expForm.description}
                onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
                className={`${inputClass} min-h-[96px] resize-none leading-relaxed`}
              />
              <div className="mt-1 text-right text-2xs tabular-nums text-text-muted">
                {expForm.description.length} / 500
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Total Years of Experience
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setExpForm({
                      ...expForm,
                      experienceYears: expForm.experienceYears.trim() === "0" ? "" : "0",
                    })
                  }
                  className={`cursor-pointer rounded-pill px-2.5 py-1 text-3xs font-semibold transition ${expForm.experienceYears.trim() === "0"
                      ? "bg-brand text-text-inverse"
                      : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
                    }`}
                >
                  Fresher (0 yrs)
                </button>
              </div>
              <input
                type="number"
                min={0}
                max={60}
                step="0.5"
                placeholder="e.g. 0 for fresher, or 2.5"
                value={expForm.experienceYears}
                onChange={(e) => setExpForm({ ...expForm, experienceYears: e.target.value })}
                className={`${inputClass} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
              />
              <p className="mt-1 text-2xs text-text-muted">
                Shown on your profile. Leave blank to auto-calculate from your work history.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
            <div>
              {expForm.id && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleDeleteExperience(expForm.id!)}
                  className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-control px-3 text-xs font-semibold text-status-error transition hover:bg-status-error/10 disabled:opacity-50"
                >
                  <RiDeleteBin6Fill size={13} />
                  <span>Delete</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setActiveModal(null)}
                className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  isSaving ||
                  !expForm.role.trim() ||
                  !expForm.company.trim() ||
                  !expForm.startDate.trim() ||
                  (!expForm.isCurrent && !expForm.endDate.trim())
                }
                className="inline-flex h-8.5 items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
              >
                {isSaving ? (
                  <>
                    <RiLoader4Line size={13} className="animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>{expForm.id ? "Update Experience" : "Save Experience"}</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* EDUCATION MODAL (ADD / EDIT EDUCATION) */}
      <Modal
        isOpen={activeModal === "education"}
        onClose={() => {
          if (!isSaving) setActiveModal(null);
        }}
        maxWidth="lg"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title={eduForm.id ? "Edit Education" : "Add Education"}
        description="Add your college degree, bootcamp, diploma, or relevant coursework."
      >
        <form onSubmit={handleSaveEducation} className="flex flex-col">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 max-h-[70vh]">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Degree / Course <span className="text-status-error">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  placeholder="e.g. B.Sc. Computer Science"
                  value={eduForm.degree}
                  onChange={(e) =>
                    setEduForm({ ...eduForm, degree: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Institution / University <span className="text-status-error">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  placeholder="e.g. University of Calicut"
                  value={eduForm.institution}
                  onChange={(e) =>
                    setEduForm({ ...eduForm, institution: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Field of Study <span className="font-normal normal-case">(Optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={140}
                  placeholder="e.g. Computer Science, Product Design"
                  value={eduForm.fieldOfStudy}
                  onChange={(e) =>
                    setEduForm({ ...eduForm, fieldOfStudy: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Grade / CGPA <span className="font-normal normal-case">(Optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={60}
                  placeholder="e.g. 8.6 CGPA or 84%"
                  value={eduForm.grade}
                  onChange={(e) =>
                    setEduForm({ ...eduForm, grade: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Start Year <span className="text-status-error">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  placeholder="e.g. 2019"
                  value={eduForm.startYear}
                  onChange={(e) =>
                    setEduForm({ ...eduForm, startYear: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  End Year {!eduForm.isCurrent && <span className="text-status-error">*</span>}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  required={!eduForm.isCurrent}
                  disabled={eduForm.isCurrent}
                  placeholder="e.g. 2022"
                  value={eduForm.isCurrent ? "" : eduForm.endYear}
                  onChange={(e) =>
                    setEduForm({ ...eduForm, endYear: e.target.value })
                  }
                  className={`${inputClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                />
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-text-primary select-none">
              <Checkbox
                checked={eduForm.isCurrent}
                onChange={(e) =>
                  setEduForm({
                    ...eduForm,
                    isCurrent: e.target.checked,
                    endYear: e.target.checked ? "" : eduForm.endYear,
                  })
                }
              />
              <span>Currently studying here</span>
            </label>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
            <div>
              {eduForm.id && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleDeleteEducation(eduForm.id!)}
                  className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-control px-3 text-xs font-semibold text-status-error transition hover:bg-status-error/10 disabled:opacity-50"
                >
                  <RiDeleteBin6Fill size={13} />
                  <span>Delete</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setActiveModal(null)}
                className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  isSaving ||
                  !eduForm.degree.trim() ||
                  !eduForm.institution.trim() ||
                  !eduForm.startYear.trim() ||
                  (!eduForm.isCurrent && !eduForm.endYear.trim())
                }
                className="inline-flex h-8.5 items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
              >
                {isSaving ? (
                  <>
                    <RiLoader4Line size={13} className="animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>{eduForm.id ? "Update Education" : "Save Education"}</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* 3. SKILLS MODAL WITH INTERACTIVE TAG CHIPS */}
      <Modal
        isOpen={activeModal === "skills"}
        onClose={() => {
          if (!isSaving) setActiveModal(null);
        }}
        maxWidth="lg"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title="Edit Skills & Proficiencies"
        description="Add and manage the tools, technologies, and methodologies that represent your craft."
      >
        <form onSubmit={handleSaveProfile} className="flex flex-col">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 max-h-[70vh]">
            {/* Tag cloud */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Listed Skills ({skillsList.length})
                </label>
                {skillsList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSkillsList([])}
                    className="text-3xs text-text-muted hover:text-status-error transition cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 min-h-[50px] p-2.5 rounded-control bg-surface-subtle/30">
                {skillsList.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 rounded-pill bg-surface-card px-3 py-1 text-xs font-medium text-text-primary shadow-subtle"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      className="text-text-muted hover:text-status-error transition cursor-pointer"
                    >
                      <RiCloseLine size={12} />
                    </button>
                  </span>
                ))}
                {skillsList.length === 0 && (
                  <p className="text-xs text-text-muted italic py-1 px-1">
                    No skills added yet. Type below or pick from recommendations.
                  </p>
                )}
              </div>
            </div>

            {/* Input to type custom skill */}
            <div>
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Add a Skill
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  maxLength={80}
                  placeholder="Type skill & press Enter (e.g. Figma, Next.js, Design Systems)"
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addSkill(newSkillInput);
                    }
                  }}
                  className="flex-1 rounded-control bg-surface-base px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!newSkillInput.trim()}
                  onClick={() => addSkill(newSkillInput)}
                  className="inline-flex h-9 shrink-0 items-center justify-center rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface-subtle disabled:hover:text-text-primary"
                >
                  <RiAddLine size={13} className="mr-1" />
                  Add
                </button>
              </div>
            </div>

            {/* Suggestions */}
            <div className="space-y-1.5 pt-1">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Quick Suggestions (Click to add)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_SKILLS.filter(
                  (s) => !skillsList.some((x) => x.toLowerCase() === s.toLowerCase())
                )
                  .slice(0, 10)
                  .map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addSkill(s)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-pill border border-dashed border-transparent bg-surface-base px-2.5 py-1 text-2xs text-text-secondary transition hover:border-brand hover:bg-brand-soft/20 hover:text-brand"
                    >
                      <RiAddLine size={10} />
                      <span>{s}</span>
                    </button>
                  ))}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSaveSkills}
              className="inline-flex h-8.5 items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
            >
              {isSaving ? (
                <>
                  <RiLoader4Line size={13} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Skills</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* 4. RESUME & PDF UPLOAD MODAL */}
      <Modal
        isOpen={activeModal === "resume"}
        onClose={() => {
          if (!isSaving && !isUploadingResume && !isDeletingResume) setActiveModal(null);
        }}
        maxWidth="md"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title="Resume (PDF)"
        description="Upload your ATS-ready resume PDF document (max 1 MB)."
      >
        <div className="flex flex-col">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 max-h-[70vh]">
            {/* Hidden file input used for both initial upload and replacement */}
            <input
              ref={resumeFileInputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleResumeFileUpload(file);
              }}
            />

            {form.resumeUrl ? (
              /* Active Resume Card (WHEN RESUME EXISTS) */
              <div className="rounded-card bg-surface-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
                      <RiFileTextFill size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-text-primary truncate">
                        {form.resumeName || "Candidate_Resume.pdf"}
                      </p>
                      <p className="text-2xs text-text-muted mt-0.5">
                        Active ATS Resume · Cloud stored · Max 1 MB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isDeletingResume || isUploadingResume}
                    onClick={handleRemoveResume}
                    className="inline-flex shrink-0 items-center gap-1 text-2xs font-semibold text-danger hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {isDeletingResume ? (
                      <>
                        <RiLoader4Line size={11} className="animate-spin" />
                        <span>Removing...</span>
                      </>
                    ) : (
                      <>
                        <RiDeleteBin6Fill size={12} />
                        <span>Remove</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-border-subtle">
                  <a
                    href="/api/profile/resume"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-7.5 items-center gap-1.5 rounded-control bg-surface-subtle px-3 text-2xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                  >
                    <RiDownloadLine size={11} />
                    <span>Download / View</span>
                  </a>
                  <button
                    type="button"
                    disabled={isUploadingResume || isDeletingResume}
                    onClick={() => resumeFileInputRef.current?.click()}
                    className="inline-flex h-7.5 items-center gap-1.5 rounded-control bg-surface-subtle px-3 text-2xs font-medium text-text-primary hover:bg-brand-soft hover:text-brand transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isUploadingResume ? (
                      <>
                        <RiLoader4Line size={11} className="animate-spin" />
                        <span>Replacing...</span>
                      </>
                    ) : (
                      <>
                        <RiUpload2Line size={11} />
                        <span>Replace PDF</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              /* Drag and Drop Zone (ONLY WHEN NO RESUME EXISTS) */
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingResume(true);
                }}
                onDragLeave={() => setIsDraggingResume(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingResume(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleResumeFileUpload(file);
                }}
                onClick={() => {
                  if (!isUploadingResume && !isDeletingResume) {
                    resumeFileInputRef.current?.click();
                  }
                }}
                className={`relative cursor-pointer rounded-card border-2 border-dashed p-6 text-center transition ${isDraggingResume
                  ? "border-brand bg-brand-soft/20 scale-[1.01]"
                  : "border-transparent hover:border-brand bg-surface-subtle/40 hover:bg-surface-subtle/70"
                  } ${isUploadingResume ? "pointer-events-none opacity-60" : ""}`}
              >
                {isUploadingResume ? (
                  <div className="flex flex-col items-center justify-center py-4">
                    <RiLoader4Line size={26} className="animate-spin text-brand" />
                    <p className="mt-2 text-xs font-semibold text-text-primary">
                      Uploading & verifying PDF...
                    </p>
                    <p className="text-2xs text-text-muted mt-0.5">
                      Checking 1 MB size limit & cloud storage
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-soft text-brand">
                      <RiUpload2Line size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-text-primary">
                        Click to upload or drag & drop PDF
                      </p>
                      <p className="text-2xs text-text-muted mt-0.5">
                        Single ATS-optimized resume for recruiters
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded-pill border border-brand/20 bg-brand-soft/40 px-2.5 py-0.5 text-2xs font-semibold text-brand">
                      <span>PDF only · Max 1 MB limit</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Strict Size Limit Callout */}
            <div className="rounded-card bg-surface-subtle/30 p-3 text-2xs text-text-secondary leading-relaxed">
              <span className="font-semibold text-text-primary">Strict 1 MB size limit:</span> Resumes are restricted to 1 MB for optimal recruiter load speeds, minimal data overhead, and universal ATS compatibility.
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isUploadingResume || isDeletingResume}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-5 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
            >
              {form.resumeUrl ? "Done" : "Cancel"}
            </button>
          </div>
        </div>
      </Modal>

      {/* 5. LINKS & PORTFOLIOS MODAL */}
      <Modal
        isOpen={activeModal === "links"}
        onClose={() => {
          if (!isSaving) setActiveModal(null);
        }}
        maxWidth="md"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title="Online Links & Portfolios"
        description="Connect your public portfolio, GitHub, and professional profiles."
      >
        <form onSubmit={handleSaveProfile} className="flex flex-col">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 max-h-[70vh]">
            <div>
              <label className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                <RiGlobalFill size={12} />
                <span>Portfolio Website</span>
              </label>
              <input
                type="url"
                maxLength={300}
                placeholder="https://yourportfolio.design"
                value={form.portfolioUrl}
                onChange={(e) =>
                  setForm({ ...form, portfolioUrl: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                <RiLinkedinBoxFill size={12} />
                <span>LinkedIn Profile</span>
              </label>
              <input
                type="url"
                maxLength={300}
                placeholder="https://linkedin.com/in/username"
                value={form.linkedinUrl}
                onChange={(e) =>
                  setForm({ ...form, linkedinUrl: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                <RiGithubFill size={12} />
                <span>GitHub Profile</span>
              </label>
              <input
                type="url"
                maxLength={300}
                placeholder="https://github.com/username"
                value={form.githubUrl}
                onChange={(e) =>
                  setForm({ ...form, githubUrl: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                <RiBehanceFill size={12} />
                <span>Behance Profile</span>
              </label>
              <input
                type="url"
                maxLength={300}
                placeholder="https://behance.net/username"
                value={form.behanceUrl}
                onChange={(e) =>
                  setForm({ ...form, behanceUrl: e.target.value })
                }
                className={inputClass}
              />
            </div>

            {/* Additional Custom Links (Behance, Dribbble, X, Medium, etc.) */}
            <div className="space-y-2.5 border-t border-border-subtle pt-4">
              <div className="flex items-center justify-between gap-2">
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Other Links (Behance, Dribbble, X, etc.)
                </label>
                {customLinksList.length < MAX_CUSTOM_LINKS && (
                  <button
                    type="button"
                    onClick={() =>
                      setCustomLinksList((prev) => [
                        ...prev,
                        { id: `link_${Date.now()}_${prev.length}`, label: "", url: "" },
                      ])
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-2xs font-semibold text-brand hover:underline"
                  >
                    <RiLink size={12} />
                    <span>Add link</span>
                  </button>
                )}
              </div>

              {customLinksList.length === 0 ? (
                <p className="text-2xs text-text-muted">
                  Add up to {MAX_CUSTOM_LINKS} extra links — platform icons are detected automatically from the URL.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {customLinksList.map((item, idx) => (
                    <div key={item.id || idx} className="flex items-center gap-2">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-surface-subtle text-brand">
                        <LinkPlatformIcon url={item.url} size={14} />
                      </span>
                      <input
                        type="url"
                        maxLength={300}
                        placeholder="https://dribbble.com/username"
                        value={item.url}
                        onChange={(e) => {
                          const nextUrl = e.target.value;
                          setCustomLinksList((prev) =>
                            prev.map((row, rIdx) => {
                              if (rIdx !== idx) return row;
                              const prevAuto = row.url.trim()
                                ? detectLinkPlatform(row.url).defaultLabel
                                : "";
                              const isAutoOrEmpty =
                                !row.label.trim() || row.label.trim() === prevAuto;
                              const nextLabel = nextUrl.trim()
                                ? isAutoOrEmpty
                                  ? detectLinkPlatform(nextUrl).defaultLabel
                                  : row.label
                                : isAutoOrEmpty
                                  ? ""
                                  : row.label;
                              return { ...row, url: nextUrl, label: nextLabel };
                            })
                          );
                        }}
                        className="h-9 min-w-0 flex-1 rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
                      />
                      <input
                        type="text"
                        maxLength={40}
                        placeholder="Label (auto)"
                        value={item.label}
                        onChange={(e) =>
                          setCustomLinksList((prev) =>
                            prev.map((row, rIdx) =>
                              rIdx === idx ? { ...row, label: e.target.value } : row
                            )
                          )
                        }
                        className="h-9 w-28 shrink-0 rounded-control bg-surface-base px-2.5 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setCustomLinksList((prev) => prev.filter((_, rIdx) => rIdx !== idx))
                        }
                        aria-label={`Remove link ${idx + 1}`}
                        className="flex h-9 w-8 shrink-0 cursor-pointer items-center justify-center rounded-control text-text-muted transition hover:bg-status-error/10 hover:text-status-error"
                      >
                        <RiDeleteBin6Fill size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSaveLinks}
              className="inline-flex h-8.5 items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
            >
              {isSaving ? (
                <>
                  <RiLoader4Line size={13} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Links</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      <AvatarCropModal
        isOpen={Boolean(pendingAvatarFile)}
        file={pendingAvatarFile}
        isUploading={isUploadingAvatar}
        onClose={() => setPendingAvatarFile(null)}
        onConfirm={handleCroppedAvatarUpload}
      />

      {/* PROJECT MODAL (ADD / EDIT PROJECT) */}
      <Modal
        isOpen={activeModal === "project"}
        onClose={() => {
          if (!isSaving && !isUploadingProjectThumb) setActiveModal(null);
        }}
        maxWidth="lg"
        variant="auto"
        headerClassName="px-5 py-3.5 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title={projectForm.id ? "Edit Project" : "Add Project"}
        description="Showcase a product, case study, or design engineering build with impact and links."
      >
        <form onSubmit={handleSaveProject} className="flex flex-col">
          <div className="flex-1 overflow-y-auto px-5 pb-5 pt-3.5 sm:px-6 sm:pb-6 sm:pt-4 space-y-4 max-h-[70vh]">
            <input
              ref={projectThumbInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif"
              className="hidden"
              onChange={handleProjectThumbnailSelect}
              disabled={isUploadingProjectThumb}
            />

            {/* Cover Thumbnail Upload (Required) */}
            <div className="space-y-2">
              <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Cover Image (16:10) <span className="text-status-error">*</span>
              </label>

              {projectForm.thumbnailUrl ? (
                <div className="space-y-2">
                  {failedThumbPreviewUrl === projectForm.thumbnailUrl.trim() ? (
                    <div className="rounded-control bg-status-error-bg px-3 py-2.5 text-2xs leading-relaxed text-status-error">
                      The existing cover image could not be loaded. Please click <strong>Replace image</strong> below to upload a screenshot.
                    </div>
                  ) : (
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-control bg-surface-subtle ring-1 ring-black/[0.08] dark:ring-white/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={projectForm.thumbnailUrl}
                        alt="Project cover preview"
                        onError={() =>
                          setFailedThumbPreviewUrl(projectForm.thumbnailUrl.trim())
                        }
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={isUploadingProjectThumb}
                      onClick={() => projectThumbInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand hover:underline disabled:opacity-50"
                    >
                      <RiImageAddFill size={13} />
                      <span>{isUploadingProjectThumb ? "Uploading..." : "Replace image"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isUploadingProjectThumb}
                      onClick={() => {
                        setFailedThumbPreviewUrl(null);
                        setProjectForm((prev) => ({ ...prev, thumbnailUrl: "" }));
                      }}
                      className="text-xs font-medium text-text-muted hover:text-status-error cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isUploadingProjectThumb}
                  onClick={() => projectThumbInputRef.current?.click()}
                  className="flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-control border border-dashed border-transparent bg-surface-base px-4 py-5 text-center transition hover:border-brand hover:bg-brand-soft/20 disabled:opacity-50"
                >
                  {isUploadingProjectThumb ? (
                    <>
                      <RiLoader4Line size={20} className="animate-spin text-brand" />
                      <span className="text-xs font-medium text-text-secondary">
                        Optimizing & uploading cover...
                      </span>
                    </>
                  ) : (
                    <>
                      <RiImageAddFill size={20} className="text-brand" />
                      <span className="text-xs font-semibold text-text-primary">
                        Upload 16:10 cover image
                      </span>
                      <span className="text-2xs text-text-muted">
                        PNG, JPG, or WebP · Automatically cropped & compressed
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div>
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Project / Case Study Link <span className="font-normal normal-case">(Optional)</span>
              </label>
              <input
                type="url"
                maxLength={300}
                placeholder="https://behance.net/... or https://yourproject.com"
                value={projectForm.demoUrl}
                onChange={(e) => setProjectForm({ ...projectForm, demoUrl: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Project Title <span className="text-status-error">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={140}
                placeholder="e.g. Chroma Design System 2.0"
                value={projectForm.title}
                onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Category
                </label>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="e.g. B2B SaaS"
                  value={projectForm.category}
                  onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-1">
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Your Role
                </label>
                <input
                  type="text"
                  maxLength={100}
                  placeholder="e.g. Lead Designer"
                  value={projectForm.role}
                  onChange={(e) => setProjectForm({ ...projectForm, role: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-1">
                <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Year
                </label>
                <input
                  type="text"
                  maxLength={10}
                  placeholder="e.g. 2025"
                  value={projectForm.year}
                  onChange={(e) => setProjectForm({ ...projectForm, year: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Description <span className="text-status-error">*</span>
              </label>
              <textarea
                rows={3}
                required
                maxLength={500}
                placeholder="What problem did you solve, how was it built, and what made it stand out?"
                value={projectForm.description}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, description: e.target.value })
                }
                className={`${inputClass} min-h-[80px] resize-none leading-relaxed`}
              />
              <div className="mt-1 text-right text-2xs tabular-nums text-text-muted">
                {projectForm.description.length} / 500
              </div>
            </div>

            <div>
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Measurable Impact <span className="font-normal normal-case">(Optional)</span>
              </label>
              <input
                type="text"
                maxLength={200}
                placeholder="e.g. Used by 60+ engineers · 42% faster sprint delivery"
                value={projectForm.impact}
                onChange={(e) => setProjectForm({ ...projectForm, impact: e.target.value })}
                className={inputClass}
              />
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Tools &amp; Tags <span className="font-normal normal-case">(Up to 8)</span>
              </label>
              {projectForm.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {projectForm.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-pill bg-brand-soft px-2.5 py-1 text-2xs font-semibold text-brand"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeProjectTag(tag)}
                        aria-label={`Remove ${tag}`}
                        className="cursor-pointer rounded-full p-0.5 hover:bg-brand/15"
                      >
                        <RiCloseLine size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={50}
                  placeholder="Type a tag and press Enter (e.g. Figma, Next.js)"
                  value={projectForm.newTagInput}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, newTagInput: e.target.value })
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addProjectTag(projectForm.newTagInput);
                    }
                  }}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => addProjectTag(projectForm.newTagInput)}
                  className="mt-1 inline-flex shrink-0 cursor-pointer items-center rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
                >
                  Add
                </button>
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2.5 pt-1 text-xs font-medium text-text-primary select-none">
              <Checkbox
                checked={projectForm.isFeatured}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, isFeatured: e.target.checked })
                }
              />
              <span>Feature this project at the top of my profile</span>
            </label>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
            <div>
              {projectForm.id && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleDeleteProject(projectForm.id!)}
                  className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-control px-3 text-xs font-semibold text-status-error transition hover:bg-status-error/10 disabled:opacity-50"
                >
                  <RiDeleteBin6Fill size={13} />
                  <span>Delete</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isSaving || isUploadingProjectThumb}
                onClick={() => setActiveModal(null)}
                className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  isSaving ||
                  isUploadingProjectThumb ||
                  !projectForm.title.trim() ||
                  !projectForm.description.trim()
                }
                className="inline-flex h-8.5 items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
              >
                {isSaving ? (
                  <>
                    <RiLoader4Line size={13} className="animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>{projectForm.id ? "Update Project" : "Save Project"}</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      <ProjectPreviewModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        isFeatured={Boolean(
          selectedProject && featuredProject && selectedProject.id === featuredProject.id
        )}
        onSetFeatured={handleSetFeaturedProject}
        isSaving={isSaving}
      />

      {/* CUSTOM PUBLIC PROFILE URL MODAL */}
      <Modal
        isOpen={activeModal === "username"}
        onClose={() => {
          if (!isSavingUsername) setActiveModal(null);
        }}
        maxWidth="sm"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title="Custom Profile URL"
        description="Choose a clean, memorable LinkedIn-style handle for your Zenoway profile."
      >
        <form onSubmit={handleSaveUsername} className="flex flex-col">
          <div className="p-5 sm:p-6 space-y-4">
            <div>
              <label
                htmlFor="custom-username-input"
                className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5"
              >
                Profile Handle
              </label>
              <div className="flex h-9 items-center overflow-hidden rounded-control bg-surface-base focus-within:border-brand transition">
                <span className="shrink-0 border-r border-border-subtle bg-surface-subtle px-2.5 py-2 text-xs font-medium text-text-muted select-none">
                  zenoway.online/in/
                </span>
                <input
                  id="custom-username-input"
                  type="text"
                  autoFocus
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={30}
                  placeholder="your-name"
                  value={usernameInput}
                  onChange={(e) =>
                    setUsernameInput(normalizeUsername(e.target.value))
                  }
                  className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-xs font-medium text-text-primary placeholder:text-text-muted focus:outline-none"
                />
              </div>

              {usernameHint && (
                <p
                  className={`mt-1.5 flex items-center gap-1.5 text-2xs font-medium ${usernameStatus === "available"
                    ? "text-status-success"
                    : usernameStatus === "unavailable"
                      ? "text-status-error"
                      : "text-text-muted"
                    }`}
                >
                  {usernameStatus === "checking" && (
                    <RiLoader4Line size={12} className="animate-spin shrink-0" />
                  )}
                  {usernameStatus === "available" && (
                    <RiCheckLine size={12} className="shrink-0" />
                  )}
                  <span>{usernameHint}</span>
                </p>
              )}

              <p className="mt-2 text-2xs leading-relaxed text-text-muted">
                Use 3–30 lowercase letters, numbers, or single hyphens. Changing your handle updates your share link immediately.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSavingUsername}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                isSavingUsername ||
                usernameStatus === "checking" ||
                usernameStatus === "unavailable" ||
                !validateUsername(usernameInput).valid
              }
              className="inline-flex h-8.5 cursor-pointer items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
            >
              {isSavingUsername ? (
                <>
                  <RiLoader4Line size={13} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save URL</span>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
