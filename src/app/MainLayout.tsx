"use client";

import type { ReactNode, CSSProperties } from "react";
import { usePathname } from "next/navigation";
import Navbar from "./components/Navbar";
import BottomNavbar from "./components/BottomNavbar";
import TopNavProgress from "./components/TopNavProgress";
import { ZenowayFeatureModalHost } from "./components/ZenowayFeatureModalHost";
import { AuthProvider } from "@/context/AuthContext";

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({
  children,
}: Readonly<MainLayoutProps>) {
  const pathname = usePathname();

  const isAuthPage =
    pathname === "/login" ||
    pathname === "/admin/login";

  const isStudioWorkspace =
    pathname === "/resume-builder" ||
    pathname === "/job-posters";

  const isAdminRoute = pathname.startsWith("/admin");

  const hideBottomNav = isAuthPage || isStudioWorkspace || isAdminRoute;

  return (
    <AuthProvider>
      <TopNavProgress />
      {isAuthPage ? (
        <div className="h-dvh overflow-hidden bg-surface-subtle">
          {children}
        </div>
      ) : isStudioWorkspace ? (
        <div
          className="flex h-dvh min-h-0 flex-col overflow-hidden bg-surface-base"
          style={{ "--nav-h": "var(--spacing-nav-height)" } as CSSProperties}
        >
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-control focus:bg-brand focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-text-inverse focus:shadow-modal"
          >
            Skip to main content
          </a>
          <Navbar />
          <main id="main-content" className="min-h-0 min-w-0 flex-1 overflow-hidden">
            {children}
          </main>
        </div>
      ) : (
        <div
          className="flex min-h-screen flex-col bg-surface-base"
          style={{
            "--nav-h": "var(--spacing-nav-height)",
            "--bottom-nav-h": "var(--spacing-bottom-nav-height)",
          } as CSSProperties}
        >
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-control focus:bg-brand focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-text-inverse focus:shadow-modal"
          >
            Skip to main content
          </a>
          <Navbar />
          <main id="main-content" className="flex min-w-0 flex-1 flex-col pb-[calc(var(--spacing-bottom-nav-height)+env(safe-area-inset-bottom,0px))] md:pb-0">
            {children}
          </main>
          {!hideBottomNav && <BottomNavbar />}
          {!isAdminRoute && <ZenowayFeatureModalHost />}
        </div>
      )}
    </AuthProvider>
  );
}
