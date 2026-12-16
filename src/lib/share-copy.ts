/**
 * Formats shareable entities into WhatsApp-friendly styled text (*bold* and links, no emojis).
 */

const SITE_ORIGIN = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.zenoway.online"
).replace(/\/+$/, "");

function summarizeDescription(raw?: string | null, maxLen = 170): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen).trimEnd()}...`;
}

export function formatJobForWhatsApp(job: {
  id: string;
  title: string;
  company: string;
  location?: string | null;
  workMode?: string | null;
  work_mode?: string | null;
  experience?: string | null;
  salary?: string | null;
  description?: string | null;
}): string {
  const origin = SITE_ORIGIN;
  const url = `${origin}/jobs/${job.id}`;

  const lines = [`*HIRING ALERT: ${job.title}*`, "", `Company: *${job.company}*`];

  const locParts = [job.location, job.workMode ?? job.work_mode].filter(Boolean);
  if (locParts.length > 0) lines.push(`Location: ${locParts.join(" · ")}`);

  if (job.experience) lines.push(`Experience: ${job.experience}`);
  if (job.salary && job.salary !== "Not Disclosed") {
    lines.push(`Salary: ${job.salary}`);
  }

  const summary = summarizeDescription(job.description);
  if (summary) {
    lines.push("", "*About the role:*", summary);
  }

  lines.push(
    "",
    "*Apply now:*",
    url,
    "",
    "*Not the right fit? Create your profile so recruiters can reach you directly:*",
    `${origin}/profile`
  );
  return lines.join("\n");
}

export function formatCandidateForWhatsApp(candidate: {
  fullName: string;
  headline?: string | null;
  location?: string | null;
  url: string;
}): string {
  const lines = [
    candidate.headline
      ? `*${candidate.fullName}* — ${candidate.headline}`
      : `*${candidate.fullName}*`,
  ];
  if (candidate.location) lines.push(`Location: ${candidate.location}`);
  lines.push("", "*View Profile on Zenoway:*", candidate.url);
  return lines.join("\n");
}

export function formatCommunityForWhatsApp(community: {
  name: string;
  description?: string | null;
  url: string;
}): string {
  const lines = [`*${community.name}*`];
  if (community.description) lines.push(community.description.trim());
  lines.push("", "*Join on Zenoway:*", community.url);
  return lines.join("\n");
}
