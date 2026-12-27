export interface ParsedSplitDebt {
  member_name: string;
  description: string;
  original_amount: number;
  due_date: string | null;
}

export interface CsvParseOutput {
  items: ParsedSplitDebt[];
  errors: string[];
}

function parseCsvLines(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  // Auto-detect delimiter (Excel Indonesia often exports semicolon ';')
  const first = lines[0];
  const delimiter =
    (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";

  const rows: string[][] = [];
  for (const line of lines) {
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    rows.push(cells);
  }
  return rows;
}

function parseAmount(raw: string): number {
  const cleaned = raw.trim().replace(/[.,]00$/, "").replace(/[^\d]/g, "");
  return cleaned ? Number.parseInt(cleaned, 10) : 0;
}

function splitEqually(total: number, count: number): number[] {
  const base = Math.floor(total / count);
  const remainder = total - base * count;
  return Array.from({ length: count }, (_, idx) => base + (idx < remainder ? 1 : 0));
}

/**
 * Parses a filled CSV split-bill template into individual debt items.
 * Supports two header layouts automatically:
 * 1) Split-bill layout:  description,amount,due_date,split_with
 *    - split_with can be comma-separated names ("Alice, Bob") or "ALL"
 * 2) Per-member layout:  member_name,description,amount,due_date
 */
export function parseSplitBillCsv(rawCsv: string, activeMemberNames: string[]): CsvParseOutput {
  const rows = parseCsvLines(rawCsv);
  if (rows.length < 2) {
    return {
      items: [],
      errors: ["CSV file must contain a header row and at least one data row."],
    };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const descIdx = headers.findIndex((h) => ["description", "desc", "item", "bill", "name"].includes(h));
  const amountIdx = headers.findIndex((h) => ["amount", "total", "original_amount", "price", "nominal"].includes(h));
  const dueIdx = headers.findIndex((h) => ["due_date", "due", "date"].includes(h));
  const splitIdx = headers.findIndex((h) => ["split_with", "members", "split", "people", "member_name", "member", "person"].includes(h));

  if (descIdx === -1 || amountIdx === -1 || splitIdx === -1) {
    return {
      items: [],
      errors: [
        "Missing required columns. Expected: description, amount, due_date, split_with (or member_name).",
      ],
    };
  }

  const items: ParsedSplitDebt[] = [];
  const errors: string[] = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const description = (row[descIdx] || "").trim();
    const amount = parseAmount(row[amountIdx] || "");
    const rawDue = dueIdx >= 0 ? (row[dueIdx] || "").trim() : "";
    const due_date = /^\d{4}-\d{2}-\d{2}$/.test(rawDue) ? rawDue : null;
    const rawMembers = (row[splitIdx] || "").trim();

    if (!description && amount === 0 && !rawMembers) continue;

    if (description.length < 2) {
      errors.push(`Row ${r + 1}: description is required.`);
      continue;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      errors.push(`Row ${r + 1} (${description}): amount must be greater than 0.`);
      continue;
    }
    if (!rawMembers) {
      errors.push(`Row ${r + 1} (${description}): split_with / member_name is empty.`);
      continue;
    }

    let targets: string[] = [];
    if (rawMembers.toUpperCase() === "ALL") {
      if (activeMemberNames.length === 0) {
        errors.push(`Row ${r + 1} (${description}): cannot use ALL because no active members exist.`);
        continue;
      }
      targets = activeMemberNames;
    } else {
      targets = rawMembers
        .split(/[,|]/)
        .map((m) => m.trim())
        .filter(Boolean);
    }

    if (targets.length === 0) {
      errors.push(`Row ${r + 1} (${description}): no valid member names found.`);
      continue;
    }

    const shares = splitEqually(amount, targets.length);
    targets.forEach((member_name, idx) => {
      if (shares[idx] > 0) {
        items.push({
          member_name,
          description,
          original_amount: shares[idx],
          due_date,
        });
      }
    });
  }

  return { items, errors };
}
