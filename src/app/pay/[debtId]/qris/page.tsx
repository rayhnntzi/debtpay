import Link from "next/link";
import { PublicShell } from "@/components/public/PublicShell";
import { QrisPaymentCard } from "@/components/public/QrisPaymentCard";
import { getPublicDebtSummary } from "@/lib/data";
import { uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function QrisPaymentPage({
  params,
  searchParams,
}: {
  params: Promise<{ debtId: string }>;
  searchParams: Promise<{ amount?: string }>;
}) {
  const { debtId } = await params;
  const query = await searchParams;

  if (!uuidSchema.safeParse(debtId).success) {
    return (
      <PublicShell backHref="/" backLabel="Back to home">
        <div className="app-shell-card p-8 text-center">
          <h1 className="font-display font-bold text-2xl text-ink">Invalid debt ID</h1>
          <Link href="/" className="btn-primary mt-4">
            Back to People
          </Link>
        </div>
      </PublicShell>
    );
  }

  const res = await getPublicDebtSummary(debtId);
  if (!res.configured || !res.data) {
    return (
      <PublicShell backHref="/" backLabel="Back to home">
        <div className="app-shell-card p-8 text-center">
          <h1 className="font-display font-bold text-2xl text-ink">Debt not available</h1>
          <p className="text-sm text-ink-soft mt-2">{res.error}</p>
          <Link href="/" className="btn-primary mt-4">
            Back to People
          </Link>
        </div>
      </PublicShell>
    );
  }

  const { debt, profile, settings } = res.data;
  const rawAmt = Number((query.amount || "").replace(/[^\d]/g, ""));
  const amount =
    Number.isFinite(rawAmt) && rawAmt > 0 && rawAmt <= debt.available_to_pay
      ? rawAmt
      : debt.available_to_pay;

  if (amount <= 0) {
    return (
      <PublicShell backHref={`/debts/${profile.id}`} backLabel={`Back to ${profile.full_name}`}>
        <div className="app-shell-card p-8 text-center flex flex-col items-center gap-3">
          <h1 className="font-display font-bold text-2xl text-ink">No payable balance left</h1>
          <p className="text-sm text-ink-soft max-w-md">
            This debt is already paid or fully covered by pending payment submissions awaiting admin review.
          </p>
          <Link href={`/debts/${profile.id}`} className="btn-primary mt-2">
            View Debt Status
          </Link>
        </div>
      </PublicShell>
    );
  }

  return (
    <PublicShell maxWidthClass="max-w-[540px]">
      <QrisPaymentCard
        debtId={debt.id}
        profileName={profile.full_name}
        debtDescription={debt.description}
        amount={amount}
        currencyCode={settings.currency_code}
        qrisImageUrl={settings.qris_image_url || "/qris-default.jpg"}
        merchantName={settings.merchant_name}
        nmid={settings.nmid}
        instructions={settings.payment_instructions}
      />
    </PublicShell>
  );
}
