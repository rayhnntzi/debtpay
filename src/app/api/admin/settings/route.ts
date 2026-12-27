import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getPublicSettings } from "@/lib/data";
import { sanitizeText, validateOrigin, validateUploadedFile } from "@/lib/security";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const result = await getPublicSettings();
  return NextResponse.json({ settings: result.settings });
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
    return NextResponse.json({ error: "Payee / merchant name is required." }, { status: 400 });
  }
  if (paymentInstructions.length < 5) {
    return NextResponse.json({ error: "Payment instructions are required." }, { status: 400 });
  }

  const db = createAdminSupabaseClient();
  const { data: current } = await db
    .from("admin_settings")
    .select("id, qris_image_url")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let qrisImageUrl = current?.qris_image_url || "/qris-default.jpg";

  const uploadedFile = formData.get("qris_image");
  if (uploadedFile instanceof File && uploadedFile.size > 0) {
    const validated = await validateUploadedFile(uploadedFile, { allowPdf: false });
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const storagePath = `qris/${crypto.randomUUID()}.${validated.ext}`;
    const { error: uploadErr } = await db.storage
      .from("qris-assets")
      .upload(storagePath, validated.buffer, {
        contentType: validated.mime,
        upsert: false,
        cacheControl: "3600",
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: "Failed to upload QRIS image. Confirm the qris-assets bucket exists." },
        { status: 500 }
      );
    }

    const { data: pubData } = db.storage.from("qris-assets").getPublicUrl(storagePath);
    qrisImageUrl = pubData.publicUrl;
  }

  const payload = {
    qris_image_url: qrisImageUrl,
    merchant_name: merchantName,
    nmid,
    payment_instructions: paymentInstructions,
    currency_code: currencyCode,
    updated_at: new Date().toISOString(),
  };

  const result = current?.id
    ? await db.from("admin_settings").update(payload).eq("id", current.id).select("*").single()
    : await db.from("admin_settings").insert(payload).select("*").single();

  if (result.error) {
    return NextResponse.json({ error: "Failed to save QRIS settings." }, { status: 500 });
  }

  return NextResponse.json({ settings: result.data });
}
