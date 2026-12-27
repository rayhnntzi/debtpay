import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getPublicSettings } from "@/lib/data";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const statusFilter = (req.nextUrl.searchParams.get("status") || "ALL").toUpperCase();
  const db = createAdminSupabaseClient();

  let query = db
    .from("payments")
    .select(
      "id, debt_id, transaction_code, amount, proof_url, proof_type, ocr_result, source_method, shared_note, status, rejection_note, created_at, verified_at, verified_by, debts(description, original_amount, profile_id, profiles(full_name)), payment_logs(id, action, notes, admin_id, created_at)"
    )
    .order("created_at", { ascending: false });

  if (["PENDING", "APPROVED", "REJECTED"].includes(statusFilter)) {
    query = query.eq("status", statusFilter);
  }

  const [{ data, error }, settingsRes] = await Promise.all([query, getPublicSettings()]);

  if (error) {
    return NextResponse.json({ error: "Failed to load payments." }, { status: 500 });
  }

  const payments = (data || []).map((row) => {
    const debt = Array.isArray(row.debts) ? row.debts[0] : row.debts;
    const profile = debt ? (Array.isArray(debt.profiles) ? debt.profiles[0] : debt.profiles) : null;
    const logs = Array.isArray(row.payment_logs)
      ? [...row.payment_logs].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
      : [];

    return {
      id: row.id,
      debt_id: row.debt_id,
      debt_description: debt?.description || "Debt item",
      debt_original_amount: Number(debt?.original_amount) || 0,
      profile_id: debt?.profile_id || "",
      profile_name: profile?.full_name || "Unknown",
      transaction_code: row.transaction_code,
      amount: Number(row.amount) || 0,
      proof_url: row.proof_url,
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
    currency_code: settingsRes.settings.currency_code,
    payments,
  });
}
