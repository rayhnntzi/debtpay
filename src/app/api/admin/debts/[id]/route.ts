import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { sheetDeleteDebt, sheetUpdateDebt } from "@/lib/sheet-db";
import { debtUpdateSchema, uuidSchema } from "@/lib/validation";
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
    return NextResponse.json({ error: "Invalid debt ID." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const candidate: Record<string, unknown> = {};
  if (typeof body.description === "string") candidate.description = sanitizeText(body.description, 240);
  if (body.original_amount !== undefined) candidate.original_amount = Number(body.original_amount);
  if (body.due_date !== undefined) {
    candidate.due_date =
      typeof body.due_date === "string" && body.due_date.trim() ? body.due_date.trim() : null;
  }

  const parsed = debtUpdateSchema.safeParse(candidate);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid debt update." },
      { status: 400 }
    );
  }

  try {
    const debt = await sheetUpdateDebt(idCheck.data, parsed.data);
    if (!debt) return NextResponse.json({ error: "Debt not found." }, { status: 404 });
    return NextResponse.json({ debt });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update debt." },
      { status: 409 }
    );
  }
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
    return NextResponse.json({ error: "Invalid debt ID." }, { status: 400 });
  }

  try {
    await sheetDeleteDebt(idCheck.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not delete debt." },
      { status: 409 }
    );
  }
}
