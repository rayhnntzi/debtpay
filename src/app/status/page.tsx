import { ReceiptText } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { StatusLookupForm } from "@/components/public/StatusLookupForm";

export default function StatusIndexPage() {
  return (
    <PublicShell backHref="/" backLabel="Back to home" maxWidthClass="max-w-[560px]">
      <section className="app-shell-card p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-surface-cream text-ink inline-flex items-center justify-center shrink-0">
            <ReceiptText className="w-6 h-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display font-bold text-2xl text-ink">
              Track Payment Status
            </h1>
            <p className="text-sm text-ink-soft mt-1">
              Enter the Transaction ID shown after uploading your payment proof to see whether it is PENDING, APPROVED, or REJECTED.
            </p>
          </div>
        </div>
        <StatusLookupForm />
      </section>
    </PublicShell>
  );
}
