"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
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

export function DebtsManager({ currencyCode }: { currencyCode: string }) {
  const [debts, setDebts] = useState<DebtRow[]>([]);
  const [profiles, setProfiles] = useState<ProfileOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DebtRow | null>(null);
  const [profileId, setProfileId] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);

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
    setFormOpen(true);
    setError(null);
    setNotice(null);
  };

  const openEdit = (d: DebtRow) => {
    setEditing(d);
    setProfileId(d.profile_id);
    setDescription(d.description);
    setAmount(String(d.original_amount));
    setDueDate(d.due_date || "");
    setFormOpen(true);
    setError(null);
    setNotice(null);
  };

  const handleSave = async (e: React.FormEvent) => {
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
      setFormOpen(false);
      await load();
    } catch {
      setError("Network error while saving debt.");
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

  return (
    <div className="flex flex-col gap-4">
      <section className="app-shell-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
            Debt Management
          </h1>
          <p className="text-sm text-ink-soft mt-1">
            Create debts, assign multiple entries per person, and edit amounts safely.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={profiles.length === 0}
          className="btn-primary shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Debt</span>
        </button>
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

      {formOpen && (
        <form onSubmit={handleSave} className="app-shell-card p-6 flex flex-col gap-4 border-2 border-ink/10">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-ink">
              {editing ? "Edit Debt" : "Create New Debt"}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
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
                placeholder="Example: Invoice #04 or Chiropractic session"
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
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Debt"}
            </button>
          </div>
        </form>
      )}

      <section className="app-shell-card p-5 sm:p-6">
        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm font-semibold text-ink-soft">
            <Loader2 className="w-5 h-5 animate-spin text-ink" aria-hidden="true" />
            <span>Loading debts...</span>
          </div>
        ) : profiles.length === 0 ? (
          <div className="rounded-2xl bg-surface-warm p-8 text-center text-sm text-ink-soft flex flex-col items-center gap-3">
            <p>Add a person first before assigning debts.</p>
            <Link href="/admin/people" className="btn-primary">
              Go to People
            </Link>
          </div>
        ) : debts.length === 0 ? (
          <div className="rounded-2xl bg-surface-warm p-8 text-center text-sm text-ink-soft">
            No debts created yet. Click <strong>Add Debt</strong> to record one.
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
