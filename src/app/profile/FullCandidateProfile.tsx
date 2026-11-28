"use client";

import { useState, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ExternalLink,
  Github,
  Globe,
  Linkedin,
  MapPin,
  Pencil,
  Plus,
  Share2,
  Trash2,
  Lock,
  FileText,
  Download,
  Loader2,
  Check,
  Eye,
  EyeOff,
  LogOut,
  X,
  Briefcase,
  Laptop,
  Building2,
  Camera,
  Upload,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth, type WorkExperience } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import Modal from "@/app/components/Modal";
import CandidateDetailSkeleton from "@/app/components/CandidateDetailSkeleton";
import LocationInput from "./LocationInput";
import { compressAvatarImage, formatBytes } from "@/lib/image-compression";

const LINK_ICONS: Record<string, React.ReactNode> = {
  Portfolio: <Globe size={13} strokeWidth={1.8} />,
  LinkedIn: <Linkedin size={13} strokeWidth={1.8} />,
  GitHub: <Github size={13} strokeWidth={1.8} />,
};

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
      {children}
    </h2>
  );
}

function formatExperienceMonth(ym?: string | null): string {
  if (!ym) return "";
  const [year, month] = ym.split("-");
  if (!year || !month) return ym;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mIdx = parseInt(month, 10) - 1;
  return `${months[mIdx] || month} ${year}`;
}

