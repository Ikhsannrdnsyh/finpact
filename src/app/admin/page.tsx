import type { Metadata } from "next";
import { AdminView } from "@/features/admin/components/AdminView";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminView />;
}