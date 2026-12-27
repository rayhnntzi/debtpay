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
  validateUploadedFile,
} from "@/lib/security";
import { ocrResultSchema, paymentAmountSchema, uuidSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  if (!isBackendReady()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured yet." },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`pay-submit:${ip}`, 15, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many payment submissions from this device. Please wait a few minutes." },
      { status: 429 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const debtIdCheck = uuidSchema.safeParse(formData.get("debt_id"));
  if (!debtIdCheck.success) {
    return NextResponse.json({ error: "Please select a valid debt." }, { status: 400 });
  }

  const amountCheck = paymentAmountSchema.safeParse(formData.get("amount"));
  if (!amountCheck.success) {
    return NextResponse.json(
      { error: amountCheck.error.issues[0]?.message || "Invalid payment amount." },
      { status: 400 }
    );
  }

  const proofFile = formData.get("proof");
  if (!(proofFile instanceof File)) {
    return NextResponse.json(
      { error: "Please attach a payment proof image or PDF." },
      { status: 400 }
    );
  }

  const validatedFile = await validateUploadedFile(proofFile, { allowPdf: true });
  if (!validatedFile.ok) {
    return NextResponse.json({ error: validatedFile.error }, { status: 400 });
  }

  const sourceMethod =
    formData.get("source_method") === "share_target" ? "share_target" : "manual";
  const sharedNote = sanitizeText(formData.get("shared_note"), 1000) || null;
  const idempotencyKey =
    sanitizeText(formData.get("idempotency_key"), 120) || crypto.randomUUID();

  let parsedOcr = null;
  const rawOcr = formData.get("ocr_result");
  if (typeof rawOcr === "string" && rawOcr.trim()) {
    try {
      const ocrJson = JSON.parse(rawOcr);
      const checked = ocrResultSchema.safeParse(ocrJson);
      if (checked.success) parsedOcr = checked.data;
    } catch {
      parsedOcr = null;
    }
  }

  const db = createAdminSupabaseClient();
  const storagePath = `proofs/${debtIdCheck.data}/${crypto.randomUUID()}.${validatedFile.ext}`;

  // Upload to private payment-proofs bucket
  const { error: uploadError } = await db.storage
    .from("payment-proofs")
    .upload(storagePath, validatedFile.buffer, {
      contentType: validatedFile.mime,
      upsert: false,
      cacheControl: "3600",
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "Failed to store payment proof securely. Ensure the payment-proofs bucket exists." },
      { status: 500 }
    );
  }

  const txCode = generateTransactionCode();

  const { data: rpcResult, error: rpcError } = await db.rpc("submit_payment", {
    p_debt_id: debtIdCheck.data,
    p_transaction_code: txCode,
    p_amount: amountCheck.data,
    p_proof_url: storagePath,
    p_proof_type: validatedFile.mime,
    p_ocr_result: parsedOcr,
    p_source_method: sourceMethod,
    p_shared_note: sharedNote,
    p_idempotency_key: idempotencyKey,
  });

  if (rpcError) {
    // Clean up orphaned file immediately if atomic DB insert fails
    await db.storage.from("payment-proofs").remove([storagePath]).catch(() => undefined);

    const msg = rpcError.message || "Could not submit payment.";
    if (msg.includes("OVERPAYMENT_BLOCKED") || msg.includes("NO_AVAILABLE_BALANCE")) {
      return NextResponse.json(
        { error: msg.replace(/^[A-Z_]+:\s*/, "") },
        { status: 409 }
      );
    }
    if (msg.includes("DEBT_NOT_FOUND") || msg.includes("PROFILE_INACTIVE")) {
      return NextResponse.json(
        { error: msg.replace(/^[A-Z_]+:\s*/, "") },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Failed to record payment transaction." },
      { status: 500 }
    );
  }

  // If duplicate idempotency key returned an older record, clean up unused uploaded file
  if (rpcResult?.duplicate) {
    await db.storage.from("payment-proofs").remove([storagePath]).catch(() => undefined);
  }

  return NextResponse.json(
    {
      ok: true,
      transaction_code: rpcResult.transaction_code,
      amount: rpcResult.amount,
      status: rpcResult.status,
      duplicate: Boolean(rpcResult.duplicate),
    },
    { status: rpcResult?.duplicate ? 200 : 201 }
  );
}
