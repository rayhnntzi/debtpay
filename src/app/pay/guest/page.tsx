import { PublicShell } from "@/components/public/PublicShell";
import { GuestPaymentForm } from "@/components/public/GuestPaymentForm";
import { getPublicSettings } from "@/lib/data";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function GuestPaymentPage() {
  const settingsRes = await getPublicSettings();

  return (
    <PublicShell maxWidthClass="max-w-[500px]">
      <GuestPaymentForm currencyCode={settingsRes.settings.currency_code} />
    </PublicShell>
  );
}
