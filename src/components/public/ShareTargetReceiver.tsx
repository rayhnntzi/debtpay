"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Info,
  Loader2,
  ScanText,
  Share2,
  Upload,
} from "lucide-react";
import { clearIncomingShare, readIncomingShare } from "@/lib/share-db";
import { parseReceiptText } from "@/lib/ocr-parser";
import { formatCurrency } from "@/lib/utils";
import {
  ALLOWED_PROOF_EXTENSIONS,
  ALLOWED_PROOF_TYPES,
  MAX_PROOF_SIZE_BYTES,
  type OcrResult,
} from "@/lib/types";

interface DebtOption {
  debt_id: string;
  profile_id: string;
  profile_name: string;
  description: string;
  available_to_pay: number;
  remaining_amount: number;
}

interface ShareTargetReceiverProps {
  debts: DebtOption[];
  currencyCode: string;
  configured: boolean;
  source: string | null;
  ticket: string | null;
  queryTitle: string;
  queryText: string;
  queryError: string | null;
  queryMessage: string | null;
}

export function ShareTargetReceiver({
  debts,
  currencyCode,
  configured,
  source,
  ticket,
  queryTitle,
  queryText,
  queryError,
  queryMessage,
}: ShareTargetReceiverProps) {
  const [loading, setLoading] = useState(
    source === "sw" || source === "sw_text" || (source === "ticket" && Boolean(ticket))
  );
  const [sharedFile, setSharedFile] = useState<File | null>(null);
  const [ticketMeta, setTicketMeta] = useState<{
    fileName: string;
    mime: string;
    size: number;
  } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [sharedTitle, setSharedTitle] = useState(queryTitle);
  const [sharedText, setSharedText] = useState(queryText);
  const [textOnlyNotice, setTextOnlyNotice] = useState(source === "text_only");

  const [selectedDebtId, setSelectedDebtId] = useState(debts[0]?.debt_id || "");
  const [amountInput, setAmountInput] = useState(
    debts[0] ? String(debts[0].available_to_pay) : ""
  );
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(queryMessage || (queryError ? `Share error: ${queryError}` : null));
  const [successTx, setSuccessTx] = useState<{ transaction_code: string; amount: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const idempotencyKeyRef = useRef<string>("");

  useEffect(() => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadShared = async () => {
      if (source === "sw" || source === "sw_text") {
        const incoming = await readIncomingShare();
        if (!active) return;
        if (incoming) {
          setSharedTitle(incoming.title || "");
          setSharedText([incoming.text, incoming.url].filter(Boolean).join("\n"));
          if (incoming.kind === "file" && incoming.buffer) {
            const reconstructed = new File(
              [incoming.buffer],
              incoming.name || "shared-receipt",
              { type: incoming.type || "image/jpeg" }
            );
            setSharedFile(reconstructed);
            if (reconstructed.type.startsWith("image/")) {
              setPreviewUrl(URL.createObjectURL(reconstructed));
            }
          } else {
            setTextOnlyNotice(true);
          }
          await clearIncomingShare();
        }
        setLoading(false);
      } else if (source === "ticket" && ticket) {
        try {
          const res = await fetch(
            `/api/share-target/preview?mode=meta&ticket=${encodeURIComponent(ticket)}`
          );
          const json = await res.json();
          if (!active) return;
          if (!res.ok) {
            setError(json.error || "Shared file expired. Please share again or pick manually.");
          } else {
            setTicketMeta({ fileName: json.fileName, mime: json.mime, size: json.size });
            setSharedTitle(json.title || "");
            setSharedText(json.text || "");
            if (typeof json.mime === "string" && json.mime.startsWith("image/")) {
              setPreviewUrl(
                `/api/share-target/preview?mode=file&ticket=${encodeURIComponent(ticket)}`
              );
            }
          }
        } catch {
          if (active) setError("Could not load shared receipt preview.");
        } finally {
          if (active) setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };
    loadShared();
    return () => {
      active = false;
    };
  }, [source, ticket]);

  const selectedDebt = debts.find((d) => d.debt_id === selectedDebtId) || null;
  const hasValidProof = Boolean(sharedFile || (ticketMeta && ticket));

  const handleManualPick = (picked: File | null) => {
    setError(null);
    setOcrResult(null);
    if (!picked) return;
    const ext = picked.name.split(".").pop()?.toLowerCase() || "";
    const mimeOk = (ALLOWED_PROOF_TYPES as readonly string[]).includes(picked.type);
    const extOk = (ALLOWED_PROOF_EXTENSIONS as readonly string[]).includes(ext);
    if (!mimeOk && !extOk) {
      setError("Unsupported file format. Please choose JPG, JPEG, PNG, WEBP, or PDF.");
      return;
    }
    if (picked.size > MAX_PROOF_SIZE_BYTES) {
      setError("File exceeds the 5 MB limit.");
      return;
    }
    setTicketMeta(null);
    setTextOnlyNotice(false);
    setSharedFile(picked);
    setPreviewUrl(picked.type.startsWith("image/") ? URL.createObjectURL(picked) : null);
  };

  const handleOcr = async () => {
    if (!previewUrl) return;
    setScanning(true);
    setError(null);
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      const { data } = await worker.recognize(sharedFile || previewUrl);
      await worker.terminate();
      const parsed = parseReceiptText(data.text || "", data.confidence ?? null);
      setOcrResult(parsed);
      if (parsed.detected_amount && selectedDebt && parsed.detected_amount <= selectedDebt.available_to_pay) {
        setAmountInput(String(parsed.detected_amount));
      }
    } catch {
      setError("OCR could not read text from this image. You can still enter the amount manually.");
    } finally {
      setScanning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError("Supabase is not configured yet.");
      return;
    }
    if (!hasValidProof) {
      setError("Text-only information is not accepted as valid payment proof. Please attach an image or PDF receipt.");
      return;
    }
    if (!selectedDebt) {
      setError("Please select the person and debt you are paying.");
      return;
    }
    const amt = Number(amountInput.replace(/[^\d]/g, ""));
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Please enter a valid payment amount.");
      return;
    }
    if (amt > selectedDebt.available_to_pay) {
      setError(
        `Amount exceeds available balance (${formatCurrency(
          selectedDebt.available_to_pay,
          currencyCode
        )}).`
      );
      return;
    }

    setSubmitting(true);
    try {
      const sharedNote = [sharedTitle, sharedText].filter(Boolean).join(" | ");
      let res: Response;

      if (sharedFile) {
        const fd = new FormData();
        fd.append("debt_id", selectedDebt.debt_id);
        fd.append("amount", String(amt));
        fd.append("proof", sharedFile);
        fd.append("source_method", "share_target");
        fd.append("shared_note", sharedNote);
        fd.append("idempotency_key", idempotencyKeyRef.current);
        if (ocrResult) fd.append("ocr_result", JSON.stringify(ocrResult));
        res = await fetch("/api/payments/submit", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/share-target/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ticket,
            debt_id: selectedDebt.debt_id,
            amount: amt,
            ocr_result: ocrResult,
            idempotency_key: idempotencyKeyRef.current,
          }),
        });
      }

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not submit shared proof.");
        return;
      }

      setSuccessTx({ transaction_code: json.transaction_code, amount: json.amount });
    } catch {
      setError("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (successTx) {
    return (
      <section className="rounded-[32px] bg-paid text-white p-8 shadow-shell text-center flex flex-col items-center gap-4">
        <span className="w-16 h-16 rounded-full bg-white/20 inline-flex items-center justify-center">
          <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-white/90">
            Status: PENDING VERIFICATION
          </p>
          <h1 className="font-display font-bold text-3xl mt-1">
            {formatCurrency(successTx.amount, currencyCode)}
          </h1>
          <p className="text-sm text-white/95 mt-2">
            Your shared payment proof was saved securely to DebtPay.
          </p>
        </div>
        <div className="rounded-2xl bg-white/15 px-5 py-3 font-mono font-bold tracking-wider">
          {successTx.transaction_code}
        </div>
        <Link href={`/status/${successTx.transaction_code}`} className="btn-primary bg-ink">
          Track Payment Status
        </Link>
      </section>
    );
  }

  return (
    <div className="app-shell-card p-6 sm:p-8 flex flex-col gap-5">
      <div className="flex items-start gap-3">
        <span className="w-11 h-11 rounded-2xl bg-surface-cream text-ink inline-flex items-center justify-center shrink-0">
          <Share2 className="w-6 h-6" aria-hidden="true" />
        </span>
        <div>
          <h1 className="font-display font-bold text-2xl text-ink">
            Receive Shared Payment Proof
          </h1>
          <p className="text-sm text-ink-soft mt-0.5">
            Preview a receipt shared from your banking app or attach one manually below.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl bg-surface-warm p-8 flex flex-col items-center gap-2 text-sm font-semibold text-ink-soft">
          <Loader2 className="w-6 h-6 animate-spin text-ink" aria-hidden="true" />
          <span>Loading shared receipt...</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {(sharedTitle || sharedText) && (
            <div className="rounded-2xl bg-pending-soft p-4 flex items-start gap-3 text-sm">
              <Info className="w-5 h-5 text-pending shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-bold text-pending">
                  {textOnlyNotice
                    ? "Text-only share received (NOT valid payment proof)"
                    : "Initial information shared from source app"}
                </p>
                {sharedTitle ? <p className="font-semibold text-ink mt-1">{sharedTitle}</p> : null}
                {sharedText ? (
                  <p className="text-ink-soft mt-0.5 whitespace-pre-wrap break-words">{sharedText}</p>
                ) : null}
                {textOnlyNotice ? (
                  <p className="text-xs font-semibold text-pending mt-2">
                    Please attach a real receipt screenshot (JPG/PNG/WEBP) or PDF file below to submit a payment.
                  </p>
                ) : null}
              </div>
            </div>
          )}

          {/* Proof Preview or Fallback Picker */}
          {hasValidProof ? (
            <div className="rounded-2xl bg-surface-warm p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-5 h-5 text-ink shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink truncate">
                      {sharedFile?.name || ticketMeta?.fileName}
                    </p>
                    <p className="text-xs text-ink-soft">
                      {Math.round(((sharedFile?.size || ticketMeta?.size || 0) / 1024))} KB ·{" "}
                      {sharedFile?.type || ticketMeta?.mime}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-bold text-paid-dark hover:underline shrink-0"
                >
                  Replace
                </button>
              </div>
              {previewUrl && (
                <div className="rounded-xl bg-white p-2 flex items-center justify-center max-h-[300px] overflow-hidden border border-black/5">
                  <img
                    src={previewUrl}
                    alt="Shared payment receipt preview"
                    width={480}
                    height={300}
                    className="max-h-[280px] w-auto object-contain"
                  />
                </div>
              )}
              {previewUrl && (
                <button
                  type="button"
                  onClick={handleOcr}
                  disabled={scanning}
                  className="btn-secondary bg-white self-start"
                >
                  {scanning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Scanning receipt...</span>
                    </>
                  ) : (
                    <>
                      <ScanText className="w-4 h-4" aria-hidden="true" />
                      <span>Run OCR helper</span>
                    </>
                  )}
                </button>
              )}
              {ocrResult && (
                <p className="text-xs text-ink-soft bg-white rounded-xl px-3 py-2 border border-black/5">
                  OCR detected:{" "}
                  <strong className="text-ink">
                    {ocrResult.detected_amount
                      ? formatCurrency(ocrResult.detected_amount, currencyCode)
                      : "no amount"}
                  </strong>
                  {ocrResult.detected_reference ? ` · Ref ${ocrResult.detected_reference}` : ""}
                  {ocrResult.detected_date ? ` · ${ocrResult.detected_date}` : ""}
                </p>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[130px] rounded-2xl border-2 border-dashed border-ink/20 bg-surface-warm hover:bg-[#EFEFEA] p-5 flex flex-col items-center justify-center text-center gap-2"
            >
              <Upload className="w-7 h-7 text-ink" aria-hidden="true" />
              <span className="font-bold text-sm text-ink">
                No receipt file received yet. Tap to pick manually.
              </span>
              <span className="text-xs text-ink-soft">JPG, JPEG, PNG, WEBP, PDF (max 5 MB)</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
            onChange={(e) => handleManualPick(e.target.files?.[0] || null)}
            className="sr-only"
          />

          {/* Select debt & amount */}
          {debts.length === 0 ? (
            <div className="rounded-2xl bg-surface-warm p-4 text-sm text-ink-soft">
              {configured
                ? "There are currently no active debts with an available balance to pay."
                : "Connect Supabase environment variables to load debt options."}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="share-debt-select" className="text-sm font-bold text-ink">
                  Select person &amp; debt
                </label>
                <select
                  id="share-debt-select"
                  value={selectedDebtId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedDebtId(nextId);
                    const found = debts.find((d) => d.debt_id === nextId);
                    if (found) setAmountInput(String(found.available_to_pay));
                  }}
                  className="input-field"
                >
                  {debts.map((d) => (
                    <option key={d.debt_id} value={d.debt_id}>
                      {d.profile_name} ({d.description}) · {formatCurrency(d.available_to_pay, currencyCode)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="share-amount" className="text-sm font-bold text-ink">
                  Payment amount ({currencyCode})
                </label>
                <input
                  id="share-amount"
                  type="text"
                  inputMode="numeric"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value.replace(/[^\d]/g, ""))}
                  placeholder="Enter exact amount paid"
                  className="input-field font-display text-lg"
                />
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-2xl bg-rejected-soft px-4 py-3 text-sm font-semibold text-rejected flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !hasValidProof || debts.length === 0}
            className="btn-primary w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Saving Proof...</span>
              </>
            ) : (
              <span>Confirm &amp; Submit as PENDING</span>
            )}
          </button>

          <p className="text-xs text-ink-muted leading-relaxed">
            Compatibility note: Web Share Target works on installed Android PWAs when the mobile banking app supports sharing receipt files. Some banking apps restrict sharing or only send text. Manual upload always works on every device.
          </p>
        </form>
      )}
    </div>
  );
}
