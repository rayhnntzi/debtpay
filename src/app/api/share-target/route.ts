import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import {
  checkRateLimit,
  getClientIp,
  sanitizeText,
  signShareTicket,
  validateUploadedFile,
} from "@/lib/security";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`share-target:${ip}`, 20, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.redirect(new URL("/share?error=rate_limited", req.url), 303);
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.redirect(new URL("/share?error=invalid_share", req.url), 303);
  }

  const title = sanitizeText(formData.get("title"), 200);
  const text = sanitizeText(formData.get("text"), 1000);
  const sharedUrl = sanitizeText(formData.get("url"), 500);
  const mediaFiles = formData
    .getAll("media")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (mediaFiles.length === 0) {
    const target = new URL("/share", req.url);
    target.searchParams.set("source", "text_only");
    if (title) target.searchParams.set("title", title);
    if (text || sharedUrl) {
      target.searchParams.set("text", [text, sharedUrl].filter(Boolean).join("\n"));
    }
    return NextResponse.redirect(target, 303);
  }

  const file = mediaFiles[0];
  const validated = await validateUploadedFile(file, { allowPdf: true });
  if (!validated.ok) {
    const target = new URL("/share", req.url);
    target.searchParams.set("error", "invalid_file");
    target.searchParams.set("message", validated.error);
    return NextResponse.redirect(target, 303);
  }

  try {
    const fileId = `${crypto.randomUUID()}.${validated.ext}`;
    const storagePath = `shared-inbox/${fileId}`;
    const diskDir = path.join("/tmp", "debtpay-shared-inbox");
    await fs.mkdir(diskDir, { recursive: true });
    await fs.writeFile(path.join(diskDir, fileId), validated.buffer);

    const ticket = signShareTicket({
      storagePath,
      mime: validated.mime,
      fileName: sanitizeText(file.name || `shared-receipt.${validated.ext}`, 120),
      size: validated.buffer.byteLength,
      title,
      text: [text, sharedUrl].filter(Boolean).join("\n"),
      exp: Date.now() + 30 * 60_000,
    });

    const target = new URL("/share", req.url);
    target.searchParams.set("source", "ticket");
    target.searchParams.set("ticket", ticket);
    return NextResponse.redirect(target, 303);
  } catch {
    return NextResponse.redirect(new URL("/share?error=upload_failed", req.url), 303);
  }
}
