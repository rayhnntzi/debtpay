"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  FileText,
  Info,
  Loader2,
  ScanText,
  Share2,
  Smartphone,
  Upload,
} from "lucide-react";
import { CelebrationCard } from "@/components/ui/CelebrationCard";
import { parseReceiptText } from "@/lib/ocr-parser";
import { formatCurrency } from "@/lib/utils";
import {
  ALLOWED_PROOF_EXTENSIONS,
  ALLOWED_PROOF_TYPES,
  MAX_PROOF_SIZE_BYTES,
  type OcrResult,
} from "@/lib/types";

interface ProofUploadFormProps {
  debtId: string;
  profileId: string;
  profileName: string;
  debtDescription: string;
  amount: number;
  currencyCode: string;
  availableToPay: number;
}

export function ProofUploadForm({
  debtId,
  profileId,
  profileName,
  debtDescription,
  amount,
  currencyCode,
  availableToPay,
}: ProofUploadFormProps) {
  const [tab, setTab] = useState<"manual" | "share">("manual");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [successTx, setSuccessTx] = useState<{
    transaction_code: string;
    amount: number;
  } | null>(null);

  const idempotencyKeyRef = useRef<string>("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const validateAndSelectFile = (selected: File | null) => {
    setError(null);
    setOcrResult(null);
    setOcrError(null);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }

    if (!selected) {
      setFile(null);
      return;
    }

    const ext = selected.name.split(".").pop()?.toLowerCase() || "";
    const mimeOk = (ALLOWED_PROOF_TYPES as readonly string[]).includes(selected.type);
    const extOk = (ALLOWED_PROOF_EXTENSIONS as readonly string[]).includes(ext);

    if (!mimeOk && !extOk) {
      setError("Unsupported file format. Please upload JPG, JPEG, PNG, WEBP, or PDF.");
      setFile(null);
      return;
    }

    if (selected.size > MAX_PROOF_SIZE_BYTES) {
      setError("File exceeds the 5 MB limit. Please compress or pick a smaller file.");
      setFile(null);
      return;
    }

    setFile(selected);
    if (selected.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(selected));
    }
  };

  const handleRunOcr = async () => {
    if (!file || !file.type.startsWith("image/")) {
      setOcrError("OCR helper supports receipt images (JPG, PNG, WEBP). PDF proofs can still be submitted directly.");
      return;
    }
    setScanning(true);
    setOcrError(null);
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      const { data } = await worker.recognize(file);
      await worker.terminate();
      const parsed = parseReceiptText(data.text || "", data.confidence ?? null);
      setOcrResult(parsed);
    } catch {
      setOcrError("Could not read text from this image. You can still submit the receipt manually.");
    } finally {
      setScanning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!file) {
      setError("Please select your payment receipt (image or PDF) before submitting.");
      return;
    }

    if (amount <= 0 || amount > availableToPay) {
      setError("This payment amount exceeds the available remaining debt.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("debt_id", debtId);
      formData.append("amount", String(amount));
      formData.append("proof", file);
      formData.append("source_method", "manual");
      formData.append("idempotency_key", idempotencyKeyRef.current);
      if (ocrResult) {
        formData.append("ocr_result", JSON.stringify(ocrResult));
      }

      const res = await fetch("/api/payments/submit", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "Could not submit payment proof. Please try again.");
        return;
      }

      setSuccessTx({
        transaction_code: json.transaction_code,
        amount: json.amount,
      });
    } catch {
      setError("Network error while uploading proof. Please check your connection and retry.");
    } finally {
      setSubmitting(false);
    }
  };

  if (successTx) {
    return (
      <CelebrationCard
        eyebrow="PENDING REVIEW"
        amountLabel={formatCurrency(successTx.amount, currencyCode)}
        subtitle="Your payment proof was stored privately. Save your Transaction ID to check approval status."
        leftMetaLabel="TRANSACTION ID"
        leftMetaValue={successTx.transaction_code}
        rightMetaLabel="STATUS"
        rightMetaValue="PENDING"
        bottomAction={
          <div className="flex flex-col gap-2">
            <Link href={`/status/${successTx.transaction_code}`} className="btn-primary w-full">
              Track Payment Status
            </Link>
            <Link
              href={`/debts/${profileId}`}
              className="btn-secondary w-full bg-white/15 text-white hover:bg-white/25"
            >
              Back to Debt Details
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <div className="app-shell-card p-6 sm:p-8 flex flex-col gap-5">
      <div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
          Upload Payment Proof
        </h1>
        <p className="text-sm text-ink-soft mt-1">
          {profileName} · {debtDescription} ·{" "}
          <strong className="text-ink">{formatCurrency(amount, currencyCode)}</strong>
        </p>
      </div>

      {/* Method tabs matching reference dark active pill */}
      <div className="flex items-center gap-2 bg-surface-warm rounded-full p-1.5" role="tablist" aria-label="Upload method">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "manual"}
          onClick={() => setTab("manual")}
          className={`flex-1 min-h-[42px] px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
            tab === "manual" ? "bg-ink text-white" : "text-ink-soft hover:text-ink"
          }`}
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span>Manual Upload</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "share"}
          onClick={() => setTab("share")}
          className={`flex-1 min-h-[42px] px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
            tab === "share" ? "bg-ink text-white" : "text-ink-soft hover:text-ink"
          }`}
        >
          <Share2 className="w-4 h-4" aria-hidden="true" />
          <span>Share from Bank App</span>
        </button>
      </div>

      {tab === "share" ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-surface-cream p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2.5 text-ink font-bold">
              <Smartphone className="w-5 h-5" aria-hidden="true" />
              <span>Android Web Share Target Workflow</span>
            </div>
            <ol className="list-decimal list-inside text-sm text-ink-soft space-y-2 leading-relaxed">
              <li>Install DebtPay to your home screen using Chrome on Android.</li>
              <li>Complete the QRIS payment in your mobile banking or e-wallet app.</li>
              <li>Tap <strong>Share</strong> on the transaction receipt screen.</li>
              <li>Select <strong>DebtPay</strong> from the Android share sheet (if supported by your app).</li>
              <li>DebtPay opens the proof receiving page to preview and submit as PENDING.</li>
            </ol>
          </div>

          <div className="rounded-2xl bg-surface-warm p-4 flex items-start gap-3 text-sm text-ink-soft">
            <Info className="w-5 h-5 text-ink shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold text-ink">Browser &amp; app limitations</p>
              <p className="mt-1 leading-relaxed">
                Not all mobile banking apps allow sharing receipt files directly, and iOS Safari or desktop browsers do not support installed Web Share Target file receiving. Sharing text alone is shown as initial info and is never accepted as valid payment proof. When Share is unavailable, use Manual Upload.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTab("manual")}
            className="btn-primary w-full"
          >
            Switch to Manual Upload
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="proof-file-input" className="text-sm font-bold text-ink">
              Payment receipt file (JPG, JPEG, PNG, WEBP, PDF, max 5 MB)
            </label>
            <input
              ref={fileInputRef}
              id="proof-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
              onChange={(e) => validateAndSelectFile(e.target.files?.[0] || null)}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[140px] rounded-2xl border-2 border-dashed border-ink/20 bg-surface-warm hover:bg-[#EFEFEA] transition-colors p-5 flex flex-col items-center justify-center text-center gap-2"
            >
              <Upload className="w-7 h-7 text-ink" aria-hidden="true" />
              <span className="font-bold text-sm text-ink">
                {file ? "Choose a different file" : "Tap to choose receipt from gallery or files"}
              </span>
              <span className="text-xs text-ink-soft">
                JPG, JPEG, PNG, WEBP, or PDF up to 5 MB
              </span>
            </button>
          </div>

          {file && (
            <div className="rounded-2xl bg-surface-warm p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-5 h-5 text-ink shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink truncate">{file.name}</p>
                    <p className="text-xs text-ink-soft">
                      {(file.size / 1024).toFixed(0)} KB · {file.type || "Document"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => validateAndSelectFile(null)}
                  className="text-xs font-bold text-rejected hover:underline shrink-0"
                >
                  Remove
                </button>
              </div>

              {previewUrl && (
                <div className="rounded-xl overflow-hidden bg-white border border-black/5 max-h-[340px] flex items-center justify-center">
                  <img
                    src={previewUrl}
                    alt="Selected payment receipt preview"
                    width={480}
                    height={320}
                    className="max-h-[340px] w-auto object-contain"
                  />
                </div>
              )}

              {file.type.startsWith("image/") && (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleRunOcr}
                    disabled={scanning}
                    className="btn-secondary bg-white w-full sm:w-auto self-start"
                  >
                    {scanning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Reading receipt text...</span>
                      </>
                    ) : (
                      <>
                        <ScanText className="w-4 h-4" aria-hidden="true" />
                        <span>Optional: Scan receipt with OCR</span>
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-ink-muted">
                    OCR runs privately in your browser to help the admin review faster. Payments are never auto-approved.
                  </p>
                </div>
              )}

              {ocrError && (
                <p className="text-xs font-semibold text-pending bg-pending-soft rounded-xl px-3 py-2">
                  {ocrError}
                </p>
              )}

              {ocrResult && (
                <div className="rounded-xl bg-white p-3.5 text-xs grid grid-cols-2 gap-2.5 border border-black/5">
                  <div>
                    <span className="text-ink-muted block font-semibold">Detected Amount</span>
                    <span className="font-bold text-ink">
                      {ocrResult.detected_amount
                        ? formatCurrency(ocrResult.detected_amount, currencyCode)
                        : "Not detected"}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted block font-semibold">Date / Time</span>
                    <span className="font-bold text-ink">
                      {[ocrResult.detected_date, ocrResult.detected_time]
                        .filter(Boolean)
                        .join(" ") || "Not detected"}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted block font-semibold">Merchant</span>
                    <span className="font-bold text-ink break-words">
                      {ocrResult.detected_merchant || "Not detected"}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted block font-semibold">Reference</span>
                    <span className="font-bold text-ink break-all">
                      {ocrResult.detected_reference || "Not detected"}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-2xl bg-rejected-soft px-4 py-3 text-sm font-semibold text-rejected flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={submitting || !file} className="btn-primary w-full">
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Submitting Proof...</span>
              </>
            ) : (
              <span>Submit Payment Proof (PENDING)</span>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
