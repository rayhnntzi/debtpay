import { NextRequest, NextResponse } from "next/server";
import {
  getExpectedAdminEmail,
  getExpectedAdminPassword,
  setAdminSessionCookie,
} from "@/lib/admin-session";
import { checkRateLimit, getClientIp, validateOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`admin-login:${ip}`, 10, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan login. Coba lagi beberapa menit lagi." },
      { status: 429 }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = (await req.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = (body.email || "").trim().toLowerCase();
  const password = (body.password || "").trim();

  if (email !== getExpectedAdminEmail() || password !== getExpectedAdminPassword()) {
    return NextResponse.json({ error: "Email atau password admin salah." }, { status: 401 });
  }

  await setAdminSessionCookie(email);
  return NextResponse.json({ ok: true, email });
}
