"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { CutePanda } from "@/components/ui/CutePanda";
import { formatCurrency } from "@/lib/utils";

interface PaymentAmountFormProps {
  debtId: string;
  profileId: string;
  profileName: string;
  debtDescription: string;
  originalAmount: number;
  approvedAmount: number;
  pendingAmount: number;
  availableToPay: number;
  currencyCode: string;
}

export function PaymentAmountForm({
  debtId,
  profileId,
  profileName,
  debtDescription,
  originalAmount,
  approvedAmount,
  pendingAmount,
  availableToPay,
  currencyCode,
}: PaymentAmountFormProps) {
  const router = useRouter();
  const [amountInput, setAmountInput] = useState(
    availableToPay > 0 ? String(availableToPay) : ""
  );
  const [selectedPreset, setSelectedPreset] = useState<string>("FULL");
  const [error, setError] = useState<string | null>(null);

  const presets = [
    { id: "25", label: "25%", note: "Partial", value: Math.max(1, Math.round(availableToPay * 0.25)) },
    { id: "50", label: "50%", note: "Half", value: Math.max(1, Math.round(availableToPay * 0.5)) },
    { id: "75", label: "75%", note: "Most", value: Math.max(1, Math.round(availableToPay * 0.75)) },
    { id: "FULL", label: "100%", note: "Full", value: availableToPay },
  ];

  const numericCurrent = Number(amountInput.replace(/[^\d]/g, "")) || 0;

  const handlePreset = (id: string, value: number) => {
    setSelectedPreset(id);
    setAmountInput(String(value));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (availableToPay <= 0) {
      setError("No balance is available to pay because it is already paid or pending verification.");
      return;
    }
    if (!Number.isFinite(numericCurrent) || numericCurrent <= 0) {
      setError("Please enter a valid payment amount.");
      return;
    }
    if (numericCurrent > availableToPay) {
      setError(
        `Amount exceeds available balance (${formatCurrency(availableToPay, currencyCode)}).`
      );
      return;
    }

    router.push(`/pay/${debtId}/qris?amount=${numericCurrent}`);
  };

  return (
    <form onSubmit={handleSubmit} className="app-shell-card overflow-hidden flex flex-col">
      {/* Exact left-screen cream top hero (#EAEAC4) with CutePanda cap mascot */}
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
            Step 1 / 3
          </span>
        </div>

        <div className="flex flex-col items-center text-center pb-2 gap-1">
          <CutePanda variant="cap" className="w-28 h-28 animate-float-gentle" />
          <p className="text-xs font-bold text-ink-soft">
            {profileName} · {debtDescription}
          </p>
          <h1 className="font-display font-bold heading-amount text-ink tabular-nums-clean">
            {formatCurrency(numericCurrent, currencyCode)}
          </h1>
          <p className="text-xs font-medium text-ink-soft">
            Available {formatCurrency(availableToPay, currencyCode)} (Paid{" "}
            {formatCurrency(approvedAmount, currencyCode)} /{" "}
            {formatCurrency(originalAmount, currencyCode)})
          </p>
        </div>
      </div>

      {/* White bottom sheet with reference preset tiles & pinned dark pill CTA */}
      <div className="bg-white p-5 sm:p-6 flex flex-col gap-4">
        {pendingAmount > 0 && (
          <div className="rounded-[18px] bg-pending-soft px-4 py-3 text-xs text-pending font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {formatCurrency(pendingAmount, currencyCode)} is awaiting admin verification and reserved to prevent duplicate payment.
            </span>
          </div>
        )}

        {availableToPay <= 0 ? (
          <div className="rounded-[18px] bg-rejected-soft p-4 text-sm font-semibold text-rejected">
            New payments are blocked because the remaining balance is already paid or pending verification.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {presets.map((preset) => {
                const active = selectedPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePreset(preset.id, preset.value)}
                    className={`p-3 min-h-[82px] flex flex-col items-center justify-center text-center gap-0.5 ${
                      active ? "option-tile-active" : "option-tile hover:bg-surface-warm"
                    }`}
                  >
                    <span className="font-display font-bold text-lg text-ink leading-none">
                      {preset.label}
                    </span>
                    <span className="text-[11px] font-bold text-ink-muted">{preset.note}</span>
                    <span className="text-[11px] font-bold text-ink tabular-nums-clean">
                      {formatCurrency(preset.value, currencyCode)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="payment-amount"
                className="text-xs font-extrabold uppercase tracking-wider text-ink-muted"
              >
                Or enter amount manually ({currencyCode})
              </label>
              <input
                id="payment-amount"
                type="text"
                inputMode="numeric"
                value={amountInput}
                onChange={(e) => {
                  setSelectedPreset("CUSTOM");
                  setAmountInput(e.target.value.replace(/[^\d]/g, ""));
                  setError(null);
                }}
                placeholder="Example: 50000"
                className="input-field font-display text-2xl min-h-[54px] tabular-nums-clean"
              />
            </div>
          </>
        )}

        {error && (
          <div role="alert" className="rounded-[18px] bg-rejected-soft px-4 py-3 text-sm font-semibold text-rejected">
            {error}
          </div>
        )}

        <button type="submit" disabled={availableToPay <= 0} className="btn-primary w-full">
          Continue to QRIS Code
        </button>
      </div>
    </form>
  );
}
