import { NextResponse } from "next/server";
import { getPublicSettings } from "@/lib/data";

export async function GET() {
  const result = await getPublicSettings();
  return NextResponse.json(result);
}
