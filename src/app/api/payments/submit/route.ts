import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { sheetSubmitPayment } from "@/lib/sheet-db";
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

  const ip = getClientIp(req);
  const rl = checkRateLimit(`pay-submit:${ip}`, 20, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak pengiriman bukti pembayaran. Coba lagi beberapa menit lagi." },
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
    return NextResponse.json({ error: "Pilih item utang yang valid." }, { status: 400 });
  }

  const amountCheck = paymentAmountSchema.safeParse(formData.get("amount"));
  if (!amountCheck.success) {
    return NextResponse.json(
      { error: amountCheck.error.issues[0]?.message || "Nominal pembayaran tidak valid." },
      { status: 400 }
    );
  }

  const proofFile = formData.get("proof");
  if (!(proofFile instanceof File)) {
    return NextResponse.json(
      { error: "Lampiran bukti pembayaran (gambar/PDF) wajib diisi." },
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
      const checked = ocrResultSchema.safeParse(JSON.parse(rawOcr));
      if (checked.success) parsedOcr = checked.data ?? null;
    } catch {
      parsedOcr = null;
    }
  }

  // Store proof privately as base64 data URI (never exposed on public endpoints)
  const proofDataUrl = `data:${validatedFile.mime};base64,${validatedFile.buffer.toString("base64")}`;
  const txCode = generateTransactionCode();

  try {
    const result = await sheetSubmitPayment({
      debt_id: debtIdCheck.data,
      transaction_code: txCode,
      amount: amountCheck.data,
      proof_url: proofDataUrl,
      proof_type: validatedFile.mime,
      ocr_result: parsedOcr,
      source_method: sourceMethod,
      shared_note: sharedNote,
      idempotency_key: idempotencyKey,
    });

    return NextResponse.json(
      {
        ok: true,
        transaction_code: result.payment.transaction_code,
        amount: result.payment.amount,
        status: result.payment.status,
        duplicate: result.duplicate,
      },
      { status: result.duplicate ? 200 : 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan pembayaran.";
    return NextResponse.json(
      { error: msg.replace(/^[A-Z_]+:\s*/, "") },
      { status: 409 }
    );
  }
}
