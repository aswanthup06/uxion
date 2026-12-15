"use client";

import type { User } from "@supabase/supabase-js";
import type {
  CandidateEducation,
  CandidateProfile,
  CandidateProject,
  WorkExperience,
} from "@/context/AuthContext";
import AvatarCropModal from "../AvatarCropModal";
import { ProjectPreviewModal } from "../ProjectSections";
import type { ProfileModalType } from "./profile-modal-helpers";
import BasicsModal from "./BasicsModal";
import BioModal from "./BioModal";
import EducationModal from "./EducationModal";
import ExperienceModal from "./ExperienceModal";
import LinksModal from "./LinksModal";
import PreferencesModal from "./PreferencesModal";
import ProjectModal from "./ProjectModal";
import QuickProfileSetupModal from "./QuickProfileSetupModal";
import ResumeModal from "./ResumeModal";
import SkillsModal from "./SkillsModal";
import UsernameModal from "./UsernameModal";

interface ProfileModalsHostProps {
  activeModal: ProfileModalType;
  profile: CandidateProfile | null;
  user: User;
  experiences: WorkExperience[];
  educations: CandidateEducation[];
  projects: CandidateProject[];
  featuredProjectId: string | null;
  savedExperienceYears: number | null;
  resumeUrl: string;
  resumeName: string;
  editingExperience: WorkExperience | null;
  editingEducation: CandidateEducation | null;
  editingProject: CandidateProject | null;
  selectedProject: CandidateProject | null;
  pendingAvatarFile: File | null;
  isUploadingAvatar: boolean;
  isSaving: boolean;
  onCloseModal: () => void;
  onCloseSelectedProject: () => void;
  onCloseAvatarCrop: () => void;
  onConfirmAvatarUpload: (file: File) => Promise<void>;
  onSaved: () => Promise<void>;
  onDeleteExperience: (id: string) => Promise<void>;
  onDeleteEducation: (id: string) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onSetFeaturedProject: (id: string) => Promise<void>;
}

export default function ProfileModalsHost({
  activeModal,
  profile,
  user,
  experiences,
  educations,
  projects,
  featuredProjectId,
  savedExperienceYears,
  resumeUrl,
  resumeName,
  editingExperience,
  editingEducation,
  editingProject,
  selectedProject,
  pendingAvatarFile,
  isUploadingAvatar,
  isSaving,
  onCloseModal,
  onCloseSelectedProject,
  onCloseAvatarCrop,
  onConfirmAvatarUpload,
  onSaved,
  onDeleteExperience,
  onDeleteEducation,
  onDeleteProject,
  onSetFeaturedProject,
}: ProfileModalsHostProps) {
  return (
    <>
      <QuickProfileSetupModal
        isOpen={activeModal === "quick-setup"}
        profile={profile}
        user={user}
        onClose={onCloseModal}
        onSaved={onSaved}
      />

      <BasicsModal
        isOpen={activeModal === "basics"}
        profile={profile}
        user={user}
        experiences={experiences}
        savedExperienceYears={savedExperienceYears}
        onClose={onCloseModal}
        onSaved={onSaved}
      />

      <PreferencesModal
        isOpen={activeModal === "preferences"}
        profile={profile}
        user={user}
        onClose={onCloseModal}
        onSaved={onSaved}
      />

      <BioModal
        isOpen={activeModal === "bio"}
        profile={profile}
        onClose={onCloseModal}
        onSaved={onSaved}
      />

      <ExperienceModal
        isOpen={activeModal === "experience"}
        editingExperience={editingExperience}
        experiences={experiences}
        savedExperienceYears={savedExperienceYears}
        onClose={onCloseModal}
        onSaved={onSaved}
        onDelete={onDeleteExperience}
      />

      <EducationModal
        isOpen={activeModal === "education"}
        editingEducation={editingEducation}
        educations={educations}
        onClose={onCloseModal}
        onSaved={onSaved}
        onDelete={onDeleteEducation}
      />

      <SkillsModal
        isOpen={activeModal === "skills"}
        profile={profile}
        onClose={onCloseModal}
        onSaved={onSaved}
      />

      <ResumeModal
        isOpen={activeModal === "resume"}
        resumeUrl={resumeUrl}
        resumeName={resumeName}
        onClose={onCloseModal}
        onSaved={onSaved}
      />

      <LinksModal
        isOpen={activeModal === "links"}
        profile={profile}
        user={user}
        onClose={onCloseModal}
        onSaved={onSaved}
      />

      <AvatarCropModal
        isOpen={Boolean(pendingAvatarFile)}
        file={pendingAvatarFile}
        isUploading={isUploadingAvatar}
        onClose={onCloseAvatarCrop}
        onConfirm={onConfirmAvatarUpload}
      />

      <ProjectModal
        isOpen={activeModal === "project"}
        editingProject={editingProject}
        projects={projects}
        featuredProjectId={featuredProjectId}
        onClose={onCloseModal}
        onSaved={onSaved}
        onDelete={onDeleteProject}
      />

      <ProjectPreviewModal
        project={selectedProject}
        onClose={onCloseSelectedProject}
        isFeatured={Boolean(
          selectedProject &&
            featuredProjectId &&
            selectedProject.id === featuredProjectId
        )}
        onSetFeatured={onSetFeaturedProject}
        isSaving={isSaving}
      />

      <UsernameModal
        isOpen={activeModal === "username"}
        profile={profile}
        user={user}
        onClose={onCloseModal}
        onSaved={onSaved}
      />
    </>
  );
}
