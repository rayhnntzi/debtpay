import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { readSpreadsheetDb } from "@/lib/sheet-db";

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = await readSpreadsheetDb();
  const profileMap = new Map(db.profiles.map((p) => [p.id, p.full_name]));

  const rows: string[] = [
    ["Person", "Debt Description", "Original Amount", "Approved Paid", "Pending", "Remaining", "Due Date"].join(","),
  ];

  for (const d of db.debts) {
    const approved = db.payments
      .filter((p) => p.debt_id === d.id && p.status === "APPROVED")
      .reduce((acc, p) => acc + Number(p.amount), 0);
    const pending = db.payments
      .filter((p) => p.debt_id === d.id && p.status === "PENDING")
      .reduce((acc, p) => acc + Number(p.amount), 0);
    const remaining = Math.max(Number(d.original_amount) - approved, 0);
    rows.push(
      [
        csvEscape(profileMap.get(d.profile_id) || "Unknown"),
        csvEscape(d.description),
        d.original_amount,
        approved,
        pending,
        remaining,
        csvEscape(d.due_date || ""),
      ].join(",")
    );
  }

  return new NextResponse(rows.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="debtpay-spreadsheet.csv"',
    },
  });
}
