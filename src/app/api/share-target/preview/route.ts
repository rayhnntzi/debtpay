import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isBackendReady } from "@/lib/data";
import { verifyShareTicket } from "@/lib/security";

export async function GET(req: NextRequest) {
  if (!isBackendReady()) {
    return NextResponse.json({ error: "Backend not configured." }, { status: 503 });
  }

  const token = req.nextUrl.searchParams.get("ticket") || "";
  const mode = req.nextUrl.searchParams.get("mode") || "meta";
  const payload = verifyShareTicket(token);

  if (!payload) {
    return NextResponse.json({ error: "Share ticket expired or invalid." }, { status: 404 });
  }

  if (mode === "meta") {
    return NextResponse.json({
      fileName: payload.fileName,
      mime: payload.mime,
      size: payload.size,
      title: payload.title,
      text: payload.text,
    });
  }

  const db = createAdminSupabaseClient();
  const { data, error } = await db.storage
    .from("payment-proofs")
    .download(payload.storagePath);

  if (error || !data) {
    return NextResponse.json({ error: "Shared file no longer available." }, { status: 404 });
  }

  const bytes = await data.arrayBuffer();
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": payload.mime,
      "Cache-Control": "no-store",
      "Content-Disposition": "inline",
    },
  });
}
