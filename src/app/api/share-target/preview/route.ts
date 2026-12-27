import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { verifyShareTicket } from "@/lib/security";

export async function GET(req: NextRequest) {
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

  try {
    const fileId = path.basename(payload.storagePath);
    const bytes = await fs.readFile(path.join("/tmp", "debtpay-shared-inbox", fileId));
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": payload.mime,
        "Cache-Control": "no-store",
        "Content-Disposition": "inline",
      },
    });
  } catch {
    return NextResponse.json({ error: "Shared file no longer available." }, { status: 404 });
  }
}
