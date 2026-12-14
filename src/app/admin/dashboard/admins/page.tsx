import type { Metadata } from "next";
import { AdminsManager } from "@/components/AdminsManager";

export const metadata: Metadata = {
  title: "Admins",
};

export default function AdminsPage() {
  return <AdminsManager />;
}
