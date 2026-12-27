import { NextRequest, NextResponse } from "next/server";
import { sheetCreateDebt, sheetCreateProfile } from "@/lib/sheet-db";
import { checkRateLimit, getClientIp, sanitizeText, validateOrigin } from "@/lib/security";
import { paymentAmountSchema } from "@/lib/validation";

/**
 * Allows someone whose name is NOT in the debt list to pay via QRIS
 * by entering their name, payment description, and amount.
 * Their profile is flagged is_guest: true so it never appears on the public name list.
 */
export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`guest-pay:${ip}`, 20, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again in a few minutes." },
      { status: 429 }
    );
  }

  let body: { name?: unknown; description?: unknown; amount?: unknown };
  try {
    body = (await req.json()) as {
      name?: unknown;
      description?: unknown;
      amount?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const name = sanitizeText(body.name, 100);
  if (name.length < 2) {
    return NextResponse.json({ error: "Please enter your name (at least 2 characters)." }, { status: 400 });
  }

  const description = sanitizeText(body.description, 240);
  if (description.length < 2) {
    return NextResponse.json(
      { error: "Please describe what you are paying for (at least 2 characters)." },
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

  // Flagged is_guest: true so it never appears on the public Debt List
  const guestProfile = await sheetCreateProfile({
    full_name: name,
    phone: null,
    is_guest: true,
  });

  const debt = await sheetCreateDebt({
    profile_id: guestProfile.id,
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
