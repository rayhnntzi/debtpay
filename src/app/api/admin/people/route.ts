import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { profileInputSchema } from "@/lib/validation";
import { sanitizeText, validateOrigin } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = createAdminSupabaseClient();
  const [{ data: profiles, error: pErr }, { data: debts }, { data: payments }] =
    await Promise.all([
      db.from("profiles").select("*").order("created_at", { ascending: false }),
      db.from("debts").select("id, profile_id, original_amount"),
      db.from("payments").select("debt_id, amount, status"),
    ]);

  if (pErr) {
    return NextResponse.json({ error: "Failed to load people." }, { status: 500 });
  }

  const debtToProfile = new Map<string, string>();
  const agg = new Map<string, { debts: number; original: number; approved: number; pending: number }>();

  for (const p of profiles || []) {
    agg.set(p.id, { debts: 0, original: 0, approved: 0, pending: 0 });
  }
  for (const d of debts || []) {
    debtToProfile.set(d.id, d.profile_id);
    const entry = agg.get(d.profile_id);
    if (entry) {
      entry.debts += 1;
      entry.original += Number(d.original_amount) || 0;
    }
  }
  for (const pay of payments || []) {
    const pid = debtToProfile.get(pay.debt_id);
    if (!pid) continue;
    const entry = agg.get(pid);
    if (!entry) continue;
    if (pay.status === "APPROVED") entry.approved += Number(pay.amount) || 0;
    if (pay.status === "PENDING") entry.pending += Number(pay.amount) || 0;
  }

  const enriched = (profiles || []).map((p) => {
    const a = agg.get(p.id) || { debts: 0, original: 0, approved: 0, pending: 0 };
    return {
      ...p,
      debt_count: a.debts,
      original_total: a.original,
      approved_total: a.approved,
      pending_total: a.pending,
      remaining_total: Math.max(a.original - a.approved, 0),
    };
  });

  return NextResponse.json({ people: enriched });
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

  const parsed = profileInputSchema.safeParse({
    full_name: sanitizeText(body.full_name, 120),
    phone: sanitizeText(body.phone, 30) || null,
    is_active: true,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input." },
      { status: 400 }
    );
  }

  const db = createAdminSupabaseClient();
  const { data, error } = await db
    .from("profiles")
    .insert({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone ?? null,
      is_active: true,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to create person." }, { status: 500 });
  }

  return NextResponse.json({ person: data }, { status: 201 });
}
