import { PublicShell } from "@/components/public/PublicShell";
import { ShareTargetReceiver } from "@/components/public/ShareTargetReceiver";
import { getAllPublicDebtsForPicker } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function SharePage({
  searchParams,
}: {
  searchParams: Promise<{
    source?: string;
    ticket?: string;
    title?: string;
    text?: string;
    error?: string;
    message?: string;
  }>;
}) {
  const query = await searchParams;
  const picker = await getAllPublicDebtsForPicker();

  return (
    <PublicShell backHref="/" backLabel="Back to home" maxWidthClass="max-w-[720px]">
      <ShareTargetReceiver
        debts={picker.items}
        currencyCode={picker.currency_code}
        configured={picker.configured}
        source={query.source || null}
        ticket={query.ticket || null}
        queryTitle={query.title || ""}
        queryText={query.text || ""}
        queryError={query.error || null}
        queryMessage={query.message || null}
      />
    </PublicShell>
  );
}
