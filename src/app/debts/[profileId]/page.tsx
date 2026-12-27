import Link from "next/link";
import { ArrowLeft, Clock, FileCheck2, ReceiptText, Wallet, X } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { CelebrationCard } from "@/components/ui/CelebrationCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getPublicProfileDetail } from "@/lib/data";
import { formatCurrency, formatDateTime, formatShortDate } from "@/lib/utils";
import { uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function DebtDetailPage({
  params,
}: {
  params: Promise<{ profileId: string }>;
}) {
  const { profileId } = await params;

  if (!uuidSchema.safeParse(profileId).success) {
    return (
      <PublicShell backHref="/" backLabel="Back to people list" maxWidthClass="max-w-[520px]">
        <div className="app-shell-card p-8 text-center flex flex-col items-center gap-3">
          <h1 className="font-display font-bold text-2xl text-ink">Invalid profile link</h1>
          <p className="text-sm text-ink-soft">Please pick a valid name from the homepage.</p>
          <Link href="/" className="btn-primary mt-2">
            Back to People
          </Link>
        </div>
      </PublicShell>
    );
  }

  const res = await getPublicProfileDetail(profileId);

  if (!res.configured || !res.data) {
    return (
      <PublicShell backHref="/" backLabel="Back to people list" maxWidthClass="max-w-[520px]">
        <div className="app-shell-card p-8 text-center flex flex-col items-center gap-3">
          <h1 className="font-display font-bold text-2xl text-ink">
            {!res.configured ? "Supabase not configured" : "Person not found"}
          </h1>
          <p className="text-sm text-ink-soft">
            {res.error || "Check your connection or select another person from the homepage."}
          </p>
          <Link href="/" className="btn-primary mt-2">
            Back to People
          </Link>
        </div>
      </PublicShell>
    );
  }

  const { profile, totals, debts, payments, currency_code } = res.data;
  const isFullyPaid = totals.original_total > 0 && totals.remaining_total === 0;
  const primaryPayableDebt = debts.find((d) => d.available_to_pay > 0) || null;

  return (
    <PublicShell maxWidthClass="max-w-[540px]">
      {isFullyPaid ? (
        <CelebrationCard
          eyebrow={profile.full_name}
          amountLabel={formatCurrency(totals.approved_total, currency_code)}
          subtitle="All debts for this profile are fully paid and verified. Great job staying committed!"
          leftMetaLabel="ORIGINAL DEBT"
          leftMetaValue={formatCurrency(totals.original_total, currency_code)}
          rightMetaLabel="STATUS"
          rightMetaValue="Fully Paid"
          topAction={
            <Link href="/" aria-label="Back to people list" className="icon-circle-btn">
              <X className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            </Link>
          }
          bottomAction={
            <Link href="/" className="btn-primary w-full">
              Back to People
            </Link>
          }
        />
      ) : (
        /* Signature reference middle screen: pure white phone card with top-left dark back arrow,
           centered 164px eucalyptus-sage progress ring, bold name + paid/total pair, ledger rows, and pinned pill CTA */
        <section className="app-shell-card p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <Link href="/" aria-label="Back to people list" className="icon-circle-btn">
              <ArrowLeft className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            </Link>
            <StatusBadge status={totals.status} />
          </div>

          <div className="flex flex-col items-center text-center gap-3">
            <ProgressRing percentage={totals.paid_percentage} label="PAID" size={164} strokeWidth={18} />

            <div className="mt-1">
              <h1 className="font-display font-bold text-[28px] sm:text-[32px] text-ink leading-tight">
                {profile.full_name}
              </h1>
              <p className="mt-1 font-display font-bold text-lg text-ink tabular-nums-clean">
                {formatCurrency(totals.approved_total, currency_code)}{" "}
                <span className="text-ink-muted font-medium">
                  / {formatCurrency(totals.original_total, currency_code)}
                </span>
              </p>
              <p className="text-xs font-semibold text-ink-soft mt-1">
                Remaining balance:{" "}
                <span className="text-ink font-bold">
                  {formatCurrency(totals.remaining_total, currency_code)}
                </span>
              </p>
            </div>
          </div>

          {totals.pending_total > 0 && (
            <div className="rounded-[18px] bg-pending-soft px-4 py-3 text-xs sm:text-sm text-pending font-semibold flex items-start gap-2.5">
              <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {formatCurrency(totals.pending_total, currency_code)} is awaiting admin verification. Available now:{" "}
                {formatCurrency(totals.available_to_pay, currency_code)}.
              </span>
            </div>
          )}

          {/* Debt items in reference ledger-row style */}
          <div className="flex flex-col gap-2.5">
            <h2 className="text-xs font-extrabold uppercase tracking-[0.1em] text-ink-muted px-1">
              Debt Items
            </h2>
            {debts.length === 0 ? (
              <div className="ledger-row p-5 text-center text-sm text-ink-soft">
                No debts are currently assigned to {profile.full_name}.
              </div>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {debts.map((debt) => (
                  <li
                    key={debt.id}
                    className="ledger-row px-4 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-[14px] bg-white inline-flex items-center justify-center text-ink shrink-0 shadow-sm">
                        <Wallet className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-[15px] text-ink truncate">{debt.description}</p>
                        <p className="text-xs font-medium text-ink-muted">
                          {debt.due_date ? `Due ${formatShortDate(debt.due_date)}` : "Active debt"} ·{" "}
                          {formatCurrency(debt.approved_amount, currency_code)} paid
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 flex flex-col items-end gap-1">
                      <span className="font-display font-bold text-base text-ink tabular-nums-clean">
                        {formatCurrency(debt.remaining_amount, currency_code)}
                      </span>
                      {debt.available_to_pay > 0 ? (
                        <Link
                          href={`/pay/${debt.id}`}
                          className="text-xs font-extrabold text-paid-dark hover:underline"
                        >
                          Pay Now
                        </Link>
                      ) : (
                        <StatusBadge status={debt.status} />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {primaryPayableDebt ? (
            <Link href={`/pay/${primaryPayableDebt.id}`} className="btn-primary w-full">
              Pay Now
            </Link>
          ) : totals.pending_total > 0 ? (
            <p className="text-center text-xs font-semibold text-ink-soft">
              All remaining balance is covered by pending submissions awaiting review.
            </p>
          ) : null}
        </section>
      )}

      {/* Payment history ledger */}
      <section className="app-shell-card p-5 sm:p-7 flex flex-col gap-3">
        <h2 className="text-xs font-extrabold uppercase tracking-[0.1em] text-ink-muted px-1">
          Payment History
        </h2>
        {payments.length === 0 ? (
          <div className="ledger-row p-5 text-center text-sm text-ink-soft">
            No payment submissions yet. Select Pay Now above to submit a QRIS proof.
          </div>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {payments.map((pay) => (
              <li key={pay.id}>
                <Link
                  href={`/status/${pay.transaction_code}`}
                  className="ledger-row px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#ECEBEF]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-[14px] inline-flex items-center justify-center shrink-0 ${
                        pay.status === "APPROVED"
                          ? "bg-paid-soft text-paid-deep"
                          : pay.status === "REJECTED"
                          ? "bg-rejected-soft text-rejected"
                          : "bg-pending-soft text-pending"
                      }`}
                    >
                      {pay.status === "APPROVED" ? (
                        <FileCheck2 className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <ReceiptText className="w-5 h-5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-[15px] text-ink truncate">
                        {pay.debt_description || "Payment"}
                      </p>
                      <p className="text-xs font-medium text-ink-muted">
                        {formatDateTime(pay.created_at)}
                      </p>
                      {pay.status === "REJECTED" && pay.rejection_note ? (
                        <p className="text-xs font-semibold text-rejected mt-0.5">
                          Note: {pay.rejection_note}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                    <span
                      className={`font-display font-bold text-base tabular-nums-clean ${
                        pay.status === "APPROVED" ? "text-paid-dark" : "text-ink"
                      }`}
                    >
                      {pay.status === "APPROVED" ? "+" : ""}
                      {formatCurrency(pay.amount, currency_code)}
                    </span>
                    <StatusBadge status={pay.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PublicShell>
  );
}
