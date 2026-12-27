import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { DashboardView } from "@/components/admin/DashboardView";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const auth = await requireAdmin();
  if (!auth.ok) redirect("/admin/login");
  return (
    <AdminShell adminEmail={auth.user.email}>
      <DashboardView />
    </AdminShell>
  );
}
