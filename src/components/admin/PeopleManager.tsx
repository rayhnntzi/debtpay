"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Power,
  Trash2,
  X,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface PersonRow {
  id: string;
  full_name: string;
  phone: string | null;
  is_active: boolean;
  debt_count: number;
  original_total: number;
  approved_total: number;
  remaining_total: number;
}

export function PeopleManager({ currencyCode }: { currencyCode: string }) {
  const [people, setPeople] = useState<PersonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PersonRow | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/people", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) setError(json.error || "Failed to load people.");
      else setPeople(json.people || []);
    } catch {
      setError("Network error while loading people.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setFullName("");
    setPhone("");
    setFormOpen(true);
    setNotice(null);
    setError(null);
  };

  const openEdit = (p: PersonRow) => {
    setEditing(p);
    setFullName(p.full_name);
    setPhone(p.phone || "");
    setFormOpen(true);
    setNotice(null);
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        editing ? `/api/admin/people/${editing.id}` : "/api/admin/people",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ full_name: fullName.trim(), phone: phone.trim() || null }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not save person.");
        return;
      }
      setNotice(editing ? "Person updated." : "Person added.");
      setFormOpen(false);
      await load();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p: PersonRow) => {
    setError(null);
    const res = await fetch(`/api/admin/people/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !p.is_active }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Could not update status.");
      return;
    }
    setNotice(`${p.full_name} marked ${p.is_active ? "inactive" : "active"}.`);
    await load();
  };

  const handleDelete = async (p: PersonRow) => {
    const confirmed = window.confirm(
      `Delete ${p.full_name} and all linked debts and payments? This cannot be undone.`
    );
    if (!confirmed) return;
    const res = await fetch(`/api/admin/people/${p.id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Could not delete person.");
      return;
    }
    setNotice(`${p.full_name} deleted.`);
    await load();
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="app-shell-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
            People Management
          </h1>
          <p className="text-sm text-ink-soft mt-1">
            Add, edit, deactivate, or delete borrowers and inspect their live balances.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary shrink-0">
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Person</span>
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
              {editing ? "Edit Person" : "Add New Person"}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close form"
              className="w-9 h-9 rounded-full bg-surface-warm inline-flex items-center justify-center hover:bg-[#E5E5DF]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="person-name" className="text-sm font-bold text-ink">
                Full name
              </label>
              <input
                id="person-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter full name"
                className="input-field"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="person-phone" className="text-sm font-bold text-ink">
                Phone number (private, admin only)
              </label>
              <input
                id="person-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="input-field"
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Person"}
            </button>
          </div>
        </form>
      )}

      <section className="app-shell-card p-5 sm:p-6">
        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm font-semibold text-ink-soft">
            <Loader2 className="w-5 h-5 animate-spin text-ink" aria-hidden="true" />
            <span>Loading people...</span>
          </div>
        ) : people.length === 0 ? (
          <div className="rounded-2xl bg-surface-warm p-8 text-center text-sm text-ink-soft">
            No people added yet. Click <strong>Add Person</strong> above to create your first record.
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {people.map((p) => (
              <li
                key={p.id}
                className="ledger-row p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-ink text-base">{p.full_name}</p>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        p.is_active
                          ? "bg-paid-soft text-paid-deep"
                          : "bg-black/10 text-ink-soft"
                      }`}
                    >
                      {p.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-xs text-ink-soft mt-1">
                    {p.phone ? `${p.phone} · ` : ""}
                    {p.debt_count} {p.debt_count === 1 ? "debt" : "debts"} · Remaining{" "}
                    <strong className="text-ink">
                      {formatCurrency(p.remaining_total, currencyCode)}
                    </strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/debts/${p.id}`}
                    className="btn-secondary bg-white min-h-[40px] px-3.5 text-xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="btn-secondary bg-white min-h-[40px] px-3.5 text-xs"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(p)}
                    className="btn-secondary bg-white min-h-[40px] px-3.5 text-xs"
                  >
                    <Power className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{p.is_active ? "Deactivate" : "Activate"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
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
