"use client";

import {
  RiBehanceFill,
  RiCodepenFill,
  RiDribbbleFill,
  RiFigmaFill,
  RiGithubFill,
  RiGlobalFill,
  RiInstagramFill,
  RiLinkedinBoxFill,
  RiMediumFill,
  RiNotionFill,
  RiStackOverflowFill,
  RiTwitterXFill,
  RiYoutubeFill,
} from "react-icons/ri";

export function detectLinkPlatform(rawUrl: string): {
  defaultLabel: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
} {
  let host = "";
  try {
    const candidate = /^https?:\/\//i.test(rawUrl.trim())
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`;
    host = new URL(candidate).hostname.toLowerCase();
  } catch {
    host = rawUrl.toLowerCase();
  }

  if (host.includes("linkedin.com")) {
    return { defaultLabel: "LinkedIn", Icon: RiLinkedinBoxFill };
  }
  if (host.includes("github.com")) {
    return { defaultLabel: "GitHub", Icon: RiGithubFill };
  }
  if (host.includes("behance.net")) {
    return { defaultLabel: "Behance", Icon: RiBehanceFill };
  }
  if (host.includes("dribbble.com")) {
    return { defaultLabel: "Dribbble", Icon: RiDribbbleFill };
  }
  if (host.includes("figma.com")) {
    return { defaultLabel: "Figma", Icon: RiFigmaFill };
  }
  if (host === "x.com" || host.endsWith(".x.com") || host.includes("twitter.com")) {
    return { defaultLabel: "X (Twitter)", Icon: RiTwitterXFill };
  }
  if (host.includes("youtube.com") || host.includes("youtu.be")) {
    return { defaultLabel: "YouTube", Icon: RiYoutubeFill };
  }
  if (host.includes("medium.com")) {
    return { defaultLabel: "Medium", Icon: RiMediumFill };
  }
  if (host.includes("instagram.com")) {
    return { defaultLabel: "Instagram", Icon: RiInstagramFill };
  }
  if (host.includes("notion.site") || host.includes("notion.so")) {
    return { defaultLabel: "Notion", Icon: RiNotionFill };
  }
  if (host.includes("codepen.io")) {
    return { defaultLabel: "CodePen", Icon: RiCodepenFill };
  }
  if (host.includes("stackoverflow.com")) {
    return { defaultLabel: "Stack Overflow", Icon: RiStackOverflowFill };
  }

  return { defaultLabel: "Website", Icon: RiGlobalFill };
}

export function LinkPlatformIcon({
  url,
  size = 13,
  className = "",
}: {
  url: string;
  size?: number;
  className?: string;
}) {
  const { Icon } = detectLinkPlatform(url);
  return <Icon size={size} className={className} />;
}
