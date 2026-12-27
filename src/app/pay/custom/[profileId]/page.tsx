import Link from "next/link";
import { PublicShell } from "@/components/public/PublicShell";
import { CustomPaymentForm } from "@/components/public/CustomPaymentForm";
import { getPublicProfileDetail } from "@/lib/data";
import { uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CustomPaymentPage({
  params,
}: {
  params: Promise<{ profileId: string }>;
}) {
  const { profileId } = await params;

  if (!uuidSchema.safeParse(profileId).success) {
    return (
      <PublicShell backHref="/" backLabel="Back to debt list" maxWidthClass="max-w-[500px]">
        <div className="app-shell-card p-8 text-center">
          <h1 className="font-display font-bold text-2xl text-ink">Invalid member link</h1>
          <Link href="/" className="btn-primary mt-4">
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
        <div className="app-shell-card p-8 text-center">
          <h1 className="font-display font-bold text-2xl text-ink">Member not found</h1>
          <Link href="/" className="btn-primary mt-4">
            Back to Debt List
          </Link>
        </div>
      </PublicShell>
    );
  }

  return (
    <PublicShell maxWidthClass="max-w-[500px]">
      <CustomPaymentForm
        profileId={res.data.profile.id}
        profileName={res.data.profile.full_name}
        currencyCode={res.data.currency_code}
      />
    </PublicShell>
  );
}
