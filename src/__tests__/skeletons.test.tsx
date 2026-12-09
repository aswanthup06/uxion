import fs from "node:fs";
import path from "node:path";
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const mockUseAuth = vi.fn();

vi.mock("@/context/AuthContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/context/AuthContext")>();
  return {
    ...actual,
    useAuth: () => mockUseAuth(),
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    prefetch: _prefetch,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    prefetch?: boolean;
  }) => {
    void _prefetch;
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  },
}));

vi.mock("next/image", () => ({
  default: ({
    alt,
    src,
    priority,
    unoptimized,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    src: string;
    priority?: boolean;
    unoptimized?: boolean;
  }) => {
    void priority;
    void unoptimized;
    return React.createElement("img", { alt, src, ...props });
  },
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({
    theme: "light",
    resolvedTheme: "light",
    setTheme: vi.fn(),
  }),
}));

vi.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useReducedMotion: () => true,
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
    span: ({ children, ...props }: React.HTMLAttributes<HTMLSpanElement>) => (
      <span {...props}>{children}</span>
    ),
  },
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  }),
}));

import Navbar from "@/app/components/Navbar";
import BottomNavbar from "@/app/components/BottomNavbar";
import FullCandidateProfile from "@/app/profile/FullCandidateProfile";
import { buttonVariants } from "@/app/components/Button";

function collectFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("Skeleton & Auth-Flash Regression Guards", () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it("defines pre-hydration auth visibility rules in globals.css and layout.tsx", () => {
    const rootDir = process.cwd();
    const globalsCss = fs.readFileSync(
      path.join(rootDir, "src/app/globals.css"),
      "utf8"
    );
    const layoutTsx = fs.readFileSync(
      path.join(rootDir, "src/app/layout.tsx"),
      "utf8"
    );

    expect(globalsCss).toContain('html[data-zw-auth="in"] .zw-auth-guest');
    expect(globalsCss).toContain('html:not([data-zw-auth="in"]) .zw-auth-authed');
    expect(layoutTsx).toContain("dataset.zwAuth");
    expect(layoutTsx).toContain("auth-token");
  });

  it("prevents transparent border tokens (bg-border-* / border-border-*) in skeleton files", () => {
    const appDir = path.join(process.cwd(), "src/app");
    const skeletonFiles = collectFiles(appDir).filter((filePath) => {
      const name = path.basename(filePath);
      return /Skeleton/i.test(name) || name === "loading.tsx";
    });

    expect(skeletonFiles.length).toBeGreaterThan(0);

    const violations: string[] = [];
    for (const filePath of skeletonFiles) {
      const content = fs.readFileSync(filePath, "utf8");
      if (/\b(?:bg-border-|border-border-)/.test(content)) {
        violations.push(path.relative(process.cwd(), filePath));
      }
    }

    expect(
      violations,
      `Skeleton files must use visible surface-muted tokens instead of transparent border tokens: ${violations.join(", ")}`
    ).toEqual([]);
  });

  it("renders guest Sign in alongside zw-auth-authed placeholder in Navbar during authLoading", () => {
    mockUseAuth.mockReturnValue({
      user: null,
      profile: null,
      navHint: null,
      isLoading: true,
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
    });

    const { container } = render(<Navbar />);

    const guestSignIn = container.querySelector("a.zw-auth-guest");
    const authedSkeleton = container.querySelector("div.zw-auth-authed.rounded-full");

    expect(guestSignIn).toBeInTheDocument();
    expect(guestSignIn).toHaveTextContent(/Sign in/i);
    expect(authedSkeleton).toBeInTheDocument();
  });

  it("renders guest Sign In link alongside zw-auth-authed tab in BottomNavbar during authLoading", () => {
    mockUseAuth.mockReturnValue({
      user: null,
      profile: null,
      navHint: null,
      isLoading: true,
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
    });

    const { container } = render(<BottomNavbar />);

    const guestTab = container.querySelector('a.zw-auth-guest[href="/login"]');
    const authedTab = container.querySelector('a.zw-auth-authed[href="/profile"]');

    expect(guestTab).toBeInTheDocument();
    expect(guestTab).toHaveTextContent(/Sign In/i);
    expect(authedTab).toBeInTheDocument();
  });

  it("renders Sign In fallback instead of infinite skeleton in FullCandidateProfile when logged out", () => {
    mockUseAuth.mockReturnValue({
      user: null,
      profile: null,
      navHint: null,
      isLoading: false,
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
    });

    render(<FullCandidateProfile />);

    expect(screen.getByText(/Sign in to view your profile/i)).toBeInTheDocument();
    const signInLink = screen.getByRole("link", { name: /Sign In/i });
    expect(signInLink).toHaveAttribute("href", "/login?redirect=/profile");
  });

  it("ensures Button variants have no borders or hover borders", () => {
    const variants = ["primary", "secondary", "outline", "ghost", "soft", "danger"] as const;
    for (const variant of variants) {
      const cls = buttonVariants({ variant });
      expect(cls).not.toMatch(/\bborder(?:-[^\s]+)?\b/);
      expect(cls).not.toMatch(/\bhover:border-[^\s]+\b/);
    }
  });
});
