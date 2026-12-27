import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { readSpreadsheetDb, sheetUpdateSettings } from "@/lib/sheet-db";
import { sanitizeText, validateOrigin, validateUploadedFile } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const db = await readSpreadsheetDb();
  return NextResponse.json({ settings: db.settings });
}

export async function PUT(req: NextRequest) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const merchantName = sanitizeText(formData.get("merchant_name"), 140);
  const nmid = sanitizeText(formData.get("nmid"), 60) || null;
  const paymentInstructions = sanitizeText(formData.get("payment_instructions"), 2000);
  const currencyCode = formData.get("currency_code") === "USD" ? "USD" : "IDR";

  if (merchantName.length < 2) {
    return NextResponse.json({ error: "Merchant name is required." }, { status: 400 });
  }
  if (paymentInstructions.length < 5) {
    return NextResponse.json({ error: "Payment instructions are required." }, { status: 400 });
  }

  let qrisImageUrl: string | undefined;
  const uploadedFile = formData.get("qris_image");
  if (uploadedFile instanceof File && uploadedFile.size > 0) {
    const validated = await validateUploadedFile(uploadedFile, { allowPdf: false });
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }
    qrisImageUrl = `data:${validated.mime};base64,${validated.buffer.toString("base64")}`;
  }

  const updated = await sheetUpdateSettings({
    merchant_name: merchantName,
    nmid,
    payment_instructions: paymentInstructions,
    currency_code: currencyCode,
    ...(qrisImageUrl ? { qris_image_url: qrisImageUrl } : {}),
  });

  return NextResponse.json({ settings: updated });
}
