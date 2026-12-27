import { NextResponse } from "next/server";
import { getStorageMode } from "@/lib/sheet-db";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "DebtPay",
    storage_mode: getStorageMode(),
    timestamp: new Date().toISOString(),
  });
}
