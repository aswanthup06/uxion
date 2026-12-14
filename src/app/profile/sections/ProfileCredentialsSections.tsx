"use client";

import {
  RiAddLine,
  RiArrowRightUpLine,
  RiDeleteBin6Fill,
  RiPencilFill,
} from "react-icons/ri";
import type {
  CandidateEducation,
  WorkExperience,
} from "@/context/AuthContext";
import {
  formatExperienceDescription,
  formatExperienceMonth,
} from "../profile-view-helpers";
import { ProfileSectionHeading } from "./SectionHeading";

interface ProfileCredentialsSectionsProps {
  experiences: WorkExperience[];
  educations: CandidateEducation[];
  isSaving: boolean;
  onAddOrEditExperience: (exp?: WorkExperience) => void;
  onDeleteExperience: (id: string) => void;
  onAddOrEditEducation: (edu?: CandidateEducation) => void;
  onDeleteEducation: (id: string) => void;
}

export default function ProfileCredentialsSections({
  experiences,
  educations,
  isSaving,
  onAddOrEditExperience,
  onDeleteExperience,
  onAddOrEditEducation,
  onDeleteEducation,
}: ProfileCredentialsSectionsProps) {
  return (
    <>
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <ProfileSectionHeading>Work Experience</ProfileSectionHeading>
          <button
            type="button"
            onClick={() => onAddOrEditExperience()}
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
                      {exp.company_url &&
                      /^https?:\/\//i.test(exp.company_url) ? (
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
                        {exp.is_current
                          ? "Present"
                          : formatExperienceMonth(exp.end_date)}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAddOrEditExperience(exp)}
                      className="p-1 text-text-muted hover:text-brand cursor-pointer transition-colors"
                      title="Edit experience"
                      aria-label={`Edit ${exp.role}`}
                    >
                      <RiPencilFill size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => onDeleteExperience(exp.id)}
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
              onClick={() => onAddOrEditExperience()}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
            >
              <RiAddLine size={13} />
              <span>Add Experience</span>
            </button>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <ProfileSectionHeading>Education</ProfileSectionHeading>
          <button
            type="button"
            onClick={() => onAddOrEditEducation()}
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
                      onClick={() => onAddOrEditEducation(edu)}
                      className="p-1 text-text-muted hover:text-brand cursor-pointer transition-colors"
                      title="Edit education"
                      aria-label={`Edit ${edu.degree}`}
                    >
                      <RiPencilFill size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => onDeleteEducation(edu.id)}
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
              onClick={() => onAddOrEditEducation()}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
            >
              <RiAddLine size={13} />
              <span>Add Education</span>
            </button>
          </div>
        )}
      </section>
    </>
  );
}
