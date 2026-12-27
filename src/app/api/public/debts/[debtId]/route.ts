import { NextRequest, NextResponse } from "next/server";
import { getPublicDebtSummary } from "@/lib/data";
import { uuidSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ debtId: string }> }
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`public-debt:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const { debtId } = await context.params;
  const parsed = uuidSchema.safeParse(debtId);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid debt ID." }, { status: 400 });
  }

  const res = await getPublicDebtSummary(parsed.data);
  if (!res.configured) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }
  if (!res.data) {
    return NextResponse.json({ error: res.error || "Debt not found." }, { status: 404 });
  }

  return NextResponse.json(res.data);
}
