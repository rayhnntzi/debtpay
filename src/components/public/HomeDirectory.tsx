"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Eye,
  Search,
  Wallet,
  X,
} from "lucide-react";
import {
  CuteAnimalAvatar,
  CuteChick,
  CuteHippo,
  CuteStarMascot,
  CuteSunBadge,
} from "@/components/ui/CuteMascots";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { InstallAppButton } from "@/components/ui/PwaManager";
import { formatCurrency } from "@/lib/utils";
import type { ProfileSummary } from "@/lib/types";

interface HomeDirectoryProps {
  initialPeople: ProfileSummary[];
  currencyCode: string;
  configured: boolean;
  initialError: string | null;
}

export function HomeDirectory({
  initialPeople,
  currencyCode,
  configured,
  initialError,
}: HomeDirectoryProps) {
  const [people, setPeople] = useState<ProfileSummary[]>(initialPeople);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OWING" | "PENDING" | "PAID">("ALL");
  const [reloading, setReloading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people.filter((person) => {
      if (q && !person.full_name.toLowerCase().includes(q)) return false;
      if (statusFilter === "OWING") return person.remaining_total > 0;
      if (statusFilter === "PENDING") return person.status === "PENDING_REVIEW";
      if (statusFilter === "PAID") return person.status === "PAID";
      return true;
    });
  }, [people, query, statusFilter]);

  const totals = useMemo(() => {
    return people.reduce(
      (acc, p) => {
        acc.original += p.original_total;
        acc.approved += p.approved_total;
        acc.remaining += p.remaining_total;
        return acc;
      },
      { original: 0, approved: 0, remaining: 0 }
    );
  }, [people]);

  const overallPct =
    totals.original > 0 ? Math.min(100, Math.round((totals.approved / totals.original) * 100)) : 0;

  const handleRetry = async () => {
    setReloading(true);
    setError(null);
    try {
      const res = await fetch("/api/public/people", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to load people.");
      } else {
        setPeople(data.people || []);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setReloading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <InstallAppButton />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left column: Cute marshmallow-cream card with Sky Hippo + Chick Banner & Pastel Shortcut Tiles */}
        <section className="lg:col-span-5 app-shell-card bg-surface-creamCard p-5 sm:p-6 flex flex-col gap-4">
          {/* Top greeting pill matching reference "Tifanny | Lv4" bar */}
          <div className="flex items-center justify-between gap-2 rounded-full bg-surface-pill p-1.5 pr-4">
            <div className="flex items-center gap-2.5 bg-white rounded-full py-1 pl-1.5 pr-4 shadow-sm min-w-0">
              <CuteAnimalAvatar seed="DebtPay" className="w-9 h-9" />
              <span className="font-display font-bold text-sm text-ink truncate">
                DebtPay QRIS
              </span>
            </div>
            <span className="font-display font-bold text-xs text-ink-soft whitespace-nowrap">
              {configured && people.length > 0 ? `${overallPct}% Paid` : "Ready"}
            </span>
          </div>

          {/* Sky-blue cute mascot hero banner matching "Bermain Angka" */}
          <div className="relative overflow-hidden rounded-[26px] bg-skybright p-5 pb-12 min-h-[214px] flex flex-col justify-between">
            {/* Fluffy cloud + sun + rolling green hills */}
            <svg
              viewBox="0 0 360 200"
              className="pointer-events-none select-none absolute inset-0 w-full h-full"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <circle cx="322" cy="18" r="32" fill="#F9C74F" />
              <ellipse cx="332" cy="54" rx="44" ry="18" fill="#FFFFFF" opacity="0.95" />
              <ellipse cx="295" cy="60" rx="26" ry="14" fill="#FFFFFF" opacity="0.95" />
              <path d="M0 132 Q70 98 150 144 T360 128 L360 200 L0 200 Z" fill="#9BC342" />
              <path d="M0 156 Q110 126 220 162 T360 148 L360 200 L0 200 Z" fill="#8BAE36" />
            </svg>

            <div className="relative z-10 max-w-[66%]">
              <h1 className="font-display font-bold text-2xl sm:text-[26px] text-ink leading-tight">
                Manage Your Payments Easily
              </h1>
              <p className="text-xs font-semibold text-ink/85 mt-1">
                Pick your name, scan QRIS, send proof.
              </p>
            </div>

            <div className="relative z-10 flex items-center gap-2 mt-4">
              <a
                href="#people-list"
                className="inline-flex items-center justify-center min-h-[40px] px-5 rounded-full bg-white text-ink font-display font-bold text-sm shadow-card hover:bg-surface-creamCard transition-colors"
              >
                Start Now
              </a>
            </div>

            {/* Cute Chick + waving Hippo peeking out of the meadow */}
            <CuteChick className="w-16 h-16 absolute left-1 -bottom-2 rotate-6 pointer-events-none" />
            <CuteHippo className="w-28 h-28 absolute -right-1 -bottom-2 pointer-events-none" />
          </div>

          {/* Search bar */}
          <div className="relative">
            <label htmlFor="people-search" className="sr-only">
              Search your name
            </label>
            <Search
              className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="people-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your name..."
              className="input-field pl-11 pr-10 rounded-full min-h-[48px] bg-white shadow-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/10 text-ink inline-flex items-center justify-center hover:bg-black/15"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Two cute pastel quick-action tiles matching "Kursus" Sun & Star cards */}
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/status"
              className="group flex flex-col gap-2 rounded-[22px] bg-white p-2.5 shadow-sm hover:shadow-card transition-shadow"
            >
              <div className="w-full aspect-[4/3] rounded-[16px] bg-skybright flex items-center justify-center">
                <CuteSunBadge className="w-16 h-16 group-hover:scale-105 transition-transform" />
              </div>
              <div className="px-1 pb-1">
                <p className="font-display font-bold text-sm text-ink leading-snug">
                  Track Status
                </p>
                <p className="text-[11px] font-medium text-ink-muted">Check Transaction ID</p>
              </div>
            </Link>

            <Link
              href="/share"
              className="group flex flex-col gap-2 rounded-[22px] bg-white p-2.5 shadow-sm hover:shadow-card transition-shadow"
            >
              <div className="w-full aspect-[4/3] rounded-[16px] bg-lavender flex items-center justify-center">
                <CuteStarMascot className="w-16 h-16 group-hover:scale-105 transition-transform" />
              </div>
              <div className="px-1 pb-1">
                <p className="font-display font-bold text-sm text-ink leading-snug">
                  Share Proof
                </p>
                <p className="text-[11px] font-medium text-ink-muted">From bank app or file</p>
              </div>
            </Link>
          </div>
        </section>

        {/* Right column: People & Balances leaderboard card */}
        <section
          id="people-list"
          className="lg:col-span-7 app-shell-card p-5 sm:p-7 flex flex-col gap-4"
          aria-label="People with debts"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-xl text-ink">People &amp; Balances</h2>
              <p className="text-xs font-medium text-ink-muted mt-0.5">
                {configured
                  ? `${filtered.length} ${filtered.length === 1 ? "person" : "people"} shown · Total remaining ${formatCurrency(totals.remaining, currencyCode)}`
                  : "Database setup required"}
              </p>
            </div>
            {!configured && (
              <Link href="/demo" className="btn-secondary min-h-[40px] px-3.5 text-xs self-start">
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cute UI Preview</span>
              </Link>
            )}
          </div>

          {configured && people.length > 0 && (
            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
              role="tablist"
              aria-label="Filter people by debt status"
            >
              {(
                [
                  { id: "ALL", label: "All" },
                  { id: "OWING", label: "Remaining" },
                  { id: "PENDING", label: "Pending" },
                  { id: "PAID", label: "Paid" },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`min-h-[38px] px-4 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                      active
                        ? "bg-meadow text-white"
                        : "bg-surface-pill text-ink-soft hover:bg-[#EAE0D8] hover:text-ink"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          {!configured ? (
            <div className="rounded-[24px] bg-warmorange-soft p-5 sm:p-6 flex flex-col gap-3">
              <h3 className="font-display font-bold text-lg text-ink">
                Connect Supabase to load live balances
              </h3>
              <p className="text-sm text-ink-soft leading-relaxed">
                DebtPay uses real PostgreSQL records instead of mock data. Copy{" "}
                <code className="px-1.5 py-0.5 rounded bg-white text-ink text-xs font-semibold">
                  .env.example
                </code>{" "}
                to{" "}
                <code className="px-1.5 py-0.5 rounded bg-white text-ink text-xs font-semibold">
                  .env.local
                </code>
                , add your Supabase credentials, and run{" "}
                <code className="inline-block px-1.5 py-0.5 rounded bg-white text-ink text-xs font-semibold">
                  001_initial_schema.sql
                </code>{" "}
                from <code className="px-1.5 py-0.5 rounded bg-white text-ink text-xs font-semibold">supabase/migrations</code>.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link href="/demo" className="btn-primary">
                  Open Cute UI Preview
                </Link>
                <Link href="/admin/login" className="btn-secondary bg-white">
                  Admin Setup
                </Link>
              </div>
            </div>
          ) : error ? (
            <div className="rounded-[22px] bg-rejected-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm font-semibold text-rejected">{error}</p>
              <button
                type="button"
                onClick={handleRetry}
                disabled={reloading}
                className="btn-secondary bg-white shrink-0"
              >
                {reloading ? "Retrying..." : "Retry"}
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-[22px] bg-surface-warm p-8 text-center flex flex-col items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-white inline-flex items-center justify-center text-ink-soft">
                <Wallet className="w-6 h-6" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold text-ink">
                  {people.length === 0 ? "No people added yet" : "No matching names found"}
                </p>
                <p className="text-sm text-ink-soft mt-1">
                  {people.length === 0
                    ? "Sign in as an admin to add people and assign debts."
                    : "Try another name or clear your status filter."}
                </p>
              </div>
              {people.length === 0 ? (
                <Link href="/admin/login" className="btn-primary mt-1">
                  Admin Login
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setStatusFilter("ALL");
                  }}
                  className="btn-secondary bg-white mt-1"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {filtered.map((person, index) => {
                const isPaid = person.status === "PAID";
                return (
                  <li key={person.id}>
                    <Link
                      href={`/debts/${person.id}`}
                      className={`p-3.5 sm:p-4 rounded-[20px] flex items-center justify-between gap-3 transition-colors group ${
                        index === 0
                          ? "bg-warmorange-soft hover:bg-[#FDE6D2]"
                          : "bg-surface-warm hover:bg-[#EFEAE4]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <CuteAnimalAvatar seed={person.full_name} className="w-11 h-11" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center flex-wrap gap-1.5">
                            <span className="font-display font-bold text-[15px] text-ink truncate">
                              {person.full_name}
                            </span>
                            <StatusBadge status={person.status} />
                          </div>
                          <p className="text-xs font-medium text-ink-muted mt-0.5">
                            {person.paid_percentage}% paid · {person.debt_count}{" "}
                            {person.debt_count === 1 ? "debt" : "debts"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <span
                            className={`block font-display font-bold text-base sm:text-lg tabular-nums-clean ${
                              isPaid ? "text-paid-dark" : "text-warmorange"
                            }`}
                          >
                            {formatCurrency(person.remaining_total, currencyCode)}
                          </span>
                          <span className="block text-[11px] font-semibold text-ink-muted">
                            View Details
                          </span>
                        </div>
                        <ChevronRight
                          className="w-4 h-4 text-ink-muted group-hover:text-ink transition-colors"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
