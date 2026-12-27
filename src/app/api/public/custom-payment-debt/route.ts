import { NextRequest, NextResponse } from "next/server";
import { readSpreadsheetDb, sheetCreateDebt } from "@/lib/sheet-db";
import { checkRateLimit, getClientIp, sanitizeText, validateOrigin } from "@/lib/security";
import { paymentAmountSchema, uuidSchema } from "@/lib/validation";

/**
 * Allows a public member to start a QRIS payment even if no debt amount
 * has been entered by the admin yet. Creates a debt item with their note
 * and amount, then routes them through the standard QRIS + proof upload flow.
 */
export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`custom-pay:${ip}`, 20, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again in a few minutes." },
      { status: 429 }
    );
  }

  let body: { profile_id?: unknown; description?: unknown; amount?: unknown };
  try {
    body = (await req.json()) as {
      profile_id?: unknown;
      description?: unknown;
      amount?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const profileCheck = uuidSchema.safeParse(body.profile_id);
  if (!profileCheck.success) {
    return NextResponse.json({ error: "Invalid member ID." }, { status: 400 });
  }

  const description = sanitizeText(body.description, 240);
  if (description.length < 2) {
    return NextResponse.json(
      { error: "Please enter what you are paying for (at least 2 characters)." },
      { status: 400 }
    );
  }

  const amountCheck = paymentAmountSchema.safeParse(body.amount);
  if (!amountCheck.success) {
    return NextResponse.json(
      { error: amountCheck.error.issues[0]?.message || "Invalid payment amount." },
      { status: 400 }
    );
  }

  const db = await readSpreadsheetDb();
  const profile = db.profiles.find((p) => p.id === profileCheck.data && p.is_active);
  if (!profile) {
    return NextResponse.json({ error: "Member not found or inactive." }, { status: 404 });
  }

  const debt = await sheetCreateDebt({
    profile_id: profile.id,
    description,
    original_amount: amountCheck.data,
    due_date: null,
  });

  return NextResponse.json(
    {
      ok: true,
      debt_id: debt.id,
      amount: debt.original_amount,
    },
    { status: 201 }
  );
}
