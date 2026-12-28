"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { CutePanda } from "@/components/ui/CutePanda";
import { formatCurrency } from "@/lib/utils";

interface CustomPaymentFormProps {
  profileId: string;
  profileName: string;
  currencyCode: string;
}

export function CustomPaymentForm({
  profileId,
  profileName,
  currencyCode,
}: CustomPaymentFormProps) {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const numericAmount = Number(amountInput.replace(/[^\d]/g, "")) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (description.trim().length < 2) {
      setError("Please describe what you are paying for.");
      return;
    }
    if (numericAmount <= 0) {
      setError("Please enter a payment amount greater than 0.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/public/custom-payment-debt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile_id: profileId,
          description: description.trim(),
          amount: numericAmount,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Could not start custom payment.");
        return;
      }
      router.push(`/pay/${json.debt_id}/qris?amount=${json.amount}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="app-shell-card overflow-hidden flex flex-col">
      <div className="bg-surface-cream p-5 sm:p-6 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <Link
            href={`/debts/${profileId}`}
            aria-label={`Back to ${profileName}`}
            className="icon-circle-btn"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
          </Link>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-soft">
            Custom Payment
          </span>
        </div>

        <div className="flex flex-col items-center text-center pb-2 gap-1">
          <CutePanda variant="cap" className="w-28 h-28 animate-float-gentle" />
          <p className="text-xs font-bold text-ink-soft">{profileName}</p>
          <h1 className="font-display font-bold heading-amount text-ink tabular-nums-clean">
            {formatCurrency(numericAmount, currencyCode)}
          </h1>
          <p className="text-xs font-medium text-ink-soft max-w-[30ch]">
            No debt listed yet? Enter what you are paying for and the amount below to pay with QRIS.
          </p>
        </div>
      </div>

      <div className="bg-white p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="custom-desc" className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
            What are you paying for?
          </label>
          <input
            id="custom-desc"
            type="text"
            required
            autoFocus
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setError(null);
            }}
            placeholder="Example: Lunch split, coffee, parking..."
            className="input-field"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="custom-amount" className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
            Payment amount ({currencyCode})
          </label>
          <input
            id="custom-amount"
            type="text"
            inputMode="numeric"
            required
            value={amountInput}
            onChange={(e) => {
              setAmountInput(e.target.value.replace(/[^\d]/g, ""));
              setError(null);
            }}
            placeholder="Example: 50000"
            className="input-field font-display text-2xl min-h-[54px] tabular-nums-clean"
          />
        </div>

        {error && (
          <div role="alert" className="rounded-[18px] bg-rejected-soft px-4 py-3 text-sm font-semibold text-rejected flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Preparing QRIS...</span>
            </>
          ) : (
            <span>Continue to QRIS Code</span>
          )}
        </button>
      </div>
    </form>
  );
}
