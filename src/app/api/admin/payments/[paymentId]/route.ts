import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { sheetDeletePayment } from "@/lib/sheet-db";
import { uuidSchema } from "@/lib/validation";
import { validateOrigin } from "@/lib/security";

export async function DELETE(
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

  const deleted = await sheetDeletePayment(idCheck.data);
  if (!deleted) {
    return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
