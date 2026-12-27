import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getPublicSettings } from "@/lib/data";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = createAdminSupabaseClient();
  const [{ data: debts }, { data: payments }, settingsRes] = await Promise.all([
    db.from("debts").select("id, original_amount"),
    db
      .from("payments")
      .select(
        "id, transaction_code, debt_id, amount, status, created_at, verified_at, source_method, debts(description, profiles(full_name))"
      )
      .order("created_at", { ascending: false }),
    getPublicSettings(),
  ]);

  let totalDebt = 0;
  for (const d of debts || []) totalDebt += Number(d.original_amount) || 0;

  let totalApproved = 0;
  let totalPendingAmount = 0;
  let pendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;

  const dailyBuckets = new Map<
    string,
    { date: string; approved: number; pending: number; rejected: number }
  >();

  // Prepare last 14 days so the chart always has real chronological axes
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const dt = new Date(now);
    dt.setUTCDate(now.getUTCDate() - i);
    const key = dt.toISOString().slice(0, 10);
    dailyBuckets.set(key, {
      date: dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
      approved: 0,
      pending: 0,
      rejected: 0,
    });
  }

  for (const p of payments || []) {
    const amt = Number(p.amount) || 0;
    const dayKey = (p.created_at || "").slice(0, 10);
    const bucket = dailyBuckets.get(dayKey);

    if (p.status === "APPROVED") {
      totalApproved += amt;
      approvedCount += 1;
      if (bucket) bucket.approved += amt;
    } else if (p.status === "PENDING") {
      totalPendingAmount += amt;
      pendingCount += 1;
      if (bucket) bucket.pending += amt;
    } else if (p.status === "REJECTED") {
      rejectedCount += 1;
      if (bucket) bucket.rejected += amt;
    }
  }

  const latestTransactions = (payments || []).slice(0, 8).map((p) => {
    const debt = Array.isArray(p.debts) ? p.debts[0] : p.debts;
    const profile = debt ? (Array.isArray(debt.profiles) ? debt.profiles[0] : debt.profiles) : null;
    return {
      id: p.id,
      transaction_code: p.transaction_code,
      amount: Number(p.amount) || 0,
      status: p.status,
      source_method: p.source_method,
      created_at: p.created_at,
      profile_name: profile?.full_name || "Unknown",
      debt_description: debt?.description || "Debt item",
    };
  });

  return NextResponse.json({
    currency_code: settingsRes.settings.currency_code,
    totals: {
      total_debt: totalDebt,
      total_approved: totalApproved,
      total_pending_amount: totalPendingAmount,
      total_remaining: Math.max(totalDebt - totalApproved, 0),
      pending_count: pendingCount,
      approved_count: approvedCount,
      rejected_count: rejectedCount,
    },
    chart: Array.from(dailyBuckets.values()),
    latest_transactions: latestTransactions,
  });
}
