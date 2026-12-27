import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { sheetDeleteProfile, sheetUpdateProfile } from "@/lib/sheet-db";
import { uuidSchema } from "@/lib/validation";
import { sanitizeText, validateOrigin } from "@/lib/security";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return NextResponse.json({ error: "Invalid person ID." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const updates: { full_name?: string; phone?: string | null; is_active?: boolean } = {};
  if (typeof body.full_name === "string") {
    const clean = sanitizeText(body.full_name, 120);
    if (clean.length < 2) {
      return NextResponse.json({ error: "Full name must be at least 2 characters." }, { status: 400 });
    }
    updates.full_name = clean;
  }
  if (body.phone !== undefined) updates.phone = sanitizeText(body.phone, 30) || null;
  if (typeof body.is_active === "boolean") updates.is_active = body.is_active;

  const person = await sheetUpdateProfile(idCheck.data, updates);
  if (!person) return NextResponse.json({ error: "Person not found." }, { status: 404 });
  return NextResponse.json({ person });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return NextResponse.json({ error: "Invalid person ID." }, { status: 400 });
  }

  await sheetDeleteProfile(idCheck.data);
  return NextResponse.json({ ok: true });
}
