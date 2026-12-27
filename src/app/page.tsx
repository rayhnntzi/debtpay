import { PublicShell } from "@/components/public/PublicShell";
import { HomeDirectory } from "@/components/public/HomeDirectory";
import { getPublicPeopleSummary } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const result = await getPublicPeopleSummary();

  return (
    <PublicShell maxWidthClass="max-w-[500px]">
      <HomeDirectory
        initialPeople={result.people}
        currencyCode={result.currency_code}
        storageMode={result.storageMode}
        initialError={result.error}
      />
    </PublicShell>
  );
}
