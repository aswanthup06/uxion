"use client";

import { useRef, useState } from "react";
import {
  RiDeleteBin6Fill,
  RiDownloadLine,
  RiFileTextFill,
  RiLoader4Line,
  RiUpload2Line,
} from "react-icons/ri";
import toast from "react-hot-toast";
import { formatBytes } from "@/lib/image-compression";
import Modal from "@/app/components/Modal";

interface ResumeModalProps {
  isOpen: boolean;
  resumeUrl: string;
  resumeName: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function ResumeModalContent({
  resumeUrl: initialResumeUrl,
  resumeName: initialResumeName,
  isUploading,
  isDeleting,
  onUploadingChange,
  onDeletingChange,
  onClose,
  onSaved,
}: Omit<ResumeModalProps, "isOpen"> & {
  isUploading: boolean;
  isDeleting: boolean;
  onUploadingChange: (val: boolean) => void;
  onDeletingChange: (val: boolean) => void;
}) {
  const [resumeUrl, setResumeUrl] = useState(initialResumeUrl);
  const [resumeName, setResumeName] = useState(initialResumeName);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (file: File) => {
    if (!file) return;

    const MAX_RESUME_SIZE = 1 * 1024 * 1024;
    if (file.size > MAX_RESUME_SIZE) {
      toast.error(
        `File size exceeds the 1 MB limit (${formatBytes(file.size)}). Please choose a PDF under 1 MB.`
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      toast.error("Only PDF documents (.pdf) are supported.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    onUploadingChange(true);
    const toastId = toast.loading(
      `Uploading ${file.name} (${formatBytes(file.size)})...`
    );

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

      setResumeUrl(data.resumeUrl);
      setResumeName(data.resumeName);
      toast.success("Resume PDF uploaded successfully!", { id: toastId });
      await onSaved();
    } catch (err: unknown) {
      console.error("Resume upload error:", err);
      const msg = err instanceof Error ? err.message : "Error uploading resume";
      toast.error(msg, { id: toastId, duration: 6000 });
    } finally {
      onUploadingChange(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemove = async () => {
    onDeletingChange(true);
    const toastId = toast.loading("Removing resume...");

    try {
      const res = await fetch("/api/profile/resume", { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to remove resume.");
      }

      setResumeUrl("");
      setResumeName("");
      toast.success("Resume removed successfully", { id: toastId });
      await onSaved();
    } catch (err: unknown) {
      console.error("Resume deletion error:", err);
      const msg = err instanceof Error ? err.message : "Error removing resume";
      toast.error(msg, { id: toastId });
    } finally {
      onDeletingChange(false);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 max-h-[70vh]">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleUpload(file);
          }}
        />

        {resumeUrl ? (
          <div className="rounded-card bg-surface-card p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
                  <RiFileTextFill size={18} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text-primary truncate">
                    {resumeName || "Candidate_Resume.pdf"}
                  </p>
                  <p className="text-2xs text-text-muted mt-0.5">
                    Active ATS Resume · Cloud stored · Max 1 MB
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeleting || isUploading}
                onClick={handleRemove}
                className="inline-flex shrink-0 items-center gap-1 text-2xs font-semibold text-danger hover:underline disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? (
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
                disabled={isUploading || isDeleting}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-7.5 items-center gap-1.5 rounded-control bg-surface-subtle px-3 text-2xs font-medium text-text-primary hover:bg-brand-soft hover:text-brand transition-colors cursor-pointer disabled:opacity-50"
              >
                {isUploading ? (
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
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleUpload(file);
            }}
            onClick={() => {
              if (!isUploading && !isDeleting) {
                fileInputRef.current?.click();
              }
            }}
            className={`relative cursor-pointer rounded-card border-2 border-dashed p-6 text-center transition ${
              isDragging
                ? "border-brand bg-brand-soft/20 scale-[1.01]"
                : "border-transparent hover:border-brand bg-surface-subtle/40 hover:bg-surface-subtle/70"
            } ${isUploading ? "pointer-events-none opacity-60" : ""}`}
          >
            {isUploading ? (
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

        <div className="rounded-card bg-surface-subtle/30 p-3 text-2xs text-text-secondary leading-relaxed">
          <span className="font-semibold text-text-primary">
            Strict 1 MB size limit:
          </span>{" "}
          Resumes are restricted to 1 MB for optimal recruiter load speeds, minimal data overhead, and universal ATS compatibility.
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
        <button
          type="button"
          disabled={isUploading || isDeleting}
          onClick={onClose}
          className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-5 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
        >
          {resumeUrl ? "Done" : "Cancel"}
        </button>
      </div>
    </div>
  );
}

export default function ResumeModal(props: ResumeModalProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={() => {
        if (!isUploading && !isDeleting) props.onClose();
      }}
      maxWidth="md"
      variant="auto"
      headerClassName="px-5 py-4 border-b border-border-subtle"
      bodyClassName="p-0 overflow-hidden"
      title="Resume (PDF)"
      description="Upload your ATS-ready resume PDF document (max 1 MB)."
    >
      <ResumeModalContent
        resumeUrl={props.resumeUrl}
        resumeName={props.resumeName}
        isUploading={isUploading}
        isDeleting={isDeleting}
        onUploadingChange={setIsUploading}
        onDeletingChange={setIsDeleting}
        onClose={props.onClose}
        onSaved={props.onSaved}
      />
    </Modal>
  );
}
