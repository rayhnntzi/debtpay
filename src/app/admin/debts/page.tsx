import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { DebtsManager } from "@/components/admin/DebtsManager";
import { requireAdmin } from "@/lib/auth";
import { getPublicSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminDebtsPage() {
  const auth = await requireAdmin();
  if (!auth.ok) redirect("/admin/login");
  const settingsRes = await getPublicSettings();
  return (
    <AdminShell adminEmail={auth.user.email}>
      <DebtsManager currencyCode={settingsRes.settings.currency_code} />
    </AdminShell>
  );
}
