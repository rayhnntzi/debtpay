import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { uuidSchema } from "@/lib/validation";

/**
 * Generates a short-lived signed URL (5 min) for an authenticated admin
 * to inspect a private payment proof file stored in Supabase Storage.
 */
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

  const db = createAdminSupabaseClient();
  const { data: payment, error } = await db
    .from("payments")
    .select("proof_url, proof_type")
    .eq("id", idCheck.data)
    .maybeSingle();

  if (error || !payment?.proof_url) {
    return NextResponse.json({ error: "Payment proof not found." }, { status: 404 });
  }

  const { data: signed, error: signErr } = await db.storage
    .from("payment-proofs")
    .createSignedUrl(payment.proof_url, 300);

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json({ error: "Unable to create signed preview URL." }, { status: 500 });
  }

  return NextResponse.json({
    signed_url: signed.signedUrl,
    proof_type: payment.proof_type,
    expires_in_seconds: 300,
  });
}
