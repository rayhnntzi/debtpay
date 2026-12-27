import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { debtUpdateSchema, uuidSchema } from "@/lib/validation";
import { sanitizeText, validateOrigin } from "@/lib/security";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return NextResponse.json({ error: "Invalid debt ID." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const candidate: Record<string, unknown> = {};
  if (typeof body.description === "string") candidate.description = sanitizeText(body.description, 240);
  if (body.original_amount !== undefined) candidate.original_amount = Number(body.original_amount);
  if (body.due_date !== undefined) {
    candidate.due_date =
      typeof body.due_date === "string" && body.due_date.trim() ? body.due_date.trim() : null;
  }

  const parsed = debtUpdateSchema.safeParse(candidate);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid debt update." },
      { status: 400 }
    );
  }

  const db = createAdminSupabaseClient();

  if (parsed.data.original_amount !== undefined) {
    const { data: approvedRows } = await db
      .from("payments")
      .select("amount")
      .eq("debt_id", idCheck.data)
      .eq("status", "APPROVED");
    const approvedSum = (approvedRows || []).reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
    if (parsed.data.original_amount < approvedSum) {
      return NextResponse.json(
        {
          error: `New debt amount cannot be less than already approved payments (${approvedSum}).`,
        },
        { status: 409 }
      );
    }
  }

  const { data, error } = await db
    .from("debts")
    .update(parsed.data)
    .eq("id", idCheck.data)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: "Could not update debt." }, { status: 500 });
  }

  return NextResponse.json({ debt: data });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return NextResponse.json({ error: "Invalid debt ID." }, { status: 400 });
  }

  const db = createAdminSupabaseClient();
  const { data: existingApproved } = await db
    .from("payments")
    .select("id")
    .eq("debt_id", idCheck.data)
    .eq("status", "APPROVED")
    .limit(1);

  if (existingApproved && existingApproved.length > 0) {
    return NextResponse.json(
      { error: "Cannot delete a debt that already has approved payments." },
      { status: 409 }
    );
  }

  const { error } = await db.from("debts").delete().eq("id", idCheck.data);
  if (error) {
    return NextResponse.json({ error: "Failed to delete debt." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
