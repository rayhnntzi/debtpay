import "server-only";
import crypto from "crypto";
import { NextRequest } from "next/server";
import { MAX_PROOF_SIZE_BYTES } from "@/lib/types";

// Simple sliding-window in-memory rate limiter.
// For multi-instance deployments on Vercel, consider pairing with Upstash Redis / Vercel WAF.
const rateBuckets = new Map<string, number[]>();

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (rateBuckets.get(key) || []).filter((t) => t > windowStart);

  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return { allowed: false, remaining: 0 };
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);

  // Light cleanup to keep memory bounded
  if (rateBuckets.size > 5000) {
    for (const [bucketKey, vals] of rateBuckets.entries()) {
      const fresh = vals.filter((t) => t > windowStart);
      if (fresh.length === 0) rateBuckets.delete(bucketKey);
      else rateBuckets.set(bucketKey, fresh);
    }
  }

  return { allowed: true, remaining: maxRequests - timestamps.length };
}

/**
 * Same-origin CSRF validation for state-changing API endpoints.
 */
export function validateOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) {
    // Allow non-browser or same-origin requests without Origin header when Sec-Fetch-Site is safe
    const fetchSite = req.headers.get("sec-fetch-site");
    return !fetchSite || fetchSite === "same-origin" || fetchSite === "none";
  }

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return false;

  try {
    const originHost = new URL(origin).host;
    if (originHost === host) return true;

    const configured = process.env.NEXT_PUBLIC_APP_URL;
    if (configured) {
      return originHost === new URL(configured).host;
    }
    return false;
  } catch {
    return false;
  }
}

export function sanitizeText(value: unknown, maxLen: number = 500): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

export function generateTransactionCode(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `DP-${y}${m}${d}-${rand}`;
}

export type VerifiedFileType =
  | { ok: true; mime: "image/jpeg" | "image/png" | "image/webp" | "application/pdf"; ext: "jpg" | "png" | "webp" | "pdf"; buffer: Buffer }
  | { ok: false; error: string };

/**
 * Validates file size (<= 5 MB), extension/MIME, AND real binary magic bytes
 * so spoofed executables or HTML files cannot be uploaded as payment proofs.
 */
export async function validateUploadedFile(
  file: File,
  options?: { allowPdf?: boolean }
): Promise<VerifiedFileType> {
  const allowPdf = options?.allowPdf ?? true;

  if (!file || file.size <= 0) {
    return { ok: false, error: "Please attach a valid non-empty file." };
  }

  if (file.size > MAX_PROOF_SIZE_BYTES) {
    return { ok: false, error: "File size exceeds the 5 MB limit." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length < 12) {
    return { ok: false, error: "The uploaded file appears corrupted or too small." };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ok: true, mime: "image/jpeg", ext: "jpg", buffer };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ok: true, mime: "image/png", ext: "png", buffer };
  }

  // WEBP: "RIFF"...."WEBP"
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ok: true, mime: "image/webp", ext: "webp", buffer };
  }

  // PDF: "%PDF-"
  if (allowPdf && buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { ok: true, mime: "application/pdf", ext: "pdf", buffer };
  }

  return {
    ok: false,
    error: allowPdf
      ? "Unsupported file format. Upload JPG, JPEG, PNG, WEBP, or PDF only."
      : "Unsupported image format. Upload JPG, JPEG, PNG, or WEBP only.",
  };
}

function getTicketSecret(): string {
  const secret = process.env.SHARE_TICKET_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) {
    throw new Error("Missing server secret for share-target tickets.");
  }
  return crypto.createHash("sha256").update(`debtpay-ticket:${secret}`).digest("hex");
}

export interface ShareTicketPayload {
  storagePath: string;
  mime: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
  fileName: string;
  size: number;
  title: string;
  text: string;
  exp: number;
}

export function signShareTicket(payload: ShareTicketPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getTicketSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyShareTicket(token: string): ShareTicketPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getTicketSecret())
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as ShareTicketPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!parsed.storagePath.startsWith("shared-inbox/")) return null;
    return parsed;
  } catch {
    return null;
  }
}
