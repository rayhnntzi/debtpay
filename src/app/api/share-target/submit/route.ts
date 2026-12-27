import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isBackendReady } from "@/lib/data";
import {
  checkRateLimit,
  generateTransactionCode,
  getClientIp,
  sanitizeText,
  validateOrigin,
  verifyShareTicket,
} from "@/lib/security";
import { ocrResultSchema, paymentAmountSchema, uuidSchema } from "@/lib/validation";

/**
 * Promotes a verified server-fallback share-target ticket into a PENDING payment.
 */
export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  if (!isBackendReady()) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`share-submit:${ip}`, 15, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many submissions. Try again later." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const ticket = typeof body.ticket === "string" ? body.ticket : "";
  const payload = verifyShareTicket(ticket);
  if (!payload) {
    return NextResponse.json(
      { error: "Shared receipt expired. Please share again or upload manually." },
      { status: 404 }
    );
  }

  const debtIdCheck = uuidSchema.safeParse(body.debt_id);
  if (!debtIdCheck.success) {
    return NextResponse.json({ error: "Please select a valid debt." }, { status: 400 });
  }

  const amountCheck = paymentAmountSchema.safeParse(body.amount);
  if (!amountCheck.success) {
    return NextResponse.json(
      { error: amountCheck.error.issues[0]?.message || "Invalid payment amount." },
      { status: 400 }
    );
  }

  const parsedOcr = ocrResultSchema.safeParse(body.ocr_result ?? null);
  const idempotencyKey =
    sanitizeText(body.idempotency_key, 120) || crypto.randomUUID();

  const db = createAdminSupabaseClient();
  const ext = payload.storagePath.split(".").pop() || "jpg";
  const finalPath = `proofs/${debtIdCheck.data}/${crypto.randomUUID()}.${ext}`;

  const { error: moveError } = await db.storage
    .from("payment-proofs")
    .move(payload.storagePath, finalPath);

  if (moveError) {
    return NextResponse.json(
      { error: "Could not move shared proof to permanent storage." },
      { status: 500 }
    );
  }

  const txCode = generateTransactionCode();
  const sharedNote = [payload.title, payload.text].filter(Boolean).join(" | ") || null;

  const { data: rpcResult, error: rpcError } = await db.rpc("submit_payment", {
    p_debt_id: debtIdCheck.data,
    p_transaction_code: txCode,
    p_amount: amountCheck.data,
    p_proof_url: finalPath,
    p_proof_type: payload.mime,
    p_ocr_result: parsedOcr.success ? parsedOcr.data : null,
    p_source_method: "share_target",
    p_shared_note: sharedNote,
    p_idempotency_key: idempotencyKey,
  });

  if (rpcError) {
    // Move back to temp prefix or delete
    await db.storage.from("payment-proofs").remove([finalPath]).catch(() => undefined);
    return NextResponse.json(
      { error: rpcError.message.replace(/^[A-Z_]+:\s*/, "") },
      { status: 409 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      transaction_code: rpcResult.transaction_code,
      amount: rpcResult.amount,
      status: rpcResult.status,
    },
    { status: 201 }
  );
}
