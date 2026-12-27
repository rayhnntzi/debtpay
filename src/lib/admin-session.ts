import "server-only";
import crypto from "crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "debtpay_admin_session";

function getSessionSecret(): string {
  const base =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.GOOGLE_SHEETS_API_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "debtpay-local-session-secret";
  return crypto.createHash("sha256").update(`debtpay-admin:${base}`).digest("hex");
}

export function getExpectedAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || "debtpay123").trim();
}

export function getExpectedAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || "admin@debtpay.local").trim().toLowerCase();
}

export function createAdminSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 7 * 24 * 60 * 60_000 }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): { email: string } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      email: string;
      exp: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export async function setAdminSessionCookie(email: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, createAdminSessionToken(email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function clearAdminSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getCookieAdminSession(): Promise<{ email: string } | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}
