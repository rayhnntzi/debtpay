import { NextRequest, NextResponse } from "next/server";
import { getPublicPaymentStatus } from "@/lib/data";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { transactionCodeSchema } from "@/lib/validation";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ transactionCode: string }> }
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`pay-status:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many lookup requests." }, { status: 429 });
  }

  const { transactionCode } = await context.params;
  const parsed = transactionCodeSchema.safeParse(transactionCode);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid transaction ID." },
      { status: 400 }
    );
  }

  const result = await getPublicPaymentStatus(parsed.data);
  if (!result.configured) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }
  if (!result.payment) {
    return NextResponse.json({ error: result.error || "Transaction not found." }, { status: 404 });
  }

  return NextResponse.json({ payment: result.payment });
}
