import Link from "next/link";
import {
  ArrowLeft,
  Coffee,
  Clock,
  FileCheck2,
  ReceiptText,
  ShoppingBag,
  Ticket,
  Utensils,
  Wallet,
  X,
} from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { CelebrationCard } from "@/components/ui/CelebrationCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getPublicProfileDetail } from "@/lib/data";
import { formatCurrency, formatDateTime, formatShortDate, getPersonEmoji } from "@/lib/utils";
import { uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function pickDebtIcon(description: string) {
  const lower = description.toLowerCase();
  if (/makan|dinner|lunch|food|resto/.test(lower)) return { Icon: Utensils, bg: "bg-[#E6F2FF] text-[#1D5DA8]" };
  if (/kopi|coffee|snack|minum|cafe/.test(lower)) return { Icon: Coffee, bg: "bg-[#FFF3E0] text-[#9A5B00]" };
  if (/tiket|nonton|parkir|bioskop|futsal/.test(lower)) return { Icon: Ticket, bg: "bg-[#F3E8FF] text-[#6B21A8]" };
  if (/barang|belanja|online|krim|tape/.test(lower)) return { Icon: ShoppingBag, bg: "bg-[#EBF7ED] text-[#1B602B]" };
  return { Icon: Wallet, bg: "bg-[#EAEAC4] text-ink" };
}

export default async function DebtDetailPage({
  params,
}: {
  params: Promise<{ profileId: string }>;
}) {
  const { profileId } = await params;

  if (!uuidSchema.safeParse(profileId).success) {
    return (
      <PublicShell backHref="/" backLabel="Back to debt list" maxWidthClass="max-w-[500px]">
        <div className="app-shell-card p-8 text-center flex flex-col items-center gap-3">
          <h1 className="font-display font-bold text-2xl text-ink">Invalid link</h1>
          <Link href="/" className="btn-primary mt-2">
            Back to Debt List
          </Link>
        </div>
      </PublicShell>
    );
  }

  const res = await getPublicProfileDetail(profileId);

  if (!res.data) {
    return (
      <PublicShell backHref="/" backLabel="Back to debt list" maxWidthClass="max-w-[500px]">
        <div className="app-shell-card p-8 text-center flex flex-col items-center gap-3">
          <h1 className="font-display font-bold text-2xl text-ink">Person not found</h1>
          <p className="text-sm text-ink-soft">{res.error}</p>
          <Link href="/" className="btn-primary mt-2">
            Back to Debt List
          </Link>
        </div>
      </PublicShell>
    );
  }

  const { profile, totals, debts, payments, currency_code } = res.data;
  const isFullyPaid = totals.original_total > 0 && totals.remaining_total === 0;
  const primaryPayableDebt = debts.find((d) => d.available_to_pay > 0) || null;

  return (
    <PublicShell maxWidthClass="max-w-[500px]">
      {isFullyPaid ? (
        <CelebrationCard
          eyebrow={profile.full_name}
          amountLabel={formatCurrency(totals.approved_total, currency_code)}
          subtitle="All debts are fully paid and verified! Thank you for paying on time."
          leftMetaLabel="TOTAL DEBT"
          leftMetaValue={formatCurrency(totals.original_total, currency_code)}
          rightMetaLabel="STATUS"
          rightMetaValue="PAID"
          topAction={
            <Link href="/" aria-label="Back to debt list" className="icon-circle-btn">
              <X className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            </Link>
          }
          bottomAction={
            <div className="flex flex-col gap-2">
              <Link href={`/pay/custom/${profile.id}`} className="btn-primary w-full">
                Pay Another Item
              </Link>
              <Link href="/" className="btn-secondary w-full bg-white/15 text-white hover:bg-white/25">
                Back to Debt List
              </Link>
            </div>
          }
        />
      ) : (
        /* Exact Koby middle screen: white card, circular dark back arrow, centered sage progress ring,
           bold name + paid/total pair, stacked warm rounded debt item rows, pinned dark Pay Now CTA */
        <section className="app-shell-card p-5 sm:p-7 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <Link href="/" aria-label="Back to debt list" className="icon-circle-btn">
              <ArrowLeft className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            </Link>
            <StatusBadge status={totals.status} />
          </div>

          <div className="flex flex-col items-center text-center gap-2">
            <ProgressRing percentage={totals.paid_percentage} label="PAID" size={160} strokeWidth={18} />
            <h1 className="font-display font-bold text-[28px] text-ink leading-tight mt-1 inline-flex items-center gap-2 justify-center">
              <span aria-hidden="true">{getPersonEmoji(profile.full_name)}</span>
              <span>{profile.full_name}</span>
            </h1>
            <p className="font-display font-bold text-lg text-ink tabular-nums-clean">
              <AnimatedNumber value={totals.approved_total} currencyCode={currency_code} duration={750} />{" "}
              <span className="text-ink-muted font-medium">
                / <AnimatedNumber value={totals.original_total} currencyCode={currency_code} duration={750} />
              </span>
            </p>
            <p className="text-xs font-semibold text-ink-soft">
              Remaining balance:{" "}
              <strong className="text-ink">
                <AnimatedNumber value={totals.remaining_total} currencyCode={currency_code} duration={800} />
              </strong>
            </p>
          </div>

          {totals.pending_total > 0 && (
            <div className="rounded-[18px] bg-pending-soft px-4 py-3 text-xs text-pending font-semibold flex items-start gap-2.5">
              <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {formatCurrency(totals.pending_total, currency_code)} is awaiting admin verification. Available to pay now:{" "}
                {formatCurrency(totals.available_to_pay, currency_code)}.
              </span>
            </div>
          )}

          {/* Debt items */}
          <div className="flex flex-col gap-2.5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-ink-muted px-1">
              Debt Breakdown ({debts.length})
            </p>
            {debts.length === 0 ? (
              <div className="ledger-row p-5 text-center text-sm text-ink-soft">
                No debt items assigned to {profile.full_name} yet.
              </div>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {debts.map((debt, idx) => {
                  const { Icon, bg } = pickDebtIcon(debt.description);
                  const rowPaid = debt.remaining_amount === 0;
                  return (
                    <li
                      key={debt.id}
                      className="animate-stagger-item"
                      style={{ "--stagger-delay": `${Math.min(idx, 10) * 55}ms` } as React.CSSProperties}
                    >
                      {debt.available_to_pay > 0 ? (
                        <Link
                          href={`/pay/${debt.id}`}
                          className="ledger-row px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#ECEBEF] hover:-translate-y-0.5 active:scale-[0.99] transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-10 h-10 rounded-[14px] inline-flex items-center justify-center shrink-0 ${bg}`}
                              aria-hidden="true"
                            >
                              <Icon className="w-5 h-5" />
                            </span>
                            <div className="min-w-0">
                              <p className="font-bold text-[15px] text-ink truncate">
                                {debt.description}
                              </p>
                              <p className="text-xs font-medium text-ink-muted">
                                {debt.approved_amount > 0
                                  ? `Paid ${formatCurrency(debt.approved_amount, currency_code)} · Remaining ${formatCurrency(debt.remaining_amount, currency_code)}`
                                  : debt.due_date
                                  ? `Due ${formatShortDate(debt.due_date)}`
                                  : "Tap to pay"}
                              </p>
                            </div>
                          </div>
                          <span className="font-display font-bold text-base text-ink tabular-nums-clean shrink-0">
                            {formatCurrency(debt.original_amount, currency_code)}
                          </span>
                        </Link>
                      ) : (
                        <div className="ledger-row px-4 py-3.5 flex items-center justify-between gap-3 opacity-85">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-10 h-10 rounded-[14px] inline-flex items-center justify-center shrink-0 ${
                                rowPaid ? "bg-paid-soft text-paid-deep" : "bg-pending-soft text-pending"
                              }`}
                              aria-hidden="true"
                            >
                              {rowPaid ? <FileCheck2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                            </span>
                            <div className="min-w-0">
                              <p className="font-bold text-[15px] text-ink truncate">
                                {debt.description}
                              </p>
                              <p className="text-xs font-medium text-ink-muted">
                                {rowPaid ? "Fully paid" : "Pending verification"}
                              </p>
                            </div>
                          </div>
                          <span className="font-display font-bold text-base text-paid-dark tabular-nums-clean shrink-0">
                            {rowPaid ? "+" : ""}
                            {formatCurrency(debt.original_amount, currency_code)}
                          </span>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {primaryPayableDebt ? (
            <div className="flex flex-col gap-2 mt-1">
              <Link href={`/pay/${primaryPayableDebt.id}`} className="btn-primary w-full">
                Proceed to Payment
              </Link>
              <Link href={`/pay/custom/${profile.id}`} className="btn-secondary w-full">
                Pay Custom Item / Note
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2 mt-1">
              {totals.pending_total > 0 ? (
                <p className="text-center text-xs font-semibold text-ink-soft">
                  The listed balance is currently awaiting admin verification.
                </p>
              ) : null}
              <Link href={`/pay/custom/${profile.id}`} className="btn-primary w-full">
                Pay Custom Item / Note
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Compact payment history card */}
      {payments.length > 0 && (
        <section className="app-shell-card p-5 sm:p-6 flex flex-col gap-3">
          <h2 className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-ink-muted px-1">
            Payment History ({payments.length})
          </h2>
          <ul className="flex flex-col gap-2">
            {payments.map((pay) => (
              <li key={pay.id}>
                <Link
                  href={`/status/${pay.transaction_code}`}
                  className="ledger-row px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#ECEBEF]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-[12px] inline-flex items-center justify-center shrink-0 ${
                        pay.status === "APPROVED"
                          ? "bg-paid-soft text-paid-deep"
                          : pay.status === "REJECTED"
                          ? "bg-rejected-soft text-rejected"
                          : "bg-pending-soft text-pending"
                      }`}
                    >
                      <ReceiptText className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-ink truncate">
                        {pay.debt_description}
                      </p>
                      <p className="text-[11px] font-medium text-ink-muted">
                        {formatDateTime(pay.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                    <span className="font-display font-bold text-sm text-ink tabular-nums-clean">
                      +{formatCurrency(pay.amount, currency_code)}
                    </span>
                    <StatusBadge status={pay.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PublicShell>
  );
}
