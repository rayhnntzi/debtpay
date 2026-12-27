import type { OcrResult } from "@/lib/types";

/**
 * Pure parser for Indonesian mobile banking & QRIS payment receipts.
 * Note: OCR results are strictly advisory helpers for admin review.
 * DebtPay never auto-approves any payment based on OCR output.
 */
export function parseReceiptText(rawText: string, confidence: number | null = null): OcrResult {
  const normalized = rawText.replace(/\r/g, "\n");
  const lines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  // 1. Amount extraction (looks for Rp / IDR amounts, prioritizing total/nominal lines)
  const amountCandidates: Array<{ value: number; priority: number }> = [];
  const amountRegex = /(?:rp|idr)\.?\s*([0-9][0-9.,]*)/gi;
  const plainAmountRegex = /(?:nominal|total|jumlah|bayar|amount)[^\d]{0,16}([0-9][0-9.,]{2,})/gi;

  const parseIdrNumber = (raw: string): number | null => {
    let cleaned = raw.trim().replace(/\s+/g, "");
    // Handle trailing decimal like ",00" or ".00"
    cleaned = cleaned.replace(/[.,]00$/, "");
    // Remove thousand separators
    cleaned = cleaned.replace(/[.,]/g, "");
    if (!/^\d+$/.test(cleaned)) return null;
    const value = Number.parseInt(cleaned, 10);
    if (!Number.isFinite(value) || value < 100 || value > 10_000_000_000) return null;
    return value;
  };

  for (const line of lines) {
    const isTotalLine = /total|nominal|jumlah|bayar|amount|pembayaran/i.test(line);
    let m: RegExpExecArray | null;

    amountRegex.lastIndex = 0;
    while ((m = amountRegex.exec(line)) !== null) {
      const val = parseIdrNumber(m[1]);
      if (val !== null) {
        amountCandidates.push({ value: val, priority: isTotalLine ? 3 : 2 });
      }
    }

    plainAmountRegex.lastIndex = 0;
    while ((m = plainAmountRegex.exec(line)) !== null) {
      const val = parseIdrNumber(m[1]);
      if (val !== null) {
        amountCandidates.push({ value: val, priority: 3 });
      }
    }
  }

  amountCandidates.sort((a, b) => b.priority - a.priority || b.value - a.value);
  const detectedAmount = amountCandidates[0]?.value ?? null;

  // 2. Date extraction
  const datePatterns = [
    /\b(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})\b/,
    /\b(\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2})\b/,
    /\b(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|Mei|May|Jun|Jul|Agu|Aug|Sep|Okt|Oct|Nov|Des|Dec)[a-z]*\s+\d{4})\b/i,
  ];
  let detectedDate: string | null = null;
  for (const pattern of datePatterns) {
    const match = normalized.match(pattern);
    if (match?.[1]) {
      detectedDate = match[1];
      break;
    }
  }

  // 3. Time extraction
  const timeMatch = normalized.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?(?:\s*(?:WIB|WITA|WIT|AM|PM))?\b/i);
  const detectedTime = timeMatch ? timeMatch[0] : null;

  // 4. Reference / RRN extraction
  const refPatterns = [
    /(?:rrn|ref(?:erence|erensi)?|no\.?\s*(?:ref|transaksi|trx|rrn)|id\s*transaksi|kode\s*referensi)[:\s#-]*([A-Z0-9-]{6,32})/i,
  ];
  let detectedReference: string | null = null;
  for (const pattern of refPatterns) {
    const match = normalized.match(pattern);
    if (match?.[1]) {
      detectedReference = match[1].trim();
      break;
    }
  }

  // 5. Merchant / payee line extraction
  let detectedMerchant: string | null = null;
  const merchantMatch = normalized.match(
    /(?:merchant|penerima|tujuan|nama\s*merchant|bayar\s*ke|kepada)[:\s]+([^\n]{3,80})/i
  );
  if (merchantMatch?.[1]) {
    detectedMerchant = merchantMatch[1].trim();
  } else {
    const qrisFallback = lines.find((line) => /chiropractic|rayhan|athiyya/i.test(line));
    if (qrisFallback) detectedMerchant = qrisFallback;
  }

  return {
    raw_text: normalized.slice(0, 4000),
    detected_amount: detectedAmount,
    detected_date: detectedDate,
    detected_time: detectedTime,
    detected_merchant: detectedMerchant,
    detected_reference: detectedReference,
    confidence: confidence !== null ? Math.round(confidence * 100) / 100 : null,
    scanned_at: new Date().toISOString(),
  };
}
