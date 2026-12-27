import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PeopleManager } from "@/components/admin/PeopleManager";
import { requireAdmin } from "@/lib/auth";
import { getPublicSettings } from "@/lib/data";
import { isSupabaseEnvConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPeoplePage() {
  const settingsRes = await getPublicSettings();
  if (isSupabaseEnvConfigured()) {
    const auth = await requireAdmin();
    if (!auth.ok) redirect("/admin/login");
    return (
      <AdminShell adminEmail={auth.user.email}>
        <PeopleManager currencyCode={settingsRes.settings.currency_code} />
      </AdminShell>
    );
  }
  return (
    <AdminShell>
      <PeopleManager currencyCode={settingsRes.settings.currency_code} />
    </AdminShell>
  );
}
