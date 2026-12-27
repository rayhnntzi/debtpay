import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { DebtsManager } from "@/components/admin/DebtsManager";
import { requireAdmin } from "@/lib/auth";
import { getPublicSettings } from "@/lib/data";
import { isSupabaseEnvConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminDebtsPage() {
  const settingsRes = await getPublicSettings();
  if (isSupabaseEnvConfigured()) {
    const auth = await requireAdmin();
    if (!auth.ok) redirect("/admin/login");
    return (
      <AdminShell adminEmail={auth.user.email}>
        <DebtsManager currencyCode={settingsRes.settings.currency_code} />
      </AdminShell>
    );
  }
  return (
    <AdminShell>
      <DebtsManager currencyCode={settingsRes.settings.currency_code} />
    </AdminShell>
  );
}
