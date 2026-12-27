"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Download, QrCode, Upload } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface QrisPaymentCardProps {
  debtId: string;
  profileName: string;
  debtDescription: string;
  amount: number;
  currencyCode: string;
  qrisImageUrl: string;
  merchantName: string;
  nmid: string | null;
  instructions: string;
}

export function QrisPaymentCard({
  debtId,
  profileName,
  debtDescription,
  amount,
  currencyCode,
  qrisImageUrl,
  merchantName,
  nmid,
  instructions,
}: QrisPaymentCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyAmount = async () => {
    try {
      await navigator.clipboard.writeText(String(amount));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore restricted clipboard
    }
  };

  const instructionLines = instructions
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="app-shell-card overflow-hidden flex flex-col">
      {/* Reference left-screen cream showcase */}
      <div className="bg-surface-cream p-6 sm:p-7 flex flex-col items-center text-center gap-4">
        <div className="w-full flex items-center justify-between">
          <Link
            href={`/pay/${debtId}`}
            aria-label="Change payment amount"
            className="icon-circle-btn"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
          </Link>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-ink-soft">
            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Step 2 of 3 · Static QRIS</span>
          </span>
        </div>

        <div className="bg-white rounded-[24px] p-3 shadow-card max-w-[300px] w-full">
          <div className="relative w-full aspect-[3/4] rounded-[16px] overflow-hidden bg-surface-warm">
            <img
              src={qrisImageUrl}
              alt={`Static QRIS payment code for ${merchantName}`}
              width={600}
              height={800}
              fetchPriority="high"
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        <div className="max-w-sm">
          <h1 className="font-bold text-ink text-sm sm:text-base leading-snug">{merchantName}</h1>
          {nmid ? (
            <p className="text-xs font-semibold text-ink-soft mt-0.5">NMID: {nmid}</p>
          ) : null}
        </div>
      </div>

      {/* White bottom sheet */}
      <div className="bg-white p-6 sm:p-7 flex flex-col gap-5">
        <div className="ledger-row p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
              Enter manually in banking app
            </p>
            <p className="font-display font-bold text-2xl sm:text-3xl text-ink tabular-nums-clean mt-0.5">
              {formatCurrency(amount, currencyCode)}
            </p>
            <p className="text-xs font-medium text-ink-soft truncate mt-0.5">
              {profileName} · {debtDescription}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyAmount}
            className="btn-secondary bg-white hover:bg-surface-creamSoft shrink-0 min-h-[42px] px-3.5 text-xs"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-paid-dark" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.1em] text-ink-muted px-1">
            Payment Instructions
          </h2>
          <ol className="flex flex-col gap-2 text-sm text-ink">
            {instructionLines.map((line, i) => (
              <li key={i} className="ledger-row px-4 py-2.5 font-medium text-[13px] leading-relaxed">
                {line}
              </li>
            ))}
          </ol>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <Link href={`/pay/${debtId}/upload?amount=${amount}`} className="btn-primary flex-1">
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Upload Payment Proof</span>
          </Link>
          <a href={qrisImageUrl} download="debtpay-qris.jpg" className="btn-secondary">
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Save QRIS</span>
          </a>
        </div>
      </div>
    </div>
  );
}
