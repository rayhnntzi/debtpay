import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { sheetSubmitPayment } from "@/lib/sheet-db";
import {
  checkRateLimit,
  generateTransactionCode,
  getClientIp,
  sanitizeText,
  validateOrigin,
  verifyShareTicket,
} from "@/lib/security";
import { ocrResultSchema, paymentAmountSchema, uuidSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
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
  const idempotencyKey = sanitizeText(body.idempotency_key, 120) || crypto.randomUUID();

  try {
    const fileId = path.basename(payload.storagePath);
    const fullPath = path.join("/tmp", "debtpay-shared-inbox", fileId);
    const buffer = await fs.readFile(fullPath);
    const proofDataUrl = `data:${payload.mime};base64,${buffer.toString("base64")}`;

    const txCode = generateTransactionCode();
    const sharedNote = [payload.title, payload.text].filter(Boolean).join(" | ") || null;

    const res = await sheetSubmitPayment({
      debt_id: debtIdCheck.data,
      transaction_code: txCode,
      amount: amountCheck.data,
      proof_url: proofDataUrl,
      proof_type: payload.mime,
      ocr_result: parsedOcr.success ? parsedOcr.data ?? null : null,
      source_method: "share_target",
      shared_note: sharedNote,
      idempotency_key: idempotencyKey,
    });

    await fs.unlink(fullPath).catch(() => undefined);

    return NextResponse.json(
      {
        ok: true,
        transaction_code: res.payment.transaction_code,
        amount: res.payment.amount,
        status: res.payment.status,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message.replace(/^[A-Z_]+:\s*/, "") : "Submission failed." },
      { status: 409 }
    );
  }
}
