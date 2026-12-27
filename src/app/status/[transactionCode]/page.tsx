import Link from "next/link";
import { CheckCircle2, Clock, Lock, XCircle } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getPublicPaymentStatus } from "@/lib/data";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { transactionCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function PaymentStatusDetailPage({
  params,
}: {
  params: Promise<{ transactionCode: string }>;
}) {
  const { transactionCode } = await params;
  const decoded = decodeURIComponent(transactionCode).trim().toUpperCase();
  const valid = transactionCodeSchema.safeParse(decoded);

  if (!valid.success) {
    return (
      <PublicShell backHref="/status" backLabel="Back to status lookup" maxWidthClass="max-w-[600px]">
        <section className="app-shell-card p-8 text-center flex flex-col items-center gap-3">
          <h1 className="font-display font-bold text-2xl text-ink">Invalid Transaction ID</h1>
          <p className="text-sm text-ink-soft">
            {valid.error.issues[0]?.message || "Please verify the Transaction ID format."}
          </p>
          <Link href="/status" className="btn-primary mt-2">
            Try Another ID
          </Link>
        </section>
      </PublicShell>
    );
  }

  const res = await getPublicPaymentStatus(valid.data);
  if (!res.configured || !res.payment) {
    return (
      <PublicShell backHref="/status" backLabel="Back to status lookup" maxWidthClass="max-w-[600px]">
        <section className="app-shell-card p-8 text-center flex flex-col items-center gap-3">
          <h1 className="font-display font-bold text-2xl text-ink">
            {!res.configured ? "Supabase not configured" : "Transaction not found"}
          </h1>
          <p className="text-sm text-ink-soft">
            {res.error || `No payment matches ${valid.data}.`}
          </p>
          <Link href="/status" className="btn-primary mt-2">
            Back to Status Lookup
          </Link>
        </section>
      </PublicShell>
    );
  }

  const p = res.payment;
  const isApproved = p.status === "APPROVED";
  const isRejected = p.status === "REJECTED";

  return (
    <PublicShell backHref="/status" backLabel="Back to status lookup" maxWidthClass="max-w-[640px]">
      <section
        className={`rounded-[32px] p-7 sm:p-9 shadow-shell text-center flex flex-col items-center gap-3 ${
          isApproved
            ? "bg-paid text-white"
            : isRejected
            ? "bg-rejected-soft text-ink"
            : "bg-surface text-ink"
        }`}
      >
        <span
          className={`w-14 h-14 rounded-full inline-flex items-center justify-center ${
            isApproved
              ? "bg-white/20 text-white"
              : isRejected
              ? "bg-white text-rejected"
              : "bg-pending-soft text-pending"
          }`}
        >
          {isApproved ? (
            <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
          ) : isRejected ? (
            <XCircle className="w-8 h-8" aria-hidden="true" />
          ) : (
            <Clock className="w-8 h-8" aria-hidden="true" />
          )}
        </span>

        <div>
          <StatusBadge
            status={p.status}
            className={isApproved ? "bg-white text-paid-deep" : undefined}
          />
          <h1 className="font-display font-bold text-3xl sm:text-4xl mt-2">
            {formatCurrency(p.amount, p.currency_code)}
          </h1>
          <p className={`text-sm font-mono font-bold mt-1 ${isApproved ? "text-white/90" : "text-ink-soft"}`}>
            {p.transaction_code}
          </p>
        </div>
      </section>

      <section className="app-shell-card p-6 sm:p-8 flex flex-col gap-4">
        <h2 className="font-display font-bold text-xl text-ink">Transaction Summary</h2>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="ledger-row p-3.5">
            <dt className="text-[11px] font-bold uppercase text-ink-muted">Person Name</dt>
            <dd className="font-bold text-ink mt-0.5">{p.profile_name}</dd>
          </div>
          <div className="ledger-row p-3.5">
            <dt className="text-[11px] font-bold uppercase text-ink-muted">Debt Item</dt>
            <dd className="font-bold text-ink mt-0.5">{p.debt_description}</dd>
          </div>
          <div className="ledger-row p-3.5">
            <dt className="text-[11px] font-bold uppercase text-ink-muted">Submission Time</dt>
            <dd className="font-semibold text-ink mt-0.5">{formatDateTime(p.created_at)}</dd>
          </div>
          <div className="ledger-row p-3.5">
            <dt className="text-[11px] font-bold uppercase text-ink-muted">Verification Time</dt>
            <dd className="font-semibold text-ink mt-0.5">
              {p.verified_at ? formatDateTime(p.verified_at) : "Waiting for admin review"}
            </dd>
          </div>
          <div className="ledger-row p-3.5 sm:col-span-2 flex items-center gap-3">
            <Lock className="w-5 h-5 text-ink-soft shrink-0" aria-hidden="true" />
            <div>
              <dt className="text-[11px] font-bold uppercase text-ink-muted">Payment Proof</dt>
              <dd className="font-semibold text-ink mt-0.5">
                Stored privately ({p.proof_type}, submitted via{" "}
                {p.source_method === "share_target" ? "Share Target" : "Manual Upload"}). Only verified admins can view the receipt file.
              </dd>
            </div>
          </div>
        </dl>

        {isRejected && p.rejection_note ? (
          <div className="rounded-2xl bg-rejected-soft p-4 text-sm">
            <p className="font-bold text-rejected">Admin Rejection Note</p>
            <p className="text-ink mt-1">{p.rejection_note}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-3 pt-2">
          {p.profile_id && (
            <Link href={`/debts/${p.profile_id}`} className="btn-primary flex-1">
              View Debt Details
            </Link>
          )}
          <Link href="/" className="btn-secondary">
            All People
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