export default function FullCandidateProfile() {
  const { user, profile, isLoading, refreshProfile, signOut } = useAuth();

  // Sectional Edit Modal State
  type ActiveModalType = "basics" | "preferences" | "bio" | "experience" | "skills" | "links" | "resume" | null;
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Loading states
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Resume upload states & refs (strict 1MB limit)
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [isDeletingResume, setIsDeletingResume] = useState(false);
  const [isDraggingResume, setIsDraggingResume] = useState(false);
  const resumeFileInputRef = useRef<HTMLInputElement>(null);

  // Profile public/hidden visibility state (UI only)
  const [isProfilePublic, setIsProfilePublic] = useState(true);

  const toggleProfileVisibility = () => {
    setIsProfilePublic((prev) => {
      const next = !prev;
      toast(
        next
          ? "Profile is now visible to the public and hiring teams."
          : "Profile is now hidden from public search.",
        {
          icon: next ? "🌐" : "🔒",
          duration: 3500,
        }
      );
      return next;
    });
  };

  // Work Experience modal form state
  const [expForm, setExpForm] = useState({
    id: "" as string | null,
    role: "",
    company: "",
    companyUrl: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    description: "",
  });

  // Form State for candidate profile fields
  const [form, setForm] = useState({
    fullName: "",
    headline: "",
    location: "",
    phone: "",
    summary: "",
    resumeUrl: "",
    resumeName: "",
    portfolioUrl: "",
    linkedinUrl: "",
    githubUrl: "",
  });

  // Snapshot of initial values to detect changes (dirty state)
  const [initialForm, setInitialForm] = useState({
    fullName: "",
    headline: "",
    location: "",
    phone: "",
    summary: "",
    resumeUrl: "",
    resumeName: "",
    portfolioUrl: "",
    linkedinUrl: "",
    githubUrl: "",
  });

  // Skills tag editor state
  const [skillsList, setSkillsList] = useState<string[]>([]);
  const [initialSkills, setInitialSkills] = useState<string[]>([]);
  const [newSkillInput, setNewSkillInput] = useState("");

  // Job Preferences state (Target Roles, Target Locations including Remote, Work Modes)
  const [targetRolesList, setTargetRolesList] = useState<string[]>([]);
  const [initialTargetRoles, setInitialTargetRoles] = useState<string[]>([]);
  const [newRoleInput, setNewRoleInput] = useState("");

  const [targetLocationsList, setTargetLocationsList] = useState<string[]>([]);
  const [initialTargetLocations, setInitialTargetLocations] = useState<string[]>([]);
  const [newLocationInput, setNewLocationInput] = useState("");

  const [workModesList, setWorkModesList] = useState<string[]>([]);
  const [initialWorkModes, setInitialWorkModes] = useState<string[]>([]);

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

  const SUGGESTED_TARGET_ROLES = [
    "Product Designer",
    "UI/UX Designer",
    "UI Developer",
    "Frontend Developer",
    "Design Engineer",
    "UX Researcher",
    "Design System Specialist",
    "Interaction Designer",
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

  // Open specific sectional modal
  const openModal = (type: ActiveModalType) => {
    const baseForm = {
      fullName:
        profile?.full_name ||
        user?.user_metadata?.full_name ||
        user?.user_metadata?.name ||
        "",
      headline: profile?.headline || "",
      location: profile?.location || "",
      phone: profile?.phone || "",
      summary: profile?.summary || "",
      resumeUrl: profile?.resume_url || "",
      resumeName: profile?.resume_name || (profile?.resume_url ? "Candidate_Resume.pdf" : ""),
      portfolioUrl: profile?.portfolio_url || "",
      linkedinUrl: profile?.linkedin_url || "",
      githubUrl: profile?.github_url || "",
    };
    const baseSkills = profile?.skills || [];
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

    setForm(baseForm);
    setInitialForm(baseForm);
    setSkillsList(baseSkills);
    setInitialSkills(baseSkills);
    setNewSkillInput("");

    setTargetRolesList(baseRoles);
    setInitialTargetRoles(baseRoles);
    setNewRoleInput("");

    setTargetLocationsList(baseLocations);
    setInitialTargetLocations(baseLocations);
    setNewLocationInput("");

    setWorkModesList(baseModes);
    setInitialWorkModes(baseModes);

    setActiveModal(type);
  };

  // Add skill to tag list
  const addSkill = (val: string) => {
    const trimmed = val.replace(/,/g, "").trim();
    if (!trimmed) return;
    if (!skillsList.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkillsList((prev) => [...prev, trimmed]);
    }
    setNewSkillInput("");
  };

  // Remove skill
  const removeSkill = (skillToRemove: string) => {
    setSkillsList((prev) => prev.filter((s) => s !== skillToRemove));
  };

  // Target Roles handlers
  const addTargetRole = (val: string) => {
    const trimmed = val.replace(/,/g, "").trim();
    if (!trimmed) return;
    if (!targetRolesList.some((r) => r.toLowerCase() === trimmed.toLowerCase())) {
      setTargetRolesList((prev) => [...prev, trimmed]);
    }
    setNewRoleInput("");
  };

  const removeTargetRole = (roleToRemove: string) => {
    setTargetRolesList((prev) => prev.filter((r) => r !== roleToRemove));
  };

  // Target Locations handlers
  const addTargetLocation = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!targetLocationsList.some((l) => l.toLowerCase() === trimmed.toLowerCase())) {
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

  // Profile photo upload with automatic client-side compression
  const handleAvatarFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setIsUploadingAvatar(true);
    const toastId = toast.loading("Optimizing photo in browser...");
    try {
      // 1. In-browser compress & center square-crop
      const compressed = await compressAvatarImage(file, {
        maxDimension: 384,
        quality: 0.82,
        mimeType: "image/webp",
      });

      toast.loading(
        `Uploading (${formatBytes(compressed.compressedSize)} · ${compressed.reductionPercentage}% smaller)...`,
        { id: toastId }
      );

      // 2. Upload via API
      const formData = new FormData();
      formData.append("avatar", compressed.file);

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
      await refreshProfile();
    } catch (err: unknown) {
      console.error("Avatar upload error:", err);
      const msg = err instanceof Error ? err.message : "Error uploading avatar";
      toast.error(msg, { id: toastId, duration: 6000 });
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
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
      const supabase = createClient();
      const payload: any = {
        id: user.id,
        email: user.email || "",
        full_name: form.fullName.trim() || null,
        headline: form.headline.trim() || null,
        location: form.location.trim() || null,
        phone: form.phone.trim() || null,
        summary: form.summary.trim() || null,
        resume_url: form.resumeUrl.trim() || null,
        resume_name: form.resumeName.trim() || null,
        skills: skillsList.filter(Boolean),
        target_roles: targetRolesList.filter(Boolean),
        target_locations: targetLocationsList.filter(Boolean),
        work_modes: workModesList.filter(Boolean),
        portfolio_url: form.portfolioUrl.trim() || null,
        linkedin_url: form.linkedinUrl.trim() || null,
        github_url: form.githubUrl.trim() || null,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("profiles").upsert(payload, { onConflict: "id" });

      if (error && error.message.includes("column")) {
        delete payload.target_roles;
        delete payload.target_locations;
        delete payload.work_modes;
        const retry = await supabase.from("profiles").upsert(payload, { onConflict: "id" });
        if (retry.error) throw retry.error;
      } else if (error) {
        throw error;
      }

      // Always sync target preferences to user_metadata
      await supabase.auth.updateUser({
        data: {
          target_roles: targetRolesList.filter(Boolean),
          target_locations: targetLocationsList.filter(Boolean),
          work_modes: workModesList.filter(Boolean),
        },
      });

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
    if (exp) {
      setExpForm({
        id: exp.id,
        role: exp.role,
        company: exp.company,
        companyUrl: exp.company_url || "",
        startDate: exp.start_date || "",
        endDate: exp.end_date || "",
        isCurrent: Boolean(exp.is_current),
        description: exp.description || "",
      });
    } else {
      setExpForm({
        id: null,
        role: "",
        company: "",
        companyUrl: "",
        startDate: "",
        endDate: "",
        isCurrent: false,
        description: "",
      });
    }
    setActiveModal("experience");
  };

  const saveExperiencesList = async (updatedList: WorkExperience[], successMsg: string) => {
    if (!user) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const sorted = [...updatedList].sort((a, b) =>
        (b.start_date || "").localeCompare(a.start_date || "")
      );

      const { error } = await supabase
        .from("profiles")
        .update({ experiences: sorted, updated_at: new Date().toISOString() })
        .eq("id", user.id);

      if (error && !error.message.includes("column")) {
        throw error;
      }

      // Sync to user_metadata so it persists even before DB migration runs
      await supabase.auth.updateUser({
        data: { experiences: sorted },
      });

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
    if (!expForm.role.trim() || !expForm.company.trim() || !expForm.startDate.trim()) {
      toast.error("Please fill in role, company, and start date.");
      return;
    }
    if (!expForm.isCurrent && !expForm.endDate.trim()) {
      toast.error("Please select an end date or check 'Currently working here'.");
      return;
    }

    let normalizedCompanyUrl: string | null = null;
    const rawUrl = expForm.companyUrl.trim();
    if (rawUrl) {
      const candidateUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      try {
        const parsed = new URL(candidateUrl);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          normalizedCompanyUrl = parsed.toString();
        } else {
          toast.error("Company website must be a valid http or https URL.");
          return;
        }
      } catch {
        toast.error("Please enter a valid company website URL.");
        return;
      }
    }

    const entry: WorkExperience = {
      id: expForm.id || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`),
      role: expForm.role.trim(),
      company: expForm.company.trim(),
      company_url: normalizedCompanyUrl,
      start_date: expForm.startDate.trim(),
      end_date: expForm.isCurrent ? null : expForm.endDate.trim(),
      is_current: expForm.isCurrent,
      description: expForm.description.trim() || null,
    };

    const updatedList = expForm.id
      ? experiences.map((item) => (item.id === expForm.id ? entry : item))
      : [...experiences, entry];

    await saveExperiencesList(
      updatedList,
      expForm.id ? "Experience updated!" : "Experience added!"
    );
  };

  const handleDeleteExperience = async (id: string) => {
    const updatedList = experiences.filter((item) => item.id !== id);
    await saveExperiencesList(updatedList, "Experience removed");
  };

  const hasPreferencesChanged = useMemo(() => {
    if (targetRolesList.length !== initialTargetRoles.length) return true;
    if (targetLocationsList.length !== initialTargetLocations.length) return true;
    if (workModesList.length !== initialWorkModes.length) return true;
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
  }, [targetRolesList, initialTargetRoles, targetLocationsList, initialTargetLocations, workModesList, initialWorkModes]);

  const canSavePreferences = hasPreferencesChanged && !isSaving;

  // Change detection & validation logic per modal:
  const isBasicsValid = form.fullName.trim().length > 0;
  const hasBasicsChanged =
    form.fullName.trim() !== initialForm.fullName.trim() ||
    form.headline.trim() !== initialForm.headline.trim() ||
    form.location.trim() !== initialForm.location.trim() ||
    form.phone.trim() !== initialForm.phone.trim();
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

  const hasLinksChanged =
    form.portfolioUrl.trim() !== initialForm.portfolioUrl.trim() ||
    form.linkedinUrl.trim() !== initialForm.linkedinUrl.trim() ||
    form.githubUrl.trim() !== initialForm.githubUrl.trim();
  const isLinksValid =
    initialForm.portfolioUrl.trim().length > 0 ||
      initialForm.linkedinUrl.trim().length > 0 ||
      initialForm.githubUrl.trim().length > 0
      ? true
      : form.portfolioUrl.trim().length > 0 ||
      form.linkedinUrl.trim().length > 0 ||
      form.githubUrl.trim().length > 0;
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
  const handleCopyPublicLink = async () => {
    if (!user) return;
    const publicUrl = `${window.location.origin}/candidates/${user.id}`;
    await copyToClipboard(publicUrl, "Public profile link copied!");
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Account deletion
  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Failed to delete account");
      }

      toast.success("Account deleted successfully.");
      const supabase = createClient();
      await supabase.auth.signOut().catch(() => { });

      setTimeout(() => {
        window.location.href = "/";
      }, 500);
    } catch (err: unknown) {
      console.error("Account deletion error:", err);
      const msg =
        err instanceof Error ? err.message : "Error deleting account";
      toast.error(msg);
      setIsDeleting(false);
    }
  };

  // Profile data
  const name =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "Candidate";

  const initials =
    name
      .split(" ")
      .map((n: string) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "C";

  const avatarUrl =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    "";

  const email = user?.email || profile?.email || "";
  const headline = profile?.headline;
  const location = profile?.location || "";
  const phone = profile?.phone;
  const summary = profile?.summary;
  const resumeUrl = profile?.resume_url;
  const resumeName = profile?.resume_name || "Candidate_Resume.pdf";
  const skills = useMemo(() => profile?.skills || [], [profile?.skills]);
  const experiences = useMemo<WorkExperience[]>(() => {
    if (profile?.experiences && profile.experiences.length > 0) {
      return profile.experiences;
    }
    const meta = user?.user_metadata?.experiences;
    if (Array.isArray(meta) && meta.length > 0) {
      return meta;
    }
    return [];
  }, [profile?.experiences, user?.user_metadata?.experiences]);
  const targetRoles = useMemo(() => {
    if (profile?.target_roles && profile.target_roles.length > 0) {
      return profile.target_roles;
    }
    const meta = user?.user_metadata?.target_roles;
    if (Array.isArray(meta) && meta.length > 0) {
      return meta;
    }
    return [];
  }, [profile?.target_roles, user?.user_metadata?.target_roles]);

  const targetLocations = useMemo(() => {
    if (profile?.target_locations && profile.target_locations.length > 0) {
      return profile.target_locations;
    }
    const meta = user?.user_metadata?.target_locations;
    if (Array.isArray(meta) && meta.length > 0) {
      return meta;
    }
    return [];
  }, [profile?.target_locations, user?.user_metadata?.target_locations]);

  const workModes = useMemo(() => {
    if (profile?.work_modes && profile.work_modes.length > 0) {
      return profile.work_modes;
    }
    const meta = user?.user_metadata?.work_modes;
    if (Array.isArray(meta) && meta.length > 0) {
      return meta;
    }
    return [];
  }, [profile?.work_modes, user?.user_metadata?.work_modes]);
  const linkedin = profile?.linkedin_url;
  const github = profile?.github_url;
  const portfolio = profile?.portfolio_url;

  // Active links list
  const activeLinks = useMemo(() => {
    const list: { label: string; href: string }[] = [];
    if (portfolio) list.push({ label: "Portfolio", href: portfolio });
    if (linkedin) list.push({ label: "LinkedIn", href: linkedin });
    if (github) list.push({ label: "GitHub", href: github });
    return list;
  }, [portfolio, linkedin, github]);

  if (isLoading || !user) {
    return <CandidateDetailSkeleton />;
  }

  const inputClass =
    "mt-1 w-full rounded-control border border-border-default bg-surface-base px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none";

  return (
    <div className="min-h-screen overflow-x-hidden bg-surface-base text-text-primary antialiased selection:bg-brand-soft selection:text-brand">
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
          <header>
            {/* Avatar with concentric radial rings */}
            <div
              className="hero-in relative h-24 w-24"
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

              <div className="relative group cursor-pointer inline-block">
                {avatarUrl && !avatarError ? (
                  <Image
                    src={avatarUrl}
                    alt={name}
                    width={96}
                    height={96}
                    priority
                    unoptimized
                    onError={() => setAvatarError(true)}
                    className="relative h-24 w-24 rounded-full object-cover ring-4 ring-surface-base shadow-subtle transition duration-200 group-hover:brightness-90"
                  />
                ) : (
                  <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-brand text-2xl font-bold text-white ring-4 ring-surface-base shadow-subtle transition duration-200 group-hover:brightness-90">
                    {initials}
                  </div>
                )}

                {/* Hover Camera Overlay & Loading Indicator */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingAvatar}
                  title="Change profile photo"
                  className="absolute inset-0 z-10 flex cursor-pointer flex-col items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-[2px] transition duration-200 group-hover:opacity-100 disabled:cursor-not-allowed"
                >
                  {isUploadingAvatar ? (
                    <Loader2 size={22} className="animate-spin text-white" />
                  ) : (
                    <>
                      <Camera size={18} />
                      <span className="mt-0.5 text-[10px] font-semibold tracking-wide">Photo</span>
                    </>
                  )}
                </button>

                {/* Floating Badge Button (always visible on bottom-right of avatar) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  disabled={isUploadingAvatar}
                  title="Change profile photo"
                  className="absolute -bottom-1 -right-1 z-20 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-brand text-white shadow-md ring-2 ring-surface-base transition hover:bg-brand-hover hover:scale-105 active:scale-95 disabled:opacity-50"
                >
                  {isUploadingAvatar ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <Camera size={13} />
                  )}
                </button>
              </div>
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
              className="hero-in mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:mt-5 sm:gap-x-5 sm:text-sm"
              style={{ "--d": "320ms" } as React.CSSProperties}
            >
              {location ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-text-secondary">
                  <MapPin size={14} strokeWidth={1.8} className="text-brand" />
                  {location}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => openModal("basics")}
                  className="inline-flex cursor-pointer items-center gap-1 text-text-muted hover:text-brand hover:underline"
                >
                  <MapPin size={13} />
                  <span>+ Add location</span>
                </button>
              )}

              {activeLinks.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-text-secondary transition hover:text-brand"
                >
                  {LINK_ICONS[l.label] || <ExternalLink size={13} />}
                  {l.label}
                </a>
              ))}

              {activeLinks.length < 3 && (
                <button
                  type="button"
                  onClick={() => openModal("links")}
                  className="inline-flex cursor-pointer items-center gap-1 text-text-muted transition hover:text-brand hover:underline"
                >
                  <Plus size={12} />
                  <span>{activeLinks.length === 0 ? "Add links (Portfolio, LinkedIn, GitHub)" : "Add link"}</span>
                </button>
              )}
            </div>

            {/* Compact Action Buttons (h-9) */}
            <div
              className="hero-in mt-6 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3"
              style={{ "--d": "400ms" } as React.CSSProperties}
            >
              <button
                type="button"
                onClick={() => openModal("basics")}
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover shadow-subtle active:scale-[0.98]"
              >
                <Pencil size={13} />
                <span>Edit Profile</span>
              </button>

              {resumeUrl ? (
                <a
                  href={resumeUrl}
                  download={resumeName}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control border border-border-default bg-surface-card px-4 text-xs font-semibold text-text-primary transition hover:border-brand hover:text-brand shadow-subtle"
                >
                  <Download size={13} />
                  <span>Resume PDF</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => openModal("resume")}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control border border-dashed border-border-strong bg-surface-base px-3.5 text-xs font-semibold text-brand transition hover:border-brand hover:bg-brand-soft/30"
                >
                  <Upload size={13} />
                  <span>Upload Resume</span>
                </button>
              )}
            </div>
          </header>
        </div>
      </div>

      {/* MAIN CONTAINER: 2-COLUMN EDITORIAL (Sticky facts left + story right) */}
      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-8 sm:pb-20">
        <div className="grid gap-6 pt-4 sm:gap-10 sm:pt-6 lg:grid-cols-[17rem_1fr] lg:gap-14">

          {/* ---------- LEFT: Recruiter Facts & Account Details ---------- */}
          <aside className="space-y-4 sm:space-y-6 lg:sticky lg:top-8 lg:self-start lg:space-y-8">

            {/* At a glance (Mobile responsive 2-column or desktop stack) */}
            <section className="space-y-3 rounded-panel border border-border-subtle/80 bg-surface-card/40 p-4 sm:p-5 lg:border-0 lg:bg-transparent lg:p-0">
              <div className="flex items-center justify-between">
                <Heading>At a glance</Heading>
                <button
                  type="button"
                  onClick={() => openModal("basics")}
                  className="text-2xs font-semibold text-brand hover:underline lg:hidden"
                >
                  Edit
                </button>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs sm:text-sm lg:block lg:space-y-3.5">
                <div className="min-w-0">
                  <dt className="text-2xs text-text-muted">Account</dt>
                  <dd className="mt-0.5 font-semibold text-text-primary truncate">
                    Verified Candidate
                  </dd>
                </div>

                {headline && (
                  <div className="min-w-0">
                    <dt className="text-2xs text-text-muted">Role focus</dt>
                    <dd className="mt-0.5 text-text-secondary truncate sm:whitespace-normal">
                      {headline}
                    </dd>
                  </div>
                )}

                {location && (
                  <div className="min-w-0">
                    <dt className="text-2xs text-text-muted">Location</dt>
                    <dd className="mt-0.5 text-text-secondary truncate">{location}</dd>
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
              </dl>
            </section>

            {/* Job Preferences (Left Sidebar) */}
            <section className="space-y-3 rounded-panel border border-border-subtle/80 bg-surface-card/40 p-4 sm:p-5 lg:border-0 lg:bg-transparent lg:p-0">
              <div className="flex items-center justify-between">
                <Heading>Job Preferences</Heading>
                <button
                  type="button"
                  onClick={() => openModal("preferences")}
                  className="text-2xs font-semibold text-brand hover:underline cursor-pointer"
                >
                  {targetRoles.length > 0 || targetLocations.length > 0 ? "Edit" : "+ Add"}
                </button>
              </div>

              {targetRoles.length > 0 || targetLocations.length > 0 || workModes.length > 0 ? (
                <div className="space-y-3.5 text-xs">
                  {/* Target Roles */}
                  {targetRoles.length > 0 && (
                    <div>
                      <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5 mb-1.5">
                        <Briefcase size={12} className="text-brand" />
                        Target Roles
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {targetRoles.map((role) => (
                          <span
                            key={role}
                            className="inline-flex items-center rounded-pill border border-brand/20 bg-brand-soft/30 px-2.5 py-0.5 text-2xs font-medium text-brand"
                          >
                            {role}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Target Locations */}
                  {targetLocations.length > 0 && (
                    <div>
                      <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5 mb-1.5">
                        <MapPin size={12} className="text-brand" />
                        Target Locations
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {targetLocations.map((loc) => {
                          const isRemote = loc.toLowerCase().includes("remote");
                          return (
                            <span
                              key={loc}
                              className={`inline-flex items-center gap-1 rounded-pill border px-2.5 py-0.5 text-2xs font-medium ${isRemote
                                ? "border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-300"
                                : "border-border-default bg-surface-base text-text-secondary"
                                }`}
                            >
                              {isRemote && <Laptop size={10} />}
                              <span>{loc}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Work Modes */}
                  {workModes.length > 0 && (
                    <div>
                      <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5 mb-1.5">
                        <Building2 size={12} className="text-brand" />
                        Work Modes
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {workModes.map((mode) => (
                          <span
                            key={mode}
                            className="inline-flex items-center rounded-control bg-surface-subtle px-2 py-0.5 text-2xs font-medium text-text-secondary"
                          >
                            {mode}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-card border border-dashed border-border-default bg-surface-base/50 p-3 text-center">
                  <p className="text-2xs text-text-muted">
                    No target roles or locations set yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => openModal("preferences")}
                    className="mt-2 text-2xs font-semibold text-brand hover:underline cursor-pointer"
                  >
                    + Add Preferences
                  </button>
                </div>
              )}
            </section>

            {/* Contact Details */}
            <section className="space-y-3 rounded-panel border border-border-subtle/80 bg-surface-card/40 p-4 sm:p-5 lg:border-0 lg:bg-transparent lg:p-0">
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

            {/* Account & Security (Private Actions) */}
            <section className="space-y-3 rounded-panel border border-border-subtle/80 bg-surface-card/40 p-4 sm:p-5 lg:border-0 lg:bg-transparent lg:p-0">
              <Heading>Account & Security</Heading>
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-3xs text-text-muted uppercase">Google Email</span>
                  <p className="font-medium text-text-primary break-all">{email}</p>
                </div>

                {/* Profile Visibility Switch Row */}
                <div className="flex items-center justify-between pt-1">
                  <div className="min-w-0 pr-3">
                    <span className="text-xs font-semibold text-text-primary block">
                      {isProfilePublic ? "Public Profile" : "Hidden from public"}
                    </span>
                    <p className="text-2xs text-text-muted leading-snug">
                      {isProfilePublic
                        ? "Visible in searches & candidate directories"
                        : "Hidden from public search & directories"}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isProfilePublic}
                    onClick={toggleProfileVisibility}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      isProfilePublic ? "bg-brand" : "bg-border-strong"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        isProfilePublic ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-control border border-border-default bg-surface-base py-2 text-xs font-semibold text-text-secondary transition hover:border-brand hover:text-brand"
                  >
                    <LogOut size={13} />
                    <span>Sign Out</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsDeleteModalOpen(true)}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 py-1 text-2xs font-medium text-status-error hover:underline"
                  >
                    <Trash2 size={11} />
                    <span>Delete account</span>
                  </button>
                </div>
              </div>
            </section>
          </aside>

          {/* ---------- RIGHT: Editorial Story & Credentials ---------- */}
          <main className="min-w-0 space-y-8 sm:space-y-10">
            {/* About / Summary Section */}
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <Heading>About</Heading>
                <button
                  type="button"
                  onClick={() => openModal("bio")}
                  className="text-2xs font-semibold text-brand hover:underline"
                >
                  {summary ? "Edit summary" : "+ Add summary"}
                </button>
              </div>

              {summary ? (
                <div className="space-y-3 text-sm leading-relaxed text-text-secondary whitespace-pre-line">
                  {summary}
                </div>
              ) : (
                <div className="rounded-card border border-dashed border-border-default bg-surface-card/40 p-5 text-center">
                  <p className="text-xs text-text-muted">
                    No summary written yet. Describe your craft, accomplishments, and target roles to attract recruiters.
                  </p>
                  <button
                    type="button"
                    onClick={() => openModal("bio")}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
                  >
                    <Plus size={13} />
                    <span>Write Summary</span>
                  </button>
                </div>
              )}
            </section>

            {/* Work Experience Timeline Section */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <Heading>Work Experience</Heading>
                <button
                  type="button"
                  onClick={() => openExperienceModal()}
                  className="text-2xs font-semibold text-brand hover:underline cursor-pointer"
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
                                className="inline-flex items-center gap-0.5 transition hover:text-brand hover:underline"
                              >
                                <span>{exp.company}</span>
                                <ArrowUpRight size={11} />
                              </a>
                            ) : (
                              exp.company
                            )}
                            <span className="mx-1.5 text-text-muted">·</span>
                            <span className="text-text-muted font-normal">
                              {formatExperienceMonth(exp.start_date)} –{" "}
                              {exp.is_current ? "Present" : formatExperienceMonth(exp.end_date)}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => openExperienceModal(exp)}
                            className="p-1 text-text-muted hover:text-brand cursor-pointer transition"
                            title="Edit experience"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleDeleteExperience(exp.id)}
                            className="p-1 text-text-muted hover:text-status-error cursor-pointer transition disabled:opacity-40"
                            title="Delete experience"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {exp.description && (
                        <p className="text-xs leading-relaxed text-text-secondary whitespace-pre-line pt-0.5">
                          {exp.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-card border border-dashed border-border-default bg-surface-card/40 p-5 text-center">
                  <p className="text-xs text-text-muted">
                    No work experience added yet. Freshers can add internships, freelance work, or skip this section.
                  </p>
                  <button
                    type="button"
                    onClick={() => openExperienceModal()}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
                  >
                    <Plus size={13} />
                    <span>Add Experience</span>
                  </button>
                </div>
              )}
            </section>

            {/* Skills Section */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <Heading>Skills</Heading>
                <button
                  type="button"
                  onClick={() => openModal("skills")}
                  className="text-2xs font-semibold text-brand hover:underline"
                >
                  Edit skills
                </button>
              </div>

              {skills.length > 0 ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {skills.map((s) => (
                      <span
                        key={s}
                        className="rounded-pill border border-border-default bg-surface-card px-3 py-1.5 text-xs font-medium text-text-secondary transition hover:border-brand hover:text-brand"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-card border border-dashed border-border-default bg-surface-card/40 p-5 text-center">
                  <p className="text-xs text-text-muted">
                    No skills added. Add tools like Figma, Next.js, Design Systems, React, or TypeScript.
                  </p>
                  <button
                    type="button"
                    onClick={() => openModal("skills")}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
                  >
                    <Plus size={13} />
                    <span>Add Skills</span>
                  </button>
                </div>
              )}
            </section>

            {/* Resume Section */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <Heading>Resume & Documents</Heading>
                <button
                  type="button"
                  onClick={() => openModal("resume")}
                  className="text-2xs font-semibold text-brand hover:underline"
                >
                  {resumeUrl ? "Update resume" : "+ Upload resume"}
                </button>
              </div>

              {resumeUrl ? (
                <div className="flex flex-col gap-4 rounded-card border border-border-subtle bg-surface-card/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
                      <FileText size={20} />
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

                  <div className="flex items-center gap-3">
                    <a
                      href={resumeUrl}
                      download={resumeName}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand underline-offset-4 hover:underline"
                    >
                      <Download size={13} />
                      <span>Download PDF ↓</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="rounded-card border border-dashed border-border-default bg-surface-card/40 p-5 text-center">
                  <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-brand-soft text-brand">
                    <FileText size={18} />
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
                    <Upload size={13} />
                    <span>Upload Resume (PDF)</span>
                  </button>
                </div>
              )}
            </section>

            {/* Portfolios & Online Links */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <Heading>Online Portfolios & Links</Heading>
                <button
                  type="button"
                  onClick={() => openModal("links")}
                  className="text-2xs font-semibold text-brand hover:underline cursor-pointer"
                >
                  {activeLinks.length > 0 ? "Edit links" : "+ Add links"}
                </button>
              </div>

              {activeLinks.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  {activeLinks.map((l) => (
                    <a
                      key={l.label}
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-control border border-border-default bg-surface-card p-3 text-xs text-text-secondary transition hover:border-brand hover:text-brand"
                    >
                      <span className="flex items-center gap-2">
                        {LINK_ICONS[l.label] || <ExternalLink size={13} />}
                        <span className="font-semibold">{l.label}</span>
                      </span>
                      <ArrowUpRight size={13} />
                    </a>
                  ))}

                  {/* Add more link card slot */}
                  {activeLinks.length < 3 && (
                    <button
                      type="button"
                      onClick={() => openModal("links")}
                      className="flex items-center justify-center gap-1.5 rounded-control border border-dashed border-border-default bg-surface-card/40 p-3 text-xs font-semibold text-text-muted transition hover:border-brand hover:bg-brand-soft/20 hover:text-brand cursor-pointer"
                    >
                      <Plus size={14} />
                      <span>Add more link</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-card border border-dashed border-border-default bg-surface-card/40 p-4 text-center">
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
          </main>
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
            {/* Profile Photo Row */}
            <div className="flex items-center gap-4 rounded-card border border-border-default bg-surface-subtle/40 p-3">
              <div className="relative h-12 w-12 shrink-0">
                {avatarUrl && !avatarError ? (
                  <Image
                    src={avatarUrl}
                    alt={name}
                    width={48}
                    height={48}
                    unoptimized
                    onError={() => setAvatarError(true)}
                    className="h-12 w-12 rounded-full object-cover ring-2 ring-border-default"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-sm font-bold text-white ring-2 ring-border-default">
                    {initials}
                  </div>
                )}
                {isUploadingAvatar && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white">
                    <Loader2 size={16} className="animate-spin" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <span className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  Profile Photo
                </span>
                <p className="mt-0.5 text-2xs text-text-muted truncate">
                  Auto-optimized to ~30KB WebP for instant loading.
                </p>
              </div>

              <button
                type="button"
                disabled={isUploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-control border border-border-default bg-surface-card px-3 py-1.5 text-xs font-semibold text-text-primary shadow-subtle transition hover:border-brand hover:text-brand disabled:opacity-50"
              >
                {isUploadingAvatar ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Camera size={13} />
                )}
                <span>Change</span>
              </button>
            </div>

            <div>
              <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
                Full Name <span className="text-status-error">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Aarav Sharma"
                value={form.fullName}
                onChange={(e) =>
                  setForm({ ...form, fullName: e.target.value })
                }
                className="h-9 w-full rounded-control border border-border-default bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
              />
            </div>

            <div>
              <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
                Role Headline
              </label>
              <input
                type="text"
                placeholder="e.g. Senior Product Designer · Design Systems & Prototypes"
                value={form.headline}
                onChange={(e) =>
                  setForm({ ...form, headline: e.target.value })
                }
                className="h-9 w-full rounded-control border border-border-default bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
              />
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
                placeholder="e.g. +91 98765 43210"
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
                className="h-9 w-full rounded-control border border-border-default bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-border-default bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control border border-border-default px-4 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle disabled:opacity-50"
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
                  <Loader2 size={13} className="animate-spin" />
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
        maxWidth="3xl"
        className="md:max-w-3xl lg:max-w-4xl"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title="Job & Target Preferences"
        description="Specify multiple target roles and locations (including Remote) to match with ideal job openings."
      >
        <form onSubmit={handleSaveProfile} className="flex flex-col">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 max-h-[75vh] pb-6">
            {/* Horizontal 2-Column Split on md+ screens */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-start">
              {/* 1. Target Roles (Multiple) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
                      Target Roles (Multiple)
                    </label>
                    <p className="text-2xs text-text-muted">
                      Roles you are seeking or qualified for.
                    </p>
                  </div>
                  {targetRolesList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTargetRolesList([])}
                      className="text-2xs text-text-muted hover:text-status-error transition cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {/* Tag box */}
                <div className="flex flex-wrap gap-2 min-h-[46px] p-2.5 rounded-control border border-border-default bg-surface-subtle/30">
                  {targetRolesList.map((role) => (
                    <span
                      key={role}
                      className="inline-flex items-center gap-1.5 rounded-pill border border-brand/20 bg-brand-soft/40 px-3 py-1 text-xs font-medium text-brand shadow-subtle"
                    >
                      <span>{role}</span>
                      <button
                        type="button"
                        onClick={() => removeTargetRole(role)}
                        className="text-brand/60 hover:text-status-error transition cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                  {targetRolesList.length === 0 && (
                    <p className="text-xs text-text-muted italic py-1 px-1">
                      No target roles added yet. Type below or pick from suggestions.
                    </p>
                  )}
                </div>

                {/* Role input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Type role & press Enter"
                    value={newRoleInput}
                    onChange={(e) => setNewRoleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addTargetRole(newRoleInput);
                      }
                    }}
                    className="flex-1 rounded-control border border-border-default bg-surface-base px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
                  />
                  <button
                    type="button"
                    disabled={!newRoleInput.trim()}
                    onClick={() => addTargetRole(newRoleInput)}
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-control border border-border-default bg-surface-card px-4 text-xs font-semibold text-text-primary shadow-subtle transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border-default disabled:hover:text-text-primary"
                  >
                    <Plus size={13} className="mr-1" />
                    Add
                  </button>
                </div>

                {/* Suggestions */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                    Suggested Roles (Click to add)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTED_TARGET_ROLES.filter(
                      (r) => !targetRolesList.some((x) => x.toLowerCase() === r.toLowerCase())
                    ).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => addTargetRole(r)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-pill border border-dashed border-border-default bg-surface-base px-2.5 py-1 text-2xs text-text-secondary transition hover:border-brand hover:bg-brand-soft/20 hover:text-brand"
                      >
                        <Plus size={10} />
                        <span>{r}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 2. Target Locations (Multiple + Remote) */}
              <div className="space-y-3 border-t border-border-subtle pt-5 md:border-t-0 md:pt-0 md:border-l md:border-border-subtle md:pl-8">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
                      Target Locations (Multiple)
                    </label>
                    <p className="text-2xs text-text-muted">
                      Cities or Remote options.
                    </p>
                  </div>
                  {targetLocationsList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTargetLocationsList([])}
                      className="text-2xs text-text-muted hover:text-status-error transition cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {/* Tag box */}
                <div className="flex flex-wrap gap-2 min-h-[46px] p-2.5 rounded-control border border-border-default bg-surface-subtle/30">
                  {targetLocationsList.map((loc) => {
                    const isRemote = loc.toLowerCase().includes("remote");
                    return (
                      <span
                        key={loc}
                        className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-xs font-medium shadow-subtle ${isRemote
                          ? "border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-300"
                          : "border-border-default bg-surface-card text-text-primary"
                          }`}
                      >
                        {isRemote && <Laptop size={11} />}
                        <span>{loc}</span>
                        <button
                          type="button"
                          onClick={() => removeTargetLocation(loc)}
                          className="text-text-muted hover:text-status-error transition cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    );
                  })}
                  {targetLocationsList.length === 0 && (
                    <p className="text-xs text-text-muted italic py-1 px-1">
                      No target locations added. Select Remote or pick target cities.
                    </p>
                  )}
                </div>

                {/* City Input & Add Button */}
                <div>
                  <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
                    Search & Add Target City
                  </label>
                  <div className="flex gap-2 items-center">
                    <div className="flex-1">
                      <LocationInput
                        value={newLocationInput}
                        onChange={(val) => {
                          setNewLocationInput(val);
                        }}
                        placeholder="Search city (e.g. Kozhikode, Kochi, Bengaluru...)"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!newLocationInput.trim()}
                      onClick={() => addTargetLocation(newLocationInput)}
                      className="inline-flex h-9 shrink-0 items-center justify-center rounded-control border border-border-default bg-surface-card px-4 text-xs font-semibold text-text-primary shadow-subtle transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border-default disabled:hover:text-text-primary"
                    >
                      <Plus size={13} className="mr-1" />
                      Add City
                    </button>
                  </div>
                </div>

                {/* Quick suggestions: Remote and popular tech cities */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                    Quick Target Options (Click to add)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TARGET_LOCATIONS.filter(
                      (loc) => !targetLocationsList.some((x) => x.toLowerCase() === loc.toLowerCase())
                    ).map((loc) => {
                      const isRemote = loc.toLowerCase().includes("remote");
                      return (
                        <button
                          key={loc}
                          type="button"
                          onClick={() => addTargetLocation(loc)}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-pill border border-dashed px-2.5 py-1 text-2xs transition ${isRemote
                            ? "border-emerald-500/40 bg-emerald-50/50 text-emerald-700 hover:border-emerald-600 hover:bg-emerald-100/60 dark:border-emerald-500/30 dark:bg-emerald-950/20 dark:text-emerald-300"
                            : "border-border-default bg-surface-base text-text-secondary hover:border-brand hover:bg-brand-soft/20 hover:text-brand"
                            }`}
                        >
                          <Plus size={10} />
                          {isRemote && <Laptop size={10} className="mr-0.5" />}
                          <span>{loc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Work Mode Availability */}
            <div className="space-y-3 border-t border-border-subtle pt-5">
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
                        ? "bg-brand text-text-inverse shadow-subtle ring-1 ring-brand"
                        : "border border-border-default bg-surface-base text-text-secondary hover:border-border-hover hover:text-text-primary"
                        }`}
                    >
                      {isSelected ? <Check size={13} /> : <Plus size={13} />}
                      <span>{mode}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-border-default bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control border border-border-default px-4 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle disabled:opacity-50"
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
                  <Loader2 size={13} className="animate-spin" />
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
                placeholder="Describe your design craft, leadership, key milestones, and what roles you are targeting..."
                value={form.summary}
                onChange={(e) =>
                  setForm({ ...form, summary: e.target.value })
                }
                className={`${inputClass} resize-none leading-relaxed`}
              />
              <p className="mt-1.5 text-2xs text-text-muted">
                Tip: 2–4 sentences focusing on your craft strengths, industries you know well, and the impact you deliver.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-border-default bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control border border-border-default px-4 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle disabled:opacity-50"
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
                  <Loader2 size={13} className="animate-spin" />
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
                  placeholder="e.g. Uxion Studio"
                  value={expForm.company}
                  onChange={(e) => setExpForm({ ...expForm, company: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Company Website <span className="font-normal normal-case">(Optional)</span>
              </label>
              <input
                type="url"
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

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-text-primary">
              <input
                type="checkbox"
                checked={expForm.isCurrent}
                onChange={(e) =>
                  setExpForm({
                    ...expForm,
                    isCurrent: e.target.checked,
                    endDate: e.target.checked ? "" : expForm.endDate,
                  })
                }
                className="h-4 w-4 rounded border-border-default text-brand focus:ring-brand"
              />
              <span>I currently work here</span>
            </label>

            <div>
              <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Description & Key Impact
              </label>
              <textarea
                rows={4}
                placeholder="Briefly describe your responsibilities, projects shipped, or measurable impact..."
                value={expForm.description}
                onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
                className={`${inputClass} resize-none leading-relaxed`}
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2.5 border-t border-border-default bg-surface-card px-5 py-3 sm:px-6">
            <div>
              {expForm.id && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleDeleteExperience(expForm.id!)}
                  className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-control px-3 text-xs font-semibold text-status-error transition hover:bg-status-error/10 disabled:opacity-50"
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setActiveModal(null)}
                className="h-8.5 cursor-pointer rounded-control border border-border-default px-4 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle disabled:opacity-50"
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
                    <Loader2 size={13} className="animate-spin" />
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
              <div className="flex flex-wrap gap-2 min-h-[50px] p-2.5 rounded-control border border-border-default bg-surface-subtle/30">
                {skillsList.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 rounded-pill border border-border-default bg-surface-card px-3 py-1 text-xs font-medium text-text-primary shadow-subtle"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      className="text-text-muted hover:text-status-error transition cursor-pointer"
                    >
                      <X size={12} />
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
                  placeholder="Type skill & press Enter (e.g. Figma, Next.js, Design Systems)"
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addSkill(newSkillInput);
                    }
                  }}
                  className="flex-1 rounded-control border border-border-default bg-surface-base px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!newSkillInput.trim()}
                  onClick={() => addSkill(newSkillInput)}
                  className="inline-flex h-9 shrink-0 items-center justify-center rounded-control border border-border-default bg-surface-card px-4 text-xs font-semibold text-text-primary shadow-subtle transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border-default disabled:hover:text-text-primary"
                >
                  <Plus size={13} className="mr-1" />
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
                      className="inline-flex cursor-pointer items-center gap-1 rounded-pill border border-dashed border-border-default bg-surface-base px-2.5 py-1 text-2xs text-text-secondary transition hover:border-brand hover:bg-brand-soft/20 hover:text-brand"
                    >
                      <Plus size={10} />
                      <span>{s}</span>
                    </button>
                  ))}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-border-default bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control border border-border-default px-4 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle disabled:opacity-50"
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
                  <Loader2 size={13} className="animate-spin" />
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
              <div className="rounded-card border border-border-default bg-surface-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
                      <FileText size={20} />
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
                        <Loader2 size={11} className="animate-spin" />
                        <span>Removing...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 size={12} />
                        <span>Remove</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-border-subtle">
                  <a
                    href={form.resumeUrl}
                    download={form.resumeName || "Resume.pdf"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-7.5 items-center gap-1.5 rounded-control border border-border-default bg-surface-subtle px-3 text-2xs font-medium text-text-primary hover:bg-surface-subtle/80"
                  >
                    <Download size={11} />
                    <span>Download / View</span>
                  </a>
                  <button
                    type="button"
                    disabled={isUploadingResume || isDeletingResume}
                    onClick={() => resumeFileInputRef.current?.click()}
                    className="inline-flex h-7.5 items-center gap-1.5 rounded-control border border-border-default bg-surface-subtle px-3 text-2xs font-medium text-text-primary hover:bg-surface-subtle/80 cursor-pointer disabled:opacity-50"
                  >
                    {isUploadingResume ? (
                      <>
                        <Loader2 size={11} className="animate-spin" />
                        <span>Replacing...</span>
                      </>
                    ) : (
                      <>
                        <Upload size={11} />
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
                className={`relative cursor-pointer rounded-card border-2 border-dashed p-6 text-center transition ${
                  isDraggingResume
                    ? "border-brand bg-brand-soft/20 scale-[1.01]"
                    : "border-border-strong hover:border-brand bg-surface-subtle/40 hover:bg-surface-subtle/70"
                } ${isUploadingResume ? "pointer-events-none opacity-60" : ""}`}
              >
                {isUploadingResume ? (
                  <div className="flex flex-col items-center justify-center py-4">
                    <Loader2 size={26} className="animate-spin text-brand" />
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
                      <Upload size={18} />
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
            <div className="rounded-card border border-border-default bg-surface-subtle/30 p-3 text-2xs text-text-secondary leading-relaxed">
              <span className="font-semibold text-text-primary">Strict 1 MB size limit:</span> Resumes are restricted to 1 MB for optimal recruiter load speeds, minimal data overhead, and universal ATS compatibility.
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-border-default bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isUploadingResume || isDeletingResume}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control border border-border-default px-5 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle disabled:opacity-50"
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
                <Globe size={12} />
                <span>Portfolio Website</span>
              </label>
              <input
                type="url"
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
                <Linkedin size={12} />
                <span>LinkedIn Profile</span>
              </label>
              <input
                type="url"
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
                <Github size={12} />
                <span>GitHub Profile</span>
              </label>
              <input
                type="url"
                placeholder="https://github.com/username"
                value={form.githubUrl}
                onChange={(e) =>
                  setForm({ ...form, githubUrl: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-border-default bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setActiveModal(null)}
              className="h-8.5 cursor-pointer rounded-control border border-border-default px-4 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle disabled:opacity-50"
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
                  <Loader2 size={13} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Links</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* =========================================================================
          MODAL 2: DELETE ACCOUNT CONFIRMATION MODAL
         ========================================================================= */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          if (!isDeleting) setIsDeleteModalOpen(false);
        }}
        maxWidth="sm"
        showCloseButton={false}
        bodyClassName="p-6"
        labelledBy="delete-modal-title"
        describedBy="delete-modal-desc"
      >
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-error-bg text-status-error ring-8 ring-status-error-bg/60">
            <Trash2 className="h-5 w-5" />
          </div>

          <h3
            id="delete-modal-title"
            className="mt-4 text-base font-bold text-text-primary"
          >
            Delete your account?
          </h3>

          <p
            id="delete-modal-desc"
            className="mt-2 text-xs leading-relaxed text-text-secondary"
          >
            Are you sure you want to permanently delete your account? All candidate profile information, resume records, and saved applications will be permanently removed.
          </p>

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => setIsDeleteModalOpen(false)}
              className="flex-1 inline-flex h-9.5 cursor-pointer items-center justify-center rounded-control border border-border-default bg-surface-card px-4 text-xs font-semibold text-text-secondary shadow-subtle transition hover:bg-surface-subtle disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isDeleting}
              onClick={handleDeleteAccount}
              className="flex-1 inline-flex h-9.5 cursor-pointer items-center justify-center gap-2 rounded-control bg-status-error px-4 text-xs font-semibold text-white shadow-subtle transition hover:bg-red-700 disabled:opacity-50 active:scale-[0.99]"
            >
              {isDeleting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <span>Delete Account</span>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
