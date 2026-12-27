import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { sheetApprovePayment } from "@/lib/sheet-db";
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

  try {
    const result = await sheetApprovePayment(idCheck.data, auth.user.id, notes);
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Approval failed." },
      { status: 409 }
    );
  }
}
