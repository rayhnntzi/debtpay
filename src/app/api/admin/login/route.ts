import { NextRequest, NextResponse } from "next/server";
import { getExpectedAdminPassword, setAdminSessionCookie } from "@/lib/admin-session";
import { checkRateLimit, getClientIp, validateOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`admin-login:${ip}`, 15, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again in a few minutes." },
      { status: 429 }
    );
  }

  let body: { password?: string };
  try {
    body = (await req.json()) as { password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const password = String(body.password || "").trim();
  if (!password || password !== getExpectedAdminPassword()) {
    return NextResponse.json({ error: "Incorrect admin password." }, { status: 401 });
  }

  const proto = req.headers.get("x-forwarded-proto") || "";
  const isHttps = proto.includes("https") || req.url.startsWith("https://");
  await setAdminSessionCookie("Admin", isHttps);

  return NextResponse.json({ ok: true });
}
