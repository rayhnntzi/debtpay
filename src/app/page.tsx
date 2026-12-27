import { PublicShell } from "@/components/public/PublicShell";
import { HomeDirectory } from "@/components/public/HomeDirectory";
import { getPublicPeopleSummary } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const result = await getPublicPeopleSummary();

  return (
    <PublicShell>
      <HomeDirectory
        initialPeople={result.people}
        currencyCode={result.currency_code}
        configured={result.configured}
        initialError={result.error}
      />
    </PublicShell>
  );
}
