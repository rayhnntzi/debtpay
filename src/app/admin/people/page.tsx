import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PeopleManager } from "@/components/admin/PeopleManager";
import { requireAdmin } from "@/lib/auth";
import { getPublicSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminPeoplePage() {
  const auth = await requireAdmin();
  if (!auth.ok) redirect("/admin/login");
  const settingsRes = await getPublicSettings();
  return (
    <AdminShell adminEmail={auth.user.email}>
      <PeopleManager currencyCode={settingsRes.settings.currency_code} />
    </AdminShell>
  );
}
