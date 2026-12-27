import { NextResponse } from "next/server";
import { isSupabaseAdminConfigured, isSupabaseEnvConfigured } from "@/lib/supabase/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "DebtPay",
    supabase_configured: isSupabaseEnvConfigured() && isSupabaseAdminConfigured(),
    timestamp: new Date().toISOString(),
  });
}
