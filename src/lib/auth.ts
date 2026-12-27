import "server-only";
import { getCookieAdminSession } from "@/lib/admin-session";

export type AdminAuthResult =
  | { ok: true; user: { id: string; email: string } }
  | { ok: false; status: 401 | 403; error: string };

/**
 * Verifies the signed HttpOnly admin session cookie.
 */
export async function requireAdmin(): Promise<AdminAuthResult> {
  const session = await getCookieAdminSession();
  if (!session) {
    return { ok: false, status: 401, error: "Admin login required." };
  }
  return {
    ok: true,
    user: { id: session.email, email: session.email },
  };
}
