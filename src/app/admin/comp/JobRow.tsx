"use client";

import Image from "next/image";
import Link from "next/link";
import { Job } from "../../types/job";
import RowActionMenu, { type RowActionItem } from "./RowActionMenu";
import {
  formatJobDate,
  isJobArchived,
  isJobPending,
} from "./jobTableHelpers";
import {
  RiCalendar2Fill,
  RiCheckboxCircleFill,
  RiDeleteBin6Fill,
  RiExternalLinkLine,
  RiEyeFill,
  RiImageAddFill,
  RiMapPin2Fill,
  RiPencilFill,
  RiUser3Fill,
} from "react-icons/ri";

type Props = {
  job: Job;
  onDelete: (job: Job) => void;
  onApprove?: (job: Job) => void;
  approving?: boolean;
  onViewPoster?: (job: Job) => void;
  isLatest?: boolean;
  unlockCount?: number;
};

export default function JobRow({
  job,
  onDelete,
  onApprove,
  approving = false,
  onViewPoster,
  isLatest,
  unlockCount = 0,
}: Props) {
  const pending = isJobPending(job);
  const archived = isJobArchived(job);

  const menuItems: RowActionItem[] = [
    {
      label: "View details",
      href: `/admin/jobs/${job.id}`,
      icon: <RiExternalLinkLine size={13} />,
    },
    ...(pending && onApprove
      ? [
          {
            label: "Edit job",
            href: `/admin/jobs/${job.id}/edit`,
            icon: <RiPencilFill size={13} />,
          },
        ]
      : []),
    onViewPoster
      ? {
          label: "Job Poster",
          onClick: () => onViewPoster(job),
          icon: <RiImageAddFill size={13} className="text-brand" />,
        }
      : {
          label: "Job Poster",
          href: `/job-posters?jobId=${encodeURIComponent(job.id)}`,
          external: true,
          icon: <RiImageAddFill size={13} className="text-brand" />,
        },
    {
      label: "Delete",
      onClick: () => onDelete(job),
      icon: <RiDeleteBin6Fill size={13} />,
      tone: "danger",
      dividerBefore: true,
    },
  ];

  return (
    <tr className="admin-table-row group">
      {/* Role & Company */}
      <td className="py-4 pl-6 pr-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Link
              href={`/admin/jobs/${job.id}`}
              className="max-w-[300px] lg:max-w-md truncate text-sm font-semibold text-text-primary transition-colors duration-150 group-hover:text-brand"
            >
              {job.title}
            </Link>
            {isLatest && !pending && !archived && (
              <span className="shrink-0 text-3xs font-semibold uppercase tracking-wider text-brand">
                Latest
              </span>
            )}
            {pending && (
              <span className="shrink-0 text-3xs font-semibold uppercase tracking-wider text-status-warning">
                Pending
              </span>
            )}
            {!pending && archived && (
              <span className="shrink-0 text-3xs font-semibold uppercase tracking-wider text-text-muted">
                Archived
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-text-muted">
            {job.company}
          </p>
        </div>
      </td>

      {/* Location */}
      <td className="whitespace-nowrap px-4 py-4 text-xs text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <RiMapPin2Fill size={13} className="shrink-0 text-text-secondary" />
          <span className="max-w-[160px] truncate">{job.location || "—"}</span>
        </span>
      </td>

      {/* Uploaded By */}
      <td className="whitespace-nowrap px-4 py-4 text-xs text-text-secondary">
        {job.userId ? (
          <Link
            href={`/admin/candidates/${encodeURIComponent(job.userId)}`}
            title={
              job.uploadedByEmail
                ? `${job.uploadedBy || "User"} (${job.uploadedByEmail}) — View profile`
                : `View user profile (${job.userId})`
            }
            className="inline-flex items-center gap-2 text-xs font-medium text-text-primary transition hover:text-brand"
          >
            {job.uploadedByAvatar ? (
              <Image
                src={job.uploadedByAvatar}
                alt=""
                width={20}
                height={20}
                unoptimized
                referrerPolicy="no-referrer"
                className="h-5 w-5 shrink-0 rounded-full object-cover"
              />
            ) : (
              <RiUser3Fill size={13} className="shrink-0 text-text-secondary" />
            )}
            <span className="max-w-[160px] truncate">
              {job.uploadedBy || `User (${job.userId.slice(0, 8)})`}
            </span>
          </Link>
        ) : (
          <span
            className="inline-flex items-center gap-1.5 text-xs text-text-muted"
            title="Posted by Admin"
          >
            <RiUser3Fill size={13} className="shrink-0 text-text-secondary" />
            <span>Admin</span>
          </span>
        )}
      </td>

      {/* Date Posted */}
      <td className="whitespace-nowrap px-4 py-4 text-xs text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <RiCalendar2Fill size={13} className="shrink-0 text-text-secondary" />
          {formatJobDate(job.postedDate)}
        </span>
      </td>

      {/* Views */}
      <td className="whitespace-nowrap px-4 py-4 text-center">
        <span
          title="Page views"
          className="inline-flex items-center justify-center gap-1 text-xs font-medium tabular-nums text-text-secondary"
        >
          <RiEyeFill size={12} className="text-text-secondary" />
          {(job.views || 0).toLocaleString()}
        </span>
      </td>

      {/* Unlocks */}
      <td className="whitespace-nowrap px-4 py-4 text-center">
        <span
          title="Contact unlocks"
          className={`text-xs tabular-nums ${
            unlockCount > 0
              ? "font-semibold text-text-primary"
              : "text-text-muted"
          }`}
        >
          {unlockCount.toLocaleString()}
        </span>
      </td>

      {/* Actions */}
      <td className="whitespace-nowrap py-4 pl-4 pr-6 text-right">
        <RowActionMenu
          menuLabel={`Actions for ${job.title}`}
          primary={
            pending && onApprove
              ? {
                  label: approving ? "Approving..." : "Approve",
                  onClick: () => onApprove(job),
                  icon: <RiCheckboxCircleFill size={12} />,
                  tone: "brand",
                  disabled: approving,
                }
              : {
                  label: "Edit",
                  href: `/admin/jobs/${job.id}/edit`,
                  icon: <RiPencilFill size={12} />,
                  ariaLabel: `Edit ${job.title}`,
                }
          }
          items={menuItems}
        />
      </td>
    </tr>
  );
}
