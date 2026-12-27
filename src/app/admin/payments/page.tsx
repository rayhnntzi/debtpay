import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PaymentsVerifier } from "@/components/admin/PaymentsVerifier";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const auth = await requireAdmin();
  if (!auth.ok) redirect("/admin/login");

  const query = await searchParams;
  const initialStatus = ["PENDING", "APPROVED", "REJECTED", "ALL"].includes(
    (query.status || "").toUpperCase()
  )
    ? query.status!.toUpperCase()
    : "PENDING";

  return (
    <AdminShell adminEmail={auth.user.email}>
      <PaymentsVerifier initialStatus={initialStatus} />
    </AdminShell>
  );
}
