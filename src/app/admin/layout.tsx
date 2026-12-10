import type { Metadata } from "next";
import type { ReactNode } from "react";
import AdminSwrProvider from "./AdminSwrProvider";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminSwrProvider>{children}</AdminSwrProvider>;
}
