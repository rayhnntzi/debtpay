import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { debtCreateSchema } from "@/lib/validation";
import { sanitizeText, validateOrigin } from "@/lib/security";
import { computeDebtStatus } from "@/lib/types";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = createAdminSupabaseClient();
  const [{ data: debts, error: dErr }, { data: payments }, { data: profiles }] =
    await Promise.all([
      db
        .from("debts")
        .select("id, profile_id, description, original_amount, due_date, created_at")
        .order("created_at", { ascending: false }),
      db.from("payments").select("debt_id, amount, status"),
      db.from("profiles").select("id, full_name, is_active").order("full_name", { ascending: true }),
    ]);

  if (dErr) {
    return NextResponse.json({ error: "Failed to load debts." }, { status: 500 });
  }

  const profileMap = new Map<string, { full_name: string; is_active: boolean }>();
  for (const p of profiles || []) {
    profileMap.set(p.id, { full_name: p.full_name, is_active: p.is_active });
  }

  const approvedByDebt = new Map<string, number>();
  const pendingByDebt = new Map<string, number>();
  for (const pay of payments || []) {
    const amt = Number(pay.amount) || 0;
    if (pay.status === "APPROVED") {
      approvedByDebt.set(pay.debt_id, (approvedByDebt.get(pay.debt_id) || 0) + amt);
    } else if (pay.status === "PENDING") {
      pendingByDebt.set(pay.debt_id, (pendingByDebt.get(pay.debt_id) || 0) + amt);
    }
  }

  const enriched = (debts || []).map((d) => {
    const orig = Number(d.original_amount) || 0;
    const app = approvedByDebt.get(d.id) || 0;
    const pend = pendingByDebt.get(d.id) || 0;
    const profile = profileMap.get(d.profile_id);
    return {
      ...d,
      original_amount: orig,
      approved_amount: app,
      pending_amount: pend,
      remaining_amount: Math.max(orig - app, 0),
      status: computeDebtStatus(orig, app, pend),
      profile_name: profile?.full_name || "Unknown",
      profile_active: profile?.is_active ?? false,
    };
  });

  return NextResponse.json({ debts: enriched, profiles: profiles || [] });
}

export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = debtCreateSchema.safeParse({
    profile_id: body.profile_id,
    description: sanitizeText(body.description, 240),
    original_amount: Number(body.original_amount),
    due_date: typeof body.due_date === "string" && body.due_date.trim() ? body.due_date.trim() : null,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid debt details." },
      { status: 400 }
    );
  }

  const db = createAdminSupabaseClient();
  const { data, error } = await db
    .from("debts")
    .insert({
      profile_id: parsed.data.profile_id,
      description: parsed.data.description,
      original_amount: parsed.data.original_amount,
      due_date: parsed.data.due_date ?? null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: "Could not create debt. Ensure the person exists." }, { status: 500 });
  }

  return NextResponse.json({ debt: data }, { status: 201 });
}
