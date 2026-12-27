import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { readSpreadsheetDb } from "@/lib/sheet-db";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const statusFilter = (req.nextUrl.searchParams.get("status") || "ALL").toUpperCase();
  const db = await readSpreadsheetDb();
  const debtMap = new Map(db.debts.map((d) => [d.id, d]));
  const profileMap = new Map(db.profiles.map((p) => [p.id, p]));

  const filtered = db.payments
    .filter((p) =>
      ["PENDING", "APPROVED", "REJECTED"].includes(statusFilter)
        ? p.status === statusFilter
        : true
    )
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((row) => {
      const debt = debtMap.get(row.debt_id);
      const profile = debt ? profileMap.get(debt.profile_id) : null;
      const logs = db.payment_logs
        .filter((l) => l.payment_id === row.id)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      return {
        id: row.id,
        debt_id: row.debt_id,
        debt_description: debt?.description || "Utang",
        debt_original_amount: Number(debt?.original_amount) || 0,
        profile_id: debt?.profile_id || "",
        profile_name: profile?.full_name || "Unknown",
        transaction_code: row.transaction_code,
        amount: Number(row.amount) || 0,
        proof_url: "[private]",
        proof_type: row.proof_type,
        ocr_result: row.ocr_result,
        source_method: row.source_method,
        shared_note: row.shared_note,
        status: row.status,
        rejection_note: row.rejection_note,
        created_at: row.created_at,
        verified_at: row.verified_at,
        verified_by: row.verified_by,
        logs,
      };
    });

  return NextResponse.json({
    currency_code: db.settings.currency_code || "IDR",
    payments: filtered,
  });
}
