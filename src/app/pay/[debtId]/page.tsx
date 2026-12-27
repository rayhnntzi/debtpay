import Link from "next/link";
import { PublicShell } from "@/components/public/PublicShell";
import { PaymentAmountForm } from "@/components/public/PaymentAmountForm";
import { getPublicDebtSummary } from "@/lib/data";
import { uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function PayAmountPage({
  params,
}: {
  params: Promise<{ debtId: string }>;
}) {
  const { debtId } = await params;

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
          <h1 className="font-display font-bold text-2xl text-ink">
            {!res.configured ? "Supabase not configured" : "Debt not found"}
          </h1>
          <p className="text-sm text-ink-soft mt-2">{res.error}</p>
          <Link href="/" className="btn-primary mt-4">
            Back to People
          </Link>
        </div>
      </PublicShell>
    );
  }

  const { debt, profile, settings } = res.data;

  return (
    <PublicShell maxWidthClass="max-w-[540px]">
      <PaymentAmountForm
        debtId={debt.id}
        profileId={profile.id}
        profileName={profile.full_name}
        debtDescription={debt.description}
        originalAmount={debt.original_amount}
        approvedAmount={debt.approved_amount}
        pendingAmount={debt.pending_amount}
        availableToPay={debt.available_to_pay}
        currencyCode={settings.currency_code}
      />
    </PublicShell>
  );
}
