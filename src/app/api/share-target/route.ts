import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isBackendReady } from "@/lib/data";
import {
  checkRateLimit,
  getClientIp,
  sanitizeText,
  signShareTicket,
  validateUploadedFile,
} from "@/lib/security";

/**
 * Server-side fallback for Web Share Target POST multipart/form-data.
 * When the Service Worker is active, it intercepts POST /api/share-target locally
 * and stores the shared file in IndexedDB before redirecting to /share?source=sw.
 * If the SW isn't active yet, this route safely receives the file, validates it,
 * stores it under a temporary private prefix, and redirects to /share?ticket=...
 */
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

  if (!isBackendReady()) {
    return NextResponse.redirect(new URL("/share?error=backend_unconfigured", req.url), 303);
  }

  try {
    const db = createAdminSupabaseClient();
    const storagePath = `shared-inbox/${crypto.randomUUID()}.${validated.ext}`;

    const { error } = await db.storage
      .from("payment-proofs")
      .upload(storagePath, validated.buffer, {
        contentType: validated.mime,
        upsert: false,
      });

    if (error) {
      return NextResponse.redirect(new URL("/share?error=upload_failed", req.url), 303);
    }

    const ticket = signShareTicket({
      storagePath,
      mime: validated.mime,
      fileName: sanitizeText(file.name || `shared-receipt.${validated.ext}`, 120),
      size: validated.buffer.byteLength,
      title,
      text: [text, sharedUrl].filter(Boolean).join("\n"),
      exp: Date.now() + 30 * 60_000, // 30 minutes
    });

    const target = new URL("/share", req.url);
    target.searchParams.set("source", "ticket");
    target.searchParams.set("ticket", ticket);
    return NextResponse.redirect(target, 303);
  } catch {
    return NextResponse.redirect(new URL("/share?error=upload_failed", req.url), 303);
  }
}
