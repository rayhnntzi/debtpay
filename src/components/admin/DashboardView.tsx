"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, ArrowRight, CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatCurrency, formatDateTime } from "@/lib/utils";

interface DashboardData {
  currency_code: string;
  totals: {
    total_debt: number;
    total_approved: number;
    total_pending_amount: number;
    total_remaining: number;
    pending_count: number;
    approved_count: number;
    rejected_count: number;
  };
  chart: Array<{ date: string; approved: number; pending: number; rejected: number }>;
  latest_transactions: Array<{
    id: string;
    transaction_code: string;
    amount: number;
    status: "PENDING" | "APPROVED" | "REJECTED";
    source_method: string;
    created_at: string;
    profile_name: string;
    debt_description: string;
  }>;
}

export function DashboardView() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not load dashboard metrics.");
      } else {
        setData(json);
      }
    } catch {
      setError("Network error while fetching dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="app-shell-card p-10 flex items-center justify-center gap-2 text-sm font-semibold text-ink-soft">
        <Loader2 className="w-5 h-5 animate-spin text-ink" aria-hidden="true" />
        <span>Loading live debt &amp; payment metrics...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="app-shell-card p-8 flex flex-col items-start gap-3">
        <div className="flex items-center gap-2 text-rejected font-bold">
          <AlertCircle className="w-5 h-5" aria-hidden="true" />
          <span>Dashboard unavailable</span>
        </div>
        <p className="text-sm text-ink-soft">{error || "No data returned."}</p>
        <div className="flex gap-2">
          <button type="button" onClick={load} className="btn-primary">
            Retry
          </button>
          <Link href="/admin/login" className="btn-secondary">
            Admin Login
          </Link>
        </div>
      </div>
    );
  }

  const { totals, currency_code, chart, latest_transactions } = data;
  const collectedPct =
    totals.total_debt > 0
      ? Math.min(100, Math.round((totals.total_approved / totals.total_debt) * 100))
      : 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Focus banner: Pending verification callout */}
      <section className="app-shell-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
            Payment Verification Overview
          </h1>
          <p className="text-sm text-ink-soft mt-1">
            {totals.pending_count === 0
              ? "All submitted payments have been reviewed."
              : `${totals.pending_count} payment ${
                  totals.pending_count === 1 ? "submission is" : "submissions are"
                } waiting for manual verification (${formatCurrency(
                  totals.total_pending_amount,
                  currency_code
                )}).`}
          </p>
        </div>
        <Link href="/admin/payments?status=PENDING" className="btn-primary shrink-0">
          <span>Review Queue</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </section>

      {/* Primary balance summary */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="app-shell-card p-5 animate-stagger-item">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Total Debt Overall
          </p>
          <p className="font-display font-bold text-3xl text-ink mt-1.5 tabular-nums-clean">
            <AnimatedNumber value={totals.total_debt} currencyCode={currency_code} duration={750} />
          </p>
          <p className="text-xs font-medium text-ink-soft mt-1">
            <AnimatedNumber value={collectedPct} mode="percent" duration={750} /> approved and settled
          </p>
        </div>

        <div
          className="rounded-[28px] bg-paid text-white p-5 shadow-shell animate-stagger-item"
          style={{ "--stagger-delay": "70ms" } as React.CSSProperties}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">
            Total Approved Payments
          </p>
          <p className="font-display font-bold text-3xl text-white mt-1.5 tabular-nums-clean">
            <AnimatedNumber value={totals.total_approved} currencyCode={currency_code} duration={850} />
          </p>
          <p className="text-xs font-medium text-white/90 mt-1">
            <AnimatedNumber value={totals.approved_count} mode="number" duration={600} /> verified transactions
          </p>
        </div>

        <div
          className="rounded-[28px] bg-surface-cream p-5 shadow-shell animate-stagger-item"
          style={{ "--stagger-delay": "140ms" } as React.CSSProperties}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">
            Total Remaining Debt
          </p>
          <p className="font-display font-bold text-3xl text-ink mt-1.5 tabular-nums-clean">
            <AnimatedNumber value={totals.total_remaining} currencyCode={currency_code} duration={900} />
          </p>
          <p className="text-xs font-medium text-ink-soft mt-1">
            <AnimatedNumber value={totals.pending_count} mode="number" duration={500} /> pending ·{" "}
            <AnimatedNumber value={totals.rejected_count} mode="number" duration={500} /> rejected
          </p>
        </div>
      </section>

      {/* Transaction count strip */}
      <section className="grid grid-cols-3 gap-3">
        <div className="app-shell-card p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-pending-soft text-pending inline-flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase text-ink-muted">Pending</p>
            <p className="font-display font-bold text-xl text-ink">{totals.pending_count}</p>
          </div>
        </div>
        <div className="app-shell-card p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-paid-soft text-paid-deep inline-flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase text-ink-muted">Approved</p>
            <p className="font-display font-bold text-xl text-ink">{totals.approved_count}</p>
          </div>
        </div>
        <div className="app-shell-card p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-rejected-soft text-rejected inline-flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase text-ink-muted">Rejected</p>
            <p className="font-display font-bold text-xl text-ink">{totals.rejected_count}</p>
          </div>
        </div>
      </section>

      {/* Payment chart */}
      <section className="app-shell-card p-5 sm:p-7 flex flex-col gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-ink">
            Payment volume by day (last 14 days)
          </h2>
          <p className="text-xs text-ink-soft mt-0.5">
            Compares approved payments against pending submissions awaiting review.
          </p>
        </div>
        <div className="w-full h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6E8E5" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "#4E545B" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#4E545B" }}
                axisLine={false}
                tickLine={false}
                width={54}
              />
              <Tooltip
                formatter={(value: number) => formatCurrency(value, currency_code)}
                contentStyle={{
                  borderRadius: "16px",
                  border: "none",
                  boxShadow: "0 8px 24px rgba(24,26,28,0.12)",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="approved" name="Approved" fill="#39B04A" radius={[6, 6, 0, 0]} />
              <Bar dataKey="pending" name="Pending" fill="#D99B26" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Latest transactions */}
      <section className="app-shell-card p-5 sm:p-7 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-xl text-ink">Latest Transactions</h2>
          <Link href="/admin/payments" className="text-xs font-bold text-paid-dark hover:underline">
            View all
          </Link>
        </div>
        {latest_transactions.length === 0 ? (
          <div className="rounded-2xl bg-surface-warm p-6 text-center text-sm text-ink-soft">
            No transactions submitted yet.
          </div>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {latest_transactions.map((tx) => (
              <li
                key={tx.id}
                className="ledger-row p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-ink text-sm">{tx.profile_name}</p>
                    <StatusBadge status={tx.status} />
                  </div>
                  <p className="text-xs text-ink-soft mt-0.5 truncate">
                    {tx.transaction_code} · {tx.debt_description} · {formatDateTime(tx.created_at)}
                  </p>
                </div>
                <p className="font-display font-bold text-lg text-ink shrink-0">
                  {formatCurrency(tx.amount, currency_code)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
