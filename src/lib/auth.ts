import "server-only";
import { createServerSupabaseClient, isSupabaseEnvConfigured } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { User } from "@supabase/supabase-js";

export type AdminAuthResult =
  | { ok: true; user: User }
  | { ok: false; status: 401 | 403 | 503; error: string };

/**
 * Verifies the caller has a valid Supabase Auth session AND exists in public.admin_users.
 */
export async function requireAdmin(): Promise<AdminAuthResult> {
  if (!isSupabaseEnvConfigured()) {
    return {
      ok: false,
      status: 503,
      error: "Supabase is not configured. Add environment variables before signing in.",
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { ok: false, status: 401, error: "Authentication required." };
    }

    const adminDb = createAdminSupabaseClient();
    const { data: adminRow, error: adminErr } = await adminDb
      .from("admin_users")
      .select("user_id, role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminErr || !adminRow) {
      return {
        ok: false,
        status: 403,
        error: "This account does not have admin privileges. Add its UUID to public.admin_users.",
      };
    }

    return { ok: true, user };
  } catch {
    return { ok: false, status: 401, error: "Unable to verify admin session." };
  }
}
