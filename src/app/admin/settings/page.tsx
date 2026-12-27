import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { QrisSettingsForm } from "@/components/admin/QrisSettingsForm";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseEnvConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  if (isSupabaseEnvConfigured()) {
    const auth = await requireAdmin();
    if (!auth.ok) redirect("/admin/login");
    return (
      <AdminShell adminEmail={auth.user.email}>
        <QrisSettingsForm />
      </AdminShell>
    );
  }
  return (
    <AdminShell>
      <QrisSettingsForm />
    </AdminShell>
  );
}
