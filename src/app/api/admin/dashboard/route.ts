import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getStorageMode, readSpreadsheetDb } from "@/lib/sheet-db";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = await readSpreadsheetDb();
  const profileMap = new Map(db.profiles.map((p) => [p.id, p.full_name]));
  const debtMap = new Map(db.debts.map((d) => [d.id, d]));

  const totalDebt = db.debts.reduce((acc, d) => acc + (Number(d.original_amount) || 0), 0);
  let totalApproved = 0;
  let totalPendingAmount = 0;
  let pendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;

  const dailyBuckets = new Map<
    string,
    { date: string; approved: number; pending: number; rejected: number }
  >();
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

  const sortedPayments = [...db.payments].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  for (const p of sortedPayments) {
    const amt = Number(p.amount) || 0;
    const bucket = dailyBuckets.get((p.created_at || "").slice(0, 10));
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

  const latestTransactions = sortedPayments.slice(0, 8).map((p) => {
    const debt = debtMap.get(p.debt_id);
    return {
      id: p.id,
      transaction_code: p.transaction_code,
      amount: Number(p.amount) || 0,
      status: p.status,
      source_method: p.source_method,
      created_at: p.created_at,
      profile_name: debt ? profileMap.get(debt.profile_id) || "Unknown" : "Unknown",
      debt_description: debt?.description || "Pembayaran",
    };
  });

  return NextResponse.json({
    storage_mode: getStorageMode(),
    currency_code: db.settings.currency_code || "IDR",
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
