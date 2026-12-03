import type { ReactNode } from "react";
import AdminSwrProvider from "./AdminSwrProvider";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminSwrProvider>{children}</AdminSwrProvider>;
}
