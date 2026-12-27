import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { approvePaymentSchema, uuidSchema } from "@/lib/validation";
import { validateOrigin } from "@/lib/security";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ paymentId: string }> }
) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { paymentId } = await context.params;
  const idCheck = uuidSchema.safeParse(paymentId);
  if (!idCheck.success) {
    return NextResponse.json({ error: "Invalid payment ID." }, { status: 400 });
  }

  let notes: string | undefined;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const parsed = approvePaymentSchema.safeParse(body);
    if (parsed.success) notes = parsed.data.notes;
  } catch {
    notes = undefined;
  }

  const db = createAdminSupabaseClient();
  const { data, error } = await db.rpc("approve_payment", {
    p_payment_id: idCheck.data,
    p_admin_id: auth.user.id,
    p_notes: notes || null,
  });

  if (error) {
    const cleanMsg = error.message.replace(/^[A-Z_]+:\s*/, "");
    return NextResponse.json({ error: cleanMsg }, { status: 409 });
  }

  return NextResponse.json({ ok: true, result: data });
}
