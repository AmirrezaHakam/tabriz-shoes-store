import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "مدیریت فروشگاه | کیف و کفش تبریز" },
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const initialAuthenticated = await isAdminAuthenticated();

  return <AdminDashboardClient initialAuthenticated={initialAuthenticated} />;
}
