"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { CuteChick, CuteHippo } from "@/components/ui/CuteMascots";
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
    { id: "25", label: "25%", note: "Quarter", value: Math.max(1, Math.round(availableToPay * 0.25)) },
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
      setError("No balance is available right now because approved and pending payments cover this debt.");
      return;
    }

    if (!Number.isFinite(numericCurrent) || numericCurrent <= 0) {
      setError("Please enter a valid payment amount greater than 0.");
      return;
    }

    if (numericCurrent > availableToPay) {
      setError(
        `Amount exceeds available remaining balance (${formatCurrency(
          availableToPay,
          currencyCode
        )} after pending submissions).`
      );
      return;
    }

    router.push(`/pay/${debtId}/qris?amount=${numericCurrent}`);
  };

  return (
    <form onSubmit={handleSubmit} className="app-shell-card overflow-hidden flex flex-col">
      {/* Playful sky-blue clouds & rolling green hills backdrop matching right reference screen */}
      <div className="relative overflow-hidden bg-skybright p-6 sm:p-7 flex flex-col gap-4">
        <svg
          viewBox="0 0 420 260"
          className="pointer-events-none select-none absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <ellipse cx="290" cy="24" rx="54" ry="20" fill="#FFFFFF" opacity="0.95" />
          <ellipse cx="44" cy="64" rx="34" ry="14" fill="#FFFFFF" opacity="0.9" />
          <ellipse cx="366" cy="88" rx="28" ry="11" fill="#FFFFFF" opacity="0.88" />
          <path d="M0 198 L100 135 L205 186 L315 128 L420 184 L420 260 L0 260 Z" fill="#5CBCE8" opacity="0.55" />
          <path d="M0 218 Q110 176 225 212 T420 194 L420 260 L0 260 Z" fill="#A5CC52" />
        </svg>

        <div className="relative z-10 flex items-center justify-between">
          <Link
            href={`/debts/${profileId}`}
            aria-label={`Back to ${profileName}`}
            className="icon-circle-btn bg-white text-ink hover:bg-surface-creamCard"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
          </Link>
          <div className="h-2 w-24 rounded-full bg-white/45 overflow-hidden" aria-hidden="true">
            <div className="h-full w-1/3 rounded-full bg-white" />
          </div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink bg-white/80 px-2.5 py-1 rounded-full">
            Step 1/3
          </span>
        </div>

        <div className="relative z-10 flex flex-col items-center text-center py-3 gap-1">
          <p className="text-xs font-bold text-ink/85">
            {profileName} · {debtDescription}
          </p>
          <h1 className="font-display font-bold heading-amount text-ink tabular-nums-clean">
            {formatCurrency(numericCurrent, currencyCode)}
          </h1>
          <p className="text-xs font-bold text-ink/80 bg-white/75 px-3 py-1 rounded-full mt-1">
            Available {formatCurrency(availableToPay, currencyCode)} · Paid{" "}
            {formatCurrency(approvedAmount, currencyCode)} / {formatCurrency(originalAmount, currencyCode)}
          </p>
        </div>

        <CuteChick className="w-16 h-16 absolute -left-2 -bottom-2 pointer-events-none" />
        <CuteHippo className="w-24 h-24 absolute -right-4 -bottom-3 pointer-events-none" />
      </div>

      {/* Tactile circular/rounded preset bubbles & manual input */}
      <div className="bg-surface-creamCard p-6 sm:p-7 flex flex-col gap-5">
        {pendingAmount > 0 && (
          <div className="rounded-[18px] bg-pending-soft px-4 py-3 text-xs sm:text-sm text-pending font-semibold flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {formatCurrency(pendingAmount, currencyCode)} is already pending review and reserved to prevent overpayment.
            </span>
          </div>
        )}

        {availableToPay <= 0 ? (
          <div className="rounded-[18px] bg-rejected-soft p-5 text-sm font-semibold text-rejected">
            New payments are blocked because approved and pending submissions already cover the full amount.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {presets.map((preset) => {
                const active = selectedPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePreset(preset.id, preset.value)}
                    className={`rounded-[24px] p-3.5 min-h-[88px] flex flex-col items-center justify-center text-center gap-0.5 transition-all shadow-bubble ${
                      active
                        ? "bg-meadow text-white ring-2 ring-meadow-deep"
                        : "bg-white text-ink hover:bg-warmorange-soft"
                    }`}
                  >
                    <span className="font-display font-bold text-xl leading-none">
                      {preset.label}
                    </span>
                    <span
                      className={`text-[11px] font-bold ${
                        active ? "text-white/90" : "text-ink-muted"
                      }`}
                    >
                      {preset.note}
                    </span>
                    <span
                      className={`text-[11px] font-bold tabular-nums-clean ${
                        active ? "text-white" : "text-warmorange"
                      }`}
                    >
                      {formatCurrency(preset.value, currencyCode)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="payment-amount"
                className="text-xs font-extrabold uppercase tracking-wider text-ink-muted"
              >
                Or type amount manually ({currencyCode})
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
                placeholder="Enter payment amount"
                className="input-field bg-white font-display text-2xl min-h-[56px] tabular-nums-clean shadow-sm"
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
