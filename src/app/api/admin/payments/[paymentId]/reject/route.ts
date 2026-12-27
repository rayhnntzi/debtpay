import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { sheetRejectPayment } from "@/lib/sheet-db";
import { rejectPaymentSchema, uuidSchema } from "@/lib/validation";
import { sanitizeText, validateOrigin } from "@/lib/security";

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

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = rejectPaymentSchema.safeParse({
    rejection_note: sanitizeText(body.rejection_note, 500),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Alasan penolakan wajib diisi." },
      { status: 400 }
    );
  }

  try {
    const result = await sheetRejectPayment(idCheck.data, auth.user.id, parsed.data.rejection_note);
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Rejection failed." },
      { status: 409 }
    );
  }
}
