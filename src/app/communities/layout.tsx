import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Job Communities | Zenoway",
  description:
    "Join curated job alert communities for UI/UX design, frontend engineering, and tech roles across India.",
  alternates: {
    canonical: "https://www.zenoway.online/communities",
  },
};

export default function JoinLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

