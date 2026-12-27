"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Download,
  FileSpreadsheet,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { parseSplitBillCsv, type ParsedSplitDebt } from "@/lib/split-bill-csv";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type { DebtStatus } from "@/lib/types";

interface DebtRow {
  id: string;
  profile_id: string;
  profile_name: string;
  description: string;
  original_amount: number;
  approved_amount: number;
  pending_amount: number;
  remaining_amount: number;
  due_date: string | null;
  status: DebtStatus;
}

interface ProfileOption {
  id: string;
  full_name: string;
  is_active: boolean;
}

type ActivePanel = "none" | "single" | "bulk" | "csv";
type SplitMode = "equal" | "fixed" | "custom";

export function DebtsManager({ currencyCode }: { currencyCode: string }) {
  const [debts, setDebts] = useState<DebtRow[]>([]);
  const [profiles, setProfiles] = useState<ProfileOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [panel, setPanel] = useState<ActivePanel>("none");
  const [saving, setSaving] = useState(false);

  // Single debt state
  const [editing, setEditing] = useState<DebtRow | null>(null);
  const [profileId, setProfileId] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");

  // Bulk split bill state
  const [bulkDesc, setBulkDesc] = useState("");
  const [bulkDue, setBulkDue] = useState("");
  const [bulkMode, setBulkMode] = useState<SplitMode>("equal");
  const [bulkAmount, setBulkAmount] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});

  // CSV spreadsheet import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvPreview, setCsvPreview] = useState<ParsedSplitDebt[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [autoCreateMembers, setAutoCreateMembers] = useState(true);

  const activeProfiles = useMemo(
    () => profiles.filter((p) => p.is_active),
    [profiles]
  );

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/debts", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load debts.");
      } else {
        setDebts(json.debts || []);
        const list = (json.profiles || []) as ProfileOption[];
        setProfiles(list);
        if (!profileId && list[0]) setProfileId(list[0].id);
      }
    } catch {
      setError("Network error while loading debts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditing(null);
    setProfileId(profiles[0]?.id || "");
    setDescription("");
    setAmount("");
    setDueDate("");
    setPanel("single");
    setError(null);
    setNotice(null);
  };

  const openBulk = () => {
    setEditing(null);
    setBulkDesc("");
    setBulkDue("");
    setBulkMode("equal");
    setBulkAmount("");
    setSelectedIds(activeProfiles.map((p) => p.id));
    setCustomAmounts({});
    setPanel("bulk");
    setError(null);
    setNotice(null);
  };

  const openCsv = () => {
    setEditing(null);
    setCsvFileName(null);
    setCsvPreview([]);
    setCsvErrors([]);
    setPanel("csv");
    setError(null);
    setNotice(null);
  };

  const openEdit = (d: DebtRow) => {
    setEditing(d);
    setProfileId(d.profile_id);
    setDescription(d.description);
    setAmount(String(d.original_amount));
    setDueDate(d.due_date || "");
    setPanel("single");
    setError(null);
    setNotice(null);
  };

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const bulkComputed = useMemo(() => {
    const numAmt = Number(bulkAmount.replace(/[^\d]/g, "")) || 0;
    const count = selectedIds.length;
    if (count === 0) return [];

    if (bulkMode === "equal") {
      const base = Math.floor(numAmt / count);
      const rem = numAmt - base * count;
      return selectedIds.map((id, idx) => ({
        profile_id: id,
        amount: base + (idx < rem ? 1 : 0),
      }));
    }
    if (bulkMode === "fixed") {
      return selectedIds.map((id) => ({
        profile_id: id,
        amount: numAmt,
      }));
    }
    return selectedIds.map((id) => ({
      profile_id: id,
      amount: Number((customAmounts[id] || "").replace(/[^\d]/g, "")) || 0,
    }));
  }, [selectedIds, bulkMode, bulkAmount, customAmounts]);

  const bulkTotal = useMemo(
    () => bulkComputed.reduce((sum, r) => sum + r.amount, 0),
    [bulkComputed]
  );

  const handleSaveSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload = editing
        ? {
            description: description.trim(),
            original_amount: Number(amount),
            due_date: dueDate || null,
          }
        : {
            profile_id: profileId,
            description: description.trim(),
            original_amount: Number(amount),
            due_date: dueDate || null,
          };

      const res = await fetch(
        editing ? `/api/admin/debts/${editing.id}` : "/api/admin/debts",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not save debt.");
        return;
      }
      setNotice(editing ? "Debt updated." : "Debt created.");
      setPanel("none");
      await load();
    } catch {
      setError("Network error while saving debt.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBulk = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (bulkDesc.trim().length < 2) {
      setError("Enter a bill description.");
      return;
    }
    if (selectedIds.length === 0) {
      setError("Select at least one member to charge.");
      return;
    }

    const validItems = bulkComputed
      .filter((r) => r.amount > 0)
      .map((r) => ({
        profile_id: r.profile_id,
        description: bulkDesc.trim(),
        original_amount: r.amount,
        due_date: bulkDue || null,
      }));

    if (validItems.length === 0) {
      setError("Enter an amount greater than 0 for selected members.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/debts/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: validItems, auto_create_members: false }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not create split bill debts.");
        return;
      }
      setNotice(
        `Created ${json.created_debts_count} debt entries (${formatCurrency(bulkTotal, currencyCode)} total).`
      );
      setPanel("none");
      await load();
    } catch {
      setError("Network error while saving split bill.");
    } finally {
      setSaving(false);
    }
  };

  const handleCsvFile = async (file: File | null) => {
    setError(null);
    setCsvPreview([]);
    setCsvErrors([]);
    if (!file) {
      setCsvFileName(null);
      return;
    }
    setCsvFileName(file.name);
    const text = await file.text();
    const parsed = parseSplitBillCsv(
      text,
      activeProfiles.map((p) => p.full_name)
    );
    setCsvPreview(parsed.items);
    setCsvErrors(parsed.errors);
  };

  const handleImportCsv = async () => {
    if (csvPreview.length === 0) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/debts/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: csvPreview,
          auto_create_members: autoCreateMembers,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "CSV import failed.");
        return;
      }
      const extraMembers =
        json.created_members_count > 0
          ? ` and created ${json.created_members_count} new member(s)`
          : "";
      setNotice(
        `Imported ${json.created_debts_count} debt entries from CSV${extraMembers}.`
      );
      setPanel("none");
      await load();
    } catch {
      setError("Network error while importing CSV.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (d: DebtRow) => {
    const confirmed = window.confirm(
      `Delete debt "${d.description}" for ${d.profile_name}?`
    );
    if (!confirmed) return;
    const res = await fetch(`/api/admin/debts/${d.id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Could not delete debt.");
      return;
    }
    setNotice("Debt deleted.");
    await load();
  };

  const csvTotal = csvPreview.reduce((sum, r) => sum + r.original_amount, 0);

  return (
    <div className="flex flex-col gap-4">
      <section className="app-shell-card p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
              Debt Management
            </h1>
            <p className="text-sm text-ink-soft mt-1">
              Add individual debts, split a bill across selected members, or upload a filled CSV spreadsheet template.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openBulk}
            disabled={activeProfiles.length === 0}
            className="btn-primary min-h-[44px] px-5 text-xs"
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>Bulk Split Bill</span>
          </button>
          <button
            type="button"
            onClick={openCsv}
            className="btn-secondary bg-surface-cream hover:bg-[#DFE0B5] text-ink min-h-[44px] px-5 text-xs"
          >
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            <span>Import CSV Template</span>
          </button>
          <a
            href="/api/admin/debts/template"
            download="debtpay-split-bill-template.csv"
            className="btn-secondary min-h-[44px] px-4 text-xs"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download Template</span>
          </a>
          <button
            type="button"
            onClick={openCreate}
            disabled={profiles.length === 0}
            className="btn-secondary min-h-[44px] px-4 text-xs"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Single Debt</span>
          </button>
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

      {/* PANEL 1: BULK SPLIT BILL */}
      {panel === "bulk" && (
        <form onSubmit={handleSaveBulk} className="app-shell-card p-6 flex flex-col gap-5 border-2 border-ink/10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-xl text-ink">
                Bulk Split Bill
              </h2>
              <p className="text-xs text-ink-soft">
                Choose the members to charge and split equally, apply a fixed amount each, or customize per person.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPanel("none")}
              aria-label="Close bulk form"
              className="w-9 h-9 rounded-full bg-surface-warm inline-flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="bulk-desc" className="text-sm font-bold text-ink">
                Bill description
              </label>
              <input
                id="bulk-desc"
                type="text"
                required
                value={bulkDesc}
                onChange={(e) => setBulkDesc(e.target.value)}
                placeholder="Example: Shared Dinner at Ramen House"
                className="input-field"
              />
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-sm font-bold text-ink">Split mode</span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "equal", label: "Split Equally" },
                    { id: "fixed", label: "Same Amount Each" },
                    { id: "custom", label: "Custom Per Member" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setBulkMode(mode.id)}
                    className={`min-h-[40px] px-4 rounded-full text-xs font-bold transition-colors ${
                      bulkMode === mode.id
                        ? "bg-ink text-white"
                        : "bg-surface-warm text-ink-soft hover:bg-[#EAEAE5]"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {bulkMode !== "custom" && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="bulk-amount" className="text-sm font-bold text-ink">
                  {bulkMode === "equal"
                    ? `Total bill amount (${currencyCode})`
                    : `Amount per member (${currencyCode})`}
                </label>
                <input
                  id="bulk-amount"
                  type="text"
                  inputMode="numeric"
                  required
                  value={bulkAmount}
                  onChange={(e) => setBulkAmount(e.target.value.replace(/[^\d]/g, ""))}
                  placeholder="150000"
                  className="input-field font-display text-xl"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bulk-due" className="text-sm font-bold text-ink">
                Due date (optional)
              </label>
              <input
                id="bulk-due"
                type="date"
                value={bulkDue}
                onChange={(e) => setBulkDue(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-ink">
                Select members ({selectedIds.length} / {activeProfiles.length})
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedIds(activeProfiles.map((p) => p.id))}
                  className="text-xs font-bold text-paid-dark hover:underline"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-xs font-bold text-ink-muted hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeProfiles.map((member) => {
                const checked = selectedIds.includes(member.id);
                const share = bulkComputed.find((r) => r.profile_id === member.id)?.amount || 0;
                return (
                  <div
                    key={member.id}
                    className={`rounded-2xl p-3 flex items-center justify-between gap-3 transition-colors border-2 ${
                      checked
                        ? "bg-surface-creamSoft border-surface-creamBorder"
                        : "bg-surface-warm border-transparent"
                    }`}
                  >
                    <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(member.id)}
                        className="sr-only"
                      />
                      <span
                        className={`w-6 h-6 rounded-lg inline-flex items-center justify-center shrink-0 ${
                          checked ? "bg-ink text-white" : "bg-white border border-black/15"
                        }`}
                        aria-hidden="true"
                      >
                        {checked ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : null}
                      </span>
                      <span className="font-bold text-sm text-ink truncate">
                        {member.full_name}
                      </span>
                    </label>

                    {checked && bulkMode === "custom" ? (
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={`Amount for ${member.full_name}`}
                        value={customAmounts[member.id] || ""}
                        onChange={(e) =>
                          setCustomAmounts((prev) => ({
                            ...prev,
                            [member.id]: e.target.value.replace(/[^\d]/g, ""),
                          }))
                        }
                        placeholder="0"
                        className="w-28 min-h-[38px] px-3 rounded-xl bg-white border border-black/15 font-display font-bold text-sm text-right"
                      />
                    ) : checked ? (
                      <span className="font-display font-bold text-sm text-ink shrink-0 tabular-nums-clean">
                        {formatCurrency(share, currencyCode)}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-surface-warm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase text-ink-muted">
                Summary ({selectedIds.length} members)
              </p>
              <p className="font-display font-bold text-2xl text-ink tabular-nums-clean">
                {formatCurrency(bulkTotal, currencyCode)}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPanel("none")} className="btn-secondary bg-white">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || selectedIds.length === 0 || bulkTotal <= 0}
                className="btn-primary"
              >
                {saving ? "Creating..." : "Create Split Bill"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* PANEL 2: CSV SPREADSHEET TEMPLATE IMPORT */}
      {panel === "csv" && (
        <div className="app-shell-card p-6 flex flex-col gap-5 border-2 border-ink/10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-xl text-ink">
                Import Split Bill Spreadsheet (CSV)
              </h2>
              <p className="text-xs text-ink-soft mt-0.5">
                Download the template, fill it in Excel or Google Sheets, save as CSV, and upload it here to auto-split into the debt list.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPanel("none")}
              aria-label="Close CSV import panel"
              className="w-9 h-9 rounded-full bg-surface-warm inline-flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="rounded-2xl bg-surface-cream p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="text-ink leading-relaxed">
              <p className="font-bold">Supported columns:</p>
              <code className="font-mono font-semibold bg-white px-1.5 py-0.5 rounded mt-1 inline-block">
                description,amount,due_date,split_with
              </code>
              <p className="text-ink-soft mt-1">
                Put comma-separated names in <strong>split_with</strong> (e.g. <code>&quot;Budi Santoso, Siti Rahma&quot;</code>) to auto-split equally, or type <strong>ALL</strong> to split across all active members.
              </p>
            </div>
            <a
              href="/api/admin/debts/template"
              download="debtpay-split-bill-template.csv"
              className="btn-secondary bg-white shrink-0 min-h-[40px] text-xs"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Template</span>
            </a>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => handleCsvFile(e.target.files?.[0] || null)}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[110px] rounded-2xl border-2 border-dashed border-ink/20 bg-surface-warm hover:bg-[#EFEFEA] transition-colors p-5 flex flex-col items-center justify-center text-center gap-1.5"
          >
            <Upload className="w-6 h-6 text-ink" aria-hidden="true" />
            <span className="font-bold text-sm text-ink">
              {csvFileName ? `Selected: ${csvFileName} (click to replace)` : "Tap to upload filled CSV template"}
            </span>
            <span className="text-xs text-ink-muted">Accepts comma (,) or semicolon (;) CSV files</span>
          </button>

          <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={autoCreateMembers}
              onChange={(e) => setAutoCreateMembers(e.target.checked)}
              className="w-4 h-4 accent-ink"
            />
            <span>Automatically create new member profiles if a name is not in the list yet</span>
          </label>

          {csvErrors.length > 0 && (
            <div className="rounded-2xl bg-pending-soft p-4 text-xs text-pending flex flex-col gap-1">
              <p className="font-bold">Some rows were skipped:</p>
              {csvErrors.map((msg, i) => (
                <p key={i}>• {msg}</p>
              ))}
            </div>
          )}

          {csvPreview.length > 0 && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-ink">
                  Preview ({csvPreview.length} entries · {formatCurrency(csvTotal, currencyCode)} total)
                </p>
              </div>
              <div className="max-h-[260px] overflow-y-auto rounded-2xl bg-surface-warm p-3 flex flex-col gap-1.5">
                {csvPreview.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-white px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-ink">{item.member_name}</span>
                      <span className="text-ink-muted"> · {item.description}</span>
                      {item.due_date ? (
                        <span className="text-ink-muted"> · Due {item.due_date}</span>
                      ) : null}
                    </div>
                    <span className="font-display font-bold text-sm text-ink shrink-0 tabular-nums-clean">
                      {formatCurrency(item.original_amount, currencyCode)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setPanel("none")} className="btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleImportCsv}
              disabled={saving || csvPreview.length === 0}
              className="btn-primary"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Importing...</span>
                </>
              ) : (
                <span>Import {csvPreview.length} Entries</span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* PANEL 3: SINGLE DEBT CREATE / EDIT */}
      {panel === "single" && (
        <form onSubmit={handleSaveSingle} className="app-shell-card p-6 flex flex-col gap-4 border-2 border-ink/10">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-ink">
              {editing ? "Edit Debt" : "Add Single Debt"}
            </h2>
            <button
              type="button"
              onClick={() => setPanel("none")}
              aria-label="Close debt form"
              className="w-9 h-9 rounded-full bg-surface-warm inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!editing && (
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor="debt-person" className="text-sm font-bold text-ink">
                  Person
                </label>
                <select
                  id="debt-person"
                  required
                  value={profileId}
                  onChange={(e) => setProfileId(e.target.value)}
                  className="input-field"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name} {p.is_active ? "" : "(Inactive)"}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="debt-desc" className="text-sm font-bold text-ink">
                Description
              </label>
              <input
                id="debt-desc"
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Example: Invoice #04 or Shared Dinner"
                className="input-field"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="debt-amount" className="text-sm font-bold text-ink">
                Original amount ({currencyCode})
              </label>
              <input
                id="debt-amount"
                type="text"
                inputMode="numeric"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
                placeholder="500000"
                className="input-field font-display text-lg"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="debt-due" className="text-sm font-bold text-ink">
                Due date (optional)
              </label>
              <input
                id="debt-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setPanel("none")} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Debt"}
            </button>
          </div>
        </form>
      )}

      {/* Existing Debt List */}
      <section className="app-shell-card p-5 sm:p-6">
        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm font-semibold text-ink-soft">
            <Loader2 className="w-5 h-5 animate-spin text-ink" aria-hidden="true" />
            <span>Loading debts...</span>
          </div>
        ) : profiles.length === 0 ? (
          <div className="rounded-2xl bg-surface-warm p-8 text-center text-sm text-ink-soft flex flex-col items-center gap-3">
            <p>Add a person first (or use Import CSV Template with auto-create enabled).</p>
            <Link href="/admin/people" className="btn-primary">
              Go to People
            </Link>
          </div>
        ) : debts.length === 0 ? (
          <div className="rounded-2xl bg-surface-warm p-8 text-center text-sm text-ink-soft">
            No debts created yet. Click <strong>Bulk Split Bill</strong> or <strong>Import CSV Template</strong> above.
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {debts.map((d) => (
              <li
                key={d.id}
                className="ledger-row p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-ink">{d.description}</p>
                    <StatusBadge status={d.status} />
                  </div>
                  <p className="text-xs text-ink-soft mt-1">
                    {d.profile_name} · Original {formatCurrency(d.original_amount, currencyCode)} ·
                    Approved {formatCurrency(d.approved_amount, currencyCode)}
                    {d.pending_amount > 0
                      ? ` · Pending ${formatCurrency(d.pending_amount, currencyCode)}`
                      : ""}
                    {d.due_date ? ` · Due ${formatShortDate(d.due_date)}` : ""}
                  </p>
                </div>
                <div className="flex items-center justify-between lg:justify-end gap-3">
                  <div className="lg:text-right mr-1">
                    <p className="text-[11px] font-bold uppercase text-ink-muted">Remaining</p>
                    <p className="font-display font-bold text-lg text-ink">
                      {formatCurrency(d.remaining_amount, currencyCode)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(d)}
                    className="btn-secondary bg-white min-h-[40px] px-3.5 text-xs"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(d)}
                    disabled={d.approved_amount > 0}
                    title={
                      d.approved_amount > 0
                        ? "Cannot delete a debt with approved payments"
                        : "Delete debt"
                    }
                    className="btn-danger min-h-[40px] px-3.5 text-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
