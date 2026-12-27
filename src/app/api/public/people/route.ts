import { NextRequest, NextResponse } from "next/server";
import { getPublicPeopleSummary } from "@/lib/data";
import { checkRateLimit, getClientIp, sanitizeText } from "@/lib/security";

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`public-people:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  const search = sanitizeText(req.nextUrl.searchParams.get("q"), 100);
  const result = await getPublicPeopleSummary(search);

  if (result.error) {
    return NextResponse.json({ error: result.error, people: [] }, { status: 500 });
  }

  return NextResponse.json(result);
}
