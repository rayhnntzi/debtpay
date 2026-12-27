import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PaymentsVerifier } from "@/components/admin/PaymentsVerifier";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseEnvConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const query = await searchParams;
  const initialStatus = ["PENDING", "APPROVED", "REJECTED", "ALL"].includes(
    (query.status || "").toUpperCase()
  )
    ? query.status!.toUpperCase()
    : "PENDING";

  if (isSupabaseEnvConfigured()) {
    const auth = await requireAdmin();
    if (!auth.ok) redirect("/admin/login");
    return (
      <AdminShell adminEmail={auth.user.email}>
        <PaymentsVerifier initialStatus={initialStatus} />
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <PaymentsVerifier initialStatus={initialStatus} />
    </AdminShell>
  );
}
