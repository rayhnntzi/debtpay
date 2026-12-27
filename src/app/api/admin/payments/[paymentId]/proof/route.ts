import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { readSpreadsheetDb } from "@/lib/sheet-db";
import { uuidSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ paymentId: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { paymentId } = await context.params;
  const idCheck = uuidSchema.safeParse(paymentId);
  if (!idCheck.success) {
    return NextResponse.json({ error: "Invalid payment ID." }, { status: 400 });
  }

  const db = await readSpreadsheetDb();
  const payment = db.payments.find((p) => p.id === idCheck.data);
  if (!payment?.proof_url) {
    return NextResponse.json({ error: "Bukti pembayaran tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({
    signed_url: payment.proof_url,
    proof_type: payment.proof_type,
    expires_in_seconds: 300,
  });
}
