import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { readSpreadsheetDb } from "@/lib/sheet-db";

function csvCell(v: string): string {
  if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

/**
 * Generates a downloadable CSV split-bill template pre-filled with active members.
 * Columns:
 * - description: bill title (e.g., Shared Dinner)
 * - amount: total amount to split OR individual amount
 * - due_date: optional YYYY-MM-DD
 * - split_with: comma-separated member names (auto-splits equally if > 1 name) or "ALL"
 */
export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = await readSpreadsheetDb();
  const activeNames = db.profiles.filter((p) => p.is_active).map((p) => p.full_name);

  const sampleAll = activeNames.length > 0 ? activeNames.join(", ") : "Alice, Bob";
  const sampleFirst = activeNames[0] || "Alice";
  const sampleSecond = activeNames[1] || activeNames[0] || "Bob";

  const lines = [
    ["description", "amount", "due_date", "split_with"].join(","),
    [csvCell("Shared Dinner (auto-split equally)"), "150000", "2027-01-10", csvCell(sampleAll)].join(","),
    [csvCell("Team Snacks (split all active members)"), "120000", "2027-01-15", csvCell("ALL")].join(","),
    [csvCell("Individual Drink"), "35000", "", csvCell(sampleFirst)].join(","),
    [csvCell("Parking Fee"), "15000", "", csvCell(sampleSecond)].join(","),
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="debtpay-split-bill-template.csv"',
    },
  });
}
