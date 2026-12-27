"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileText,
  History,
  Loader2,
  ScanText,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { AdminPaymentRecord } from "@/lib/types";

export function PaymentsVerifier({ initialStatus = "PENDING" }: { initialStatus?: string }) {
  const [statusTab, setStatusTab] = useState<string>(initialStatus);
  const [payments, setPayments] = useState<AdminPaymentRecord[]>([]);
  const [currencyCode, setCurrencyCode] = useState("IDR");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selected, setSelected] = useState<AdminPaymentRecord | null>(null);
  const [proofSignedUrl, setProofSignedUrl] = useState<string | null>(null);
  const [proofLoading, setProofLoading] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);

  const load = async (filterStatus: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/payments?status=${encodeURIComponent(filterStatus)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load payments.");
      } else {
        setPayments(json.payments || []);
        setCurrencyCode(json.currency_code || "IDR");
      }
    } catch {
      setError("Network error while loading payments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(statusTab);
  }, [statusTab]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selected && !dialog.open) {
      dialog.showModal();
    } else if (!selected && dialog.open) {
      dialog.close();
    }
  }, [selected]);

  const handleDialogPointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const r = dialog.getBoundingClientRect();
    pressedOutsideRef.current =
      e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const handleDialogPointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || !pressedOutsideRef.current) return;
    const r = dialog.getBoundingClientRect();
    const outside =
      e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (outside) closeModal();
  };

  const openInspector = async (p: AdminPaymentRecord) => {
    setSelected(p);
    setShowRejectBox(false);
    setRejectNote("");
    setProofSignedUrl(null);
    setProofError(null);
    setProofLoading(true);
    try {
      const res = await fetch(`/api/admin/payments/${p.id}/proof`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) setProofError(json.error || "Unable to fetch private proof.");
      else setProofSignedUrl(json.signed_url);
    } catch {
      setProofError("Network error loading signed proof URL.");
    } finally {
      setProofLoading(false);
    }
  };

  const closeModal = () => {
    setSelected(null);
    setProofSignedUrl(null);
    setShowRejectBox(false);
    setRejectNote("");
  };

  const handleApprove = async () => {
    if (!selected) return;
    setActionBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/payments/${selected.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Approval failed.");
        return;
      }
      setNotice(`Approved ${selected.transaction_code}. Remaining debt updated automatically.`);
      closeModal();
      await load(statusTab);
    } catch {
      setError("Network error while approving payment.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeletePayment = async (p: AdminPaymentRecord) => {
    const confirmed = window.confirm(
      `Delete payment record ${p.transaction_code} for ${p.profile_name} (${formatCurrency(p.amount, currencyCode)})? This cannot be undone.`
    );
    if (!confirmed) return;
    setActionBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/payments/${p.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Could not delete payment record.");
        return;
      }
      setNotice(`Deleted payment ${p.transaction_code}.`);
      if (selected?.id === p.id) closeModal();
      await load(statusTab);
    } catch {
      setError("Network error while deleting payment.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setActionBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/payments/${selected.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rejection_note: rejectNote.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Rejection failed.");
        return;
      }
      setNotice(`Rejected ${selected.transaction_code}. Remaining debt was kept unchanged.`);
      closeModal();
      await load(statusTab);
    } catch {
      setError("Network error while rejecting payment.");
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="app-shell-card p-6 flex flex-col gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
            Payment Verification
          </h1>
          <p className="text-sm text-ink-soft mt-1">
            Inspect private receipt proofs and optional OCR findings before approving or rejecting. OCR never auto-approves payments.
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter payments">
          {["PENDING", "APPROVED", "REJECTED", "ALL"].map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={statusTab === tab}
              onClick={() => setStatusTab(tab)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-bold transition-colors ${
                statusTab === tab
                  ? "bg-ink text-white"
                  : "bg-surface-warm text-ink-soft hover:bg-[#EAEAE5]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-2xl bg-rejected-soft px-4 py-3 text-sm font-semibold text-rejected flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-2xl bg-paid-soft px-4 py-3 text-sm font-semibold text-paid-deep">
          {notice}
        </div>
      )}

      <section className="app-shell-card p-5 sm:p-6">
        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm font-semibold text-ink-soft">
            <Loader2 className="w-5 h-5 animate-spin text-ink" aria-hidden="true" />
            <span>Loading transactions...</span>
          </div>
        ) : payments.length === 0 ? (
          <div className="rounded-2xl bg-surface-warm p-8 text-center text-sm text-ink-soft">
            No {statusTab === "ALL" ? "" : statusTab.toLowerCase()} payments found.
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {payments.map((p) => (
              <li
                key={p.id}
                className="ledger-row p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-ink">{p.profile_name}</p>
                    <StatusBadge status={p.status} />
                    {p.ocr_result?.detected_amount ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-cream text-[11px] font-bold text-ink">
                        <ScanText className="w-3 h-3" aria-hidden="true" />
                        OCR: {formatCurrency(p.ocr_result.detected_amount, currencyCode)}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-ink-soft mt-1">
                    {p.transaction_code} · {p.debt_description} · {formatDateTime(p.created_at)}
                  </p>
                  {p.status === "REJECTED" && p.rejection_note ? (
                    <p className="text-xs font-semibold text-rejected mt-1">
                      Rejection note: {p.rejection_note}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <p className="font-display font-bold text-xl text-ink">
                    {formatCurrency(p.amount, currencyCode)}
                  </p>
                  <button
                    type="button"
                    onClick={() => openInspector(p)}
                    className="btn-primary min-h-[40px] px-4 text-xs"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>{p.status === "PENDING" ? "Verify" : "Inspect"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePayment(p)}
                    disabled={actionBusy}
                    aria-label={`Delete payment ${p.transaction_code}`}
                    className="btn-danger min-h-[40px] px-3 text-xs"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Native top-layer modal dialog (Modern Web Guidance: dialog) */}
      <dialog
        ref={dialogRef}
        aria-labelledby="verify-dialog-title"
        onClose={() => {
          setSelected(null);
          setProofSignedUrl(null);
          setShowRejectBox(false);
          setRejectNote("");
        }}
        onPointerDown={handleDialogPointerDown}
        onPointerUp={handleDialogPointerUp}
        {...({ closedby: "any" } as Record<string, string>)}
      >
        {selected ? (
          <div className="bg-surface rounded-[30px] shadow-shell w-full max-w-[920px] max-h-[90dvh] overflow-y-auto p-5 sm:p-7 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 id="verify-dialog-title" className="font-display font-bold text-2xl text-ink">
                    {selected.profile_name}
                  </h1>
                  <StatusBadge status={selected.status} />
                </div>
                <p className="text-xs font-mono text-ink-soft mt-0.5">
                  {selected.transaction_code} · {selected.debt_description}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close verification dialog"
                className="icon-circle-btn"
              >
                <X className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Left: Private signed proof */}
              <div className="rounded-2xl bg-surface-warm p-4 flex flex-col gap-3">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Payment Proof ({selected.proof_type})
                </p>
                {proofLoading ? (
                  <div className="min-h-[260px] flex items-center justify-center gap-2 text-sm text-ink-soft">
                    <Loader2 className="w-5 h-5 animate-spin text-ink" aria-hidden="true" />
                    <span>Generating short-lived signed URL...</span>
                  </div>
                ) : proofError ? (
                  <p className="text-sm font-semibold text-rejected">{proofError}</p>
                ) : proofSignedUrl ? (
                  selected.proof_type === "application/pdf" ? (
                    <div className="flex flex-col gap-3 items-center justify-center min-h-[240px] bg-white rounded-xl p-5 text-center">
                      <FileText className="w-10 h-10 text-ink" aria-hidden="true" />
                      <p className="text-sm font-semibold text-ink">PDF Payment Receipt</p>
                      <a
                        href={proofSignedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary min-h-[40px] text-xs"
                      >
                        Open PDF in New Tab
                      </a>
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl p-2 flex items-center justify-center max-h-[420px] overflow-hidden">
                      <img
                        src={proofSignedUrl}
                        alt={`Payment proof for ${selected.transaction_code}`}
                        width={520}
                        height={400}
                        className="max-h-[400px] w-auto object-contain"
                      />
                    </div>
                  )
                ) : null}
              </div>

              {/* Right: Metadata, OCR helper, Audit log, Actions */}
              <div className="flex flex-col gap-4">
                <div className="rounded-2xl bg-surface-cream p-4">
                  <p className="text-[11px] font-bold uppercase text-ink-soft">Submitted Amount</p>
                  <p className="font-display font-bold text-3xl text-ink mt-0.5">
                    {formatCurrency(selected.amount, currencyCode)}
                  </p>
                  <p className="text-xs text-ink-soft mt-1">
                    Source: {selected.source_method === "share_target" ? "Web Share Target" : "Manual Upload"} · {formatDateTime(selected.created_at)}
                  </p>
                </div>

                {selected.shared_note ? (
                  <div className="rounded-2xl bg-surface-warm p-3.5 text-xs">
                    <p className="font-bold text-ink">Shared Text Note</p>
                    <p className="text-ink-soft mt-1 break-words">{selected.shared_note}</p>
                  </div>
                ) : null}

                <div className="rounded-2xl bg-surface-warm p-4 flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-soft">
                    <ScanText className="w-4 h-4" aria-hidden="true" />
                    <span>OCR Helper Output (Advisory Only)</span>
                  </div>
                  {selected.ocr_result ? (
                    <dl className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <dt className="text-ink-muted font-semibold">Amount</dt>
                        <dd className="font-bold text-ink">
                          {selected.ocr_result.detected_amount
                            ? formatCurrency(selected.ocr_result.detected_amount, currencyCode)
                            : "Not found"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted font-semibold">Date / Time</dt>
                        <dd className="font-bold text-ink">
                          {[selected.ocr_result.detected_date, selected.ocr_result.detected_time]
                            .filter(Boolean)
                            .join(" ") || "Not found"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted font-semibold">Merchant</dt>
                        <dd className="font-bold text-ink break-words">
                          {selected.ocr_result.detected_merchant || "Not found"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted font-semibold">Reference</dt>
                        <dd className="font-bold text-ink break-all">
                          {selected.ocr_result.detected_reference || "Not found"}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="text-xs text-ink-soft">
                      No OCR scan was attached to this submission. Verify directly against the receipt image and your bank statement.
                    </p>
                  )}
                </div>

                {selected.status === "PENDING" && !showRejectBox && (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={handleApprove}
                      disabled={actionBusy}
                      className="btn-paid flex-1"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>{actionBusy ? "Approving..." : "Approve Payment"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(true)}
                      disabled={actionBusy}
                      className="btn-danger flex-1"
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Reject</span>
                    </button>
                  </div>
                )}

                {selected.status === "PENDING" && showRejectBox && (
                  <form onSubmit={handleReject} className="rounded-2xl bg-rejected-soft p-4 flex flex-col gap-3">
                    <label htmlFor="reject-reason" className="text-sm font-bold text-rejected">
                      Reason for rejection (shown to user)
                    </label>
                    <textarea
                      id="reject-reason"
                      required
                      rows={3}
                      value={rejectNote}
                      onChange={(e) => setRejectNote(e.target.value)}
                      placeholder="Example: Receipt amount does not match or image is blurry."
                      className="input-field py-3 bg-white min-h-[84px]"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setShowRejectBox(false)}
                        className="btn-secondary bg-white min-h-[40px] text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={actionBusy}
                        className="btn-danger bg-rejected text-white hover:bg-[#A62821] min-h-[40px] text-xs"
                      >
                        {actionBusy ? "Rejecting..." : "Confirm Rejection"}
                      </button>
                    </div>
                  </form>
                )}

                {selected.logs && selected.logs.length > 0 && (
                  <div className="rounded-2xl bg-surface-warm p-4 flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-soft">
                      <History className="w-4 h-4" aria-hidden="true" />
                      <span>Audit Trail</span>
                    </div>
                    <ul className="space-y-1.5 text-xs">
                      {selected.logs.map((log) => (
                        <li key={log.id} className="text-ink-soft">
                          <strong className="text-ink">{log.action}</strong> · {formatDateTime(log.created_at)}
                          {log.notes ? `: ${log.notes}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
