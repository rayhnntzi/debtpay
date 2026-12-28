"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search, Wallet, X } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { CutePanda } from "@/components/ui/CutePanda";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { InstallAppButton } from "@/components/ui/PwaManager";
import { getPersonEmoji } from "@/lib/utils";
import type { ProfileSummary } from "@/lib/types";

interface HomeDirectoryProps {
  initialPeople: ProfileSummary[];
  currencyCode: string;
  initialError: string | null;
}

const AVATAR_BG = [
  "bg-[#EAEAC4] text-ink",
  "bg-[#DCEBFF] text-ink",
  "bg-[#EDE8FF] text-ink",
  "bg-[#FFEBD6] text-ink",
];

export function HomeDirectory({
  initialPeople,
  currencyCode,
  initialError,
}: HomeDirectoryProps) {
  const [people, setPeople] = useState<ProfileSummary[]>(initialPeople);
  const [query, setQuery] = useState("");
  const [reloading, setReloading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people.filter((person) =>
      !q ? true : person.full_name.toLowerCase().includes(q)
    );
  }, [people, query]);

  const handleRetry = async () => {
    setReloading(true);
    setError(null);
    try {
      const res = await fetch("/api/public/people", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to load people list.");
      else setPeople(data.people || []);
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setReloading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <InstallAppButton />

      <section className="app-shell-card p-5 sm:p-7 flex flex-col gap-5">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-20 h-20 rounded-[26px] bg-surface-cream flex items-center justify-center animate-pop-in">
            <CutePanda variant="cap" className="w-16 h-16 animate-float-gentle" />
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink mt-1">
            Debt List
          </h1>
          <p className="text-sm text-ink-soft max-w-[34ch]">
            Select your name below to view your balance, itemized debts, and pay via QRIS.
          </p>
        </div>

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
            placeholder="Search name..."
            className="input-field pl-11 pr-10 rounded-full min-h-[48px]"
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

        {error ? (
          <div className="rounded-[20px] bg-rejected-soft p-5 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-rejected">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              disabled={reloading}
              className="btn-secondary bg-white shrink-0"
            >
              {reloading ? "Loading..." : "Try Again"}
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[20px] bg-surface-warm p-8 text-center flex flex-col items-center gap-2.5">
            <Wallet className="w-7 h-7 text-ink-muted" aria-hidden="true" />
            <p className="font-bold text-ink">
              {people.length === 0 ? "No people added yet" : "No matching name found"}
            </p>
            <p className="text-xs text-ink-soft">
              {people.length === 0
                ? "Add people and debt items from the Admin dashboard."
                : "Try searching with a different name."}
            </p>
            {query ? (
              <button type="button" onClick={() => setQuery("")} className="btn-secondary bg-white mt-1">
                Reset Search
              </button>
            ) : null}
          </div>
        ) : (
          <ul className="flex flex-col gap-2.5" aria-label="People list">
            {filtered.map((person, idx) => {
              const isPaid = person.status === "PAID";
              const isPending = person.status === "PENDING_REVIEW";
              return (
                <li
                  key={person.id}
                  className="animate-stagger-item"
                  style={{ "--stagger-delay": `${Math.min(idx, 10) * 45}ms` } as React.CSSProperties}
                >
                  <Link
                    href={`/debts/${person.id}`}
                    className="ledger-row px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#ECEBEF] hover:-translate-y-0.5 active:scale-[0.99] active:bg-[#E4E3E7] group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <span
                        className={`w-11 h-11 rounded-[15px] inline-flex items-center justify-center text-2xl leading-none shrink-0 ${
                          isPaid
                            ? "bg-paid-soft"
                            : isPending
                            ? "bg-pending-soft"
                            : AVATAR_BG[idx % AVATAR_BG.length]
                        }`}
                        aria-hidden="true"
                      >
                        {getPersonEmoji(person.full_name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-[15px] text-ink truncate">
                            {person.full_name}
                          </span>
                          <StatusBadge status={person.status} />
                        </div>
                        <p className="text-xs font-medium text-ink-muted mt-0.5">
                          {person.debt_count === 0
                            ? "No debt listed · Tap to pay"
                            : `${person.debt_count} ${person.debt_count === 1 ? "debt item" : "debt items"} · ${person.paid_percentage}% paid`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-display font-bold text-base tabular-nums-clean ${
                          isPaid ? "text-paid-dark" : person.debt_count === 0 ? "text-ink-muted text-sm" : "text-ink"
                        }`}
                      >
                        {isPaid ? (
                          "Paid"
                        ) : person.debt_count === 0 ? (
                          "Pay"
                        ) : (
                          <AnimatedNumber
                            value={person.remaining_total}
                            currencyCode={currencyCode}
                            duration={650 + Math.min(idx, 6) * 80}
                          />
                        )}
                      </span>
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

        <Link href="/pay/guest" className="btn-primary w-full mt-1">
          Name Not Listed? Pay Directly
        </Link>
      </section>
    </div>
  );
}
