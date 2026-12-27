import Link from "next/link";
import { PublicShell } from "@/components/public/PublicShell";

export default function NotFound() {
  return (
    <PublicShell backHref="/" backLabel="Back to home" maxWidthClass="max-w-[560px]">
      <section className="app-shell-card p-8 text-center flex flex-col items-center gap-3">
        <p className="font-display font-bold text-5xl text-ink">404</p>
        <h1 className="font-display font-bold text-2xl text-ink">Page not found</h1>
        <p className="text-sm text-ink-soft">
          The page you requested does not exist or may have moved.
        </p>
        <Link href="/" className="btn-primary mt-2">
          Back to People
        </Link>
      </section>
    </PublicShell>
  );
}
