import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { sheetCreateDebtsBulk } from "@/lib/sheet-db";
import { sanitizeText, validateOrigin } from "@/lib/security";

const bulkItemSchema = z.object({
  profile_id: z.string().uuid().optional(),
  member_name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().min(2).max(240),
  original_amount: z.number().int().positive().max(10_000_000_000),
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .nullable()
    .optional(),
});

const bulkPayloadSchema = z.object({
  items: z.array(bulkItemSchema).min(1, "Add at least one debt item.").max(500),
  auto_create_members: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let rawBody: Record<string, unknown>;
  try {
    rawBody = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const rawItems = Array.isArray(rawBody.items) ? rawBody.items : [];
  const normalizedItems = rawItems.map((entry) => {
    const row = (entry || {}) as Record<string, unknown>;
    return {
      profile_id: typeof row.profile_id === "string" && row.profile_id.trim() ? row.profile_id.trim() : undefined,
      member_name: typeof row.member_name === "string" && row.member_name.trim() ? sanitizeText(row.member_name, 120) : undefined,
      description: sanitizeText(row.description, 240),
      original_amount: Math.round(Number(row.original_amount)),
      due_date:
        typeof row.due_date === "string" && row.due_date.trim()
          ? row.due_date.trim()
          : null,
    };
  });

  const parsed = bulkPayloadSchema.safeParse({
    items: normalizedItems,
    auto_create_members: Boolean(rawBody.auto_create_members ?? true),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid bulk debt payload." },
      { status: 400 }
    );
  }

  try {
    const result = await sheetCreateDebtsBulk(
      parsed.data.items,
      parsed.data.auto_create_members
    );
    return NextResponse.json(
      {
        ok: true,
        created_debts_count: result.debts.length,
        created_members_count: result.createdProfiles.length,
        debts: result.debts,
        created_members: result.createdProfiles,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save bulk debts." },
      { status: 400 }
    );
  }
}
