import "server-only";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { get as blobGet, put as blobPut } from "@vercel/blob";
import type { AdminSettings, OcrResult, PaymentStatus } from "@/lib/types";

export interface SheetProfile {
  id: string;
  full_name: string;
  phone: string | null;
  is_active: boolean;
  is_guest?: boolean;
  created_at: string;
}

export interface SheetDebt {
  id: string;
  profile_id: string;
  description: string;
  original_amount: number;
  due_date: string | null;
  created_at: string;
}

export interface SheetPayment {
  id: string;
  debt_id: string;
  transaction_code: string;
  amount: number;
  proof_url: string; // data URL or Drive/Sheet link stored privately (never returned publicly!)
  proof_type: string;
  ocr_result: OcrResult | null;
  source_method: "manual" | "share_target";
  shared_note: string | null;
  status: PaymentStatus;
  rejection_note: string | null;
  idempotency_key: string | null;
  created_at: string;
  verified_at: string | null;
  verified_by: string | null;
}

export interface SheetPaymentLog {
  id: string;
  payment_id: string;
  admin_id: string | null;
  action: string;
  notes: string | null;
  created_at: string;
}

export interface SpreadsheetDatabase {
  profiles: SheetProfile[];
  debts: SheetDebt[];
  payments: SheetPayment[];
  payment_logs: SheetPaymentLog[];
  settings: AdminSettings;
}

const DEFAULT_SETTINGS: AdminSettings = {
  id: "default",
  qris_image_url: "/qris-default.jpg",
  merchant_name: "RAYHAN ATHIYYA ALFARIZI, AHLI CHIROPRACTIC",
  nmid: "ID1025455994695",
  payment_instructions:
    "1. Open your mobile banking or e-wallet app.\n2. Choose Scan QR / QRIS and scan the code shown above.\n3. Enter the exact payment amount manually (this is a static QRIS).\n4. Verify the payee name matches before confirming.\n5. Save or share the receipt back to DebtPay for verification.",
  currency_code: "IDR",
  updated_at: "2026-12-27T00:00:00.000Z",
};

/**
 * Clean starter spreadsheet rows so the app works right away out of the box.
 * Once GOOGLE_SHEETS_WEBAPP_URL is configured, all reads and writes go straight
 * to the user's Google Spreadsheet!
 */
const STARTER_SPREADSHEET: SpreadsheetDatabase = {
  profiles: [
    {
      id: "11111111-1111-4111-8111-111111111101",
      full_name: "Budi Santoso",
      phone: "081234567801",
      is_active: true,
      created_at: "2026-12-20T08:00:00.000Z",
    },
    {
      id: "11111111-1111-4111-8111-111111111102",
      full_name: "Siti Rahma",
      phone: "081234567802",
      is_active: true,
      created_at: "2026-12-21T09:30:00.000Z",
    },
    {
      id: "11111111-1111-4111-8111-111111111103",
      full_name: "Dimas Pratama",
      phone: "081234567803",
      is_active: true,
      created_at: "2026-12-22T10:15:00.000Z",
    },
    {
      id: "11111111-1111-4111-8111-111111111104",
      full_name: "Nadia Putri",
      phone: "081234567804",
      is_active: true,
      created_at: "2026-12-23T11:00:00.000Z",
    },
  ],
  debts: [
    {
      id: "22222222-2222-4222-8222-222222222201",
      profile_id: "11111111-1111-4111-8111-111111111101",
      description: "Shared Dinner",
      original_amount: 150000,
      due_date: "2027-01-05",
      created_at: "2026-12-20T08:10:00.000Z",
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      profile_id: "11111111-1111-4111-8111-111111111101",
      description: "Movie Tickets & Parking",
      original_amount: 100000,
      due_date: "2027-01-05",
      created_at: "2026-12-22T14:00:00.000Z",
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      profile_id: "11111111-1111-4111-8111-111111111101",
      description: "Office Coffee & Snacks",
      original_amount: 50000,
      due_date: "2027-01-10",
      created_at: "2026-12-24T09:20:00.000Z",
    },
    {
      id: "22222222-2222-4222-8222-222222222204",
      profile_id: "11111111-1111-4111-8111-111111111102",
      description: "Chiropractic Session",
      original_amount: 350000,
      due_date: "2027-01-08",
      created_at: "2026-12-21T10:00:00.000Z",
    },
    {
      id: "22222222-2222-4222-8222-222222222205",
      profile_id: "11111111-1111-4111-8111-111111111102",
      description: "Massage Cream & Kinesio Tape",
      original_amount: 150000,
      due_date: "2027-01-08",
      created_at: "2026-12-23T11:30:00.000Z",
    },
    {
      id: "22222222-2222-4222-8222-222222222206",
      profile_id: "11111111-1111-4111-8111-111111111103",
      description: "Online Order Advance",
      original_amount: 220000,
      due_date: "2027-01-12",
      created_at: "2026-12-22T15:45:00.000Z",
    },
    {
      id: "22222222-2222-4222-8222-222222222207",
      profile_id: "11111111-1111-4111-8111-111111111104",
      description: "Futsal Court Split",
      original_amount: 120000,
      due_date: "2026-12-30",
      created_at: "2026-12-23T12:00:00.000Z",
    },
  ],
  payments: [
    {
      id: "33333333-3333-4333-8333-333333333301",
      debt_id: "22222222-2222-4222-8222-222222222201",
      transaction_code: "DP-20261224-B10001",
      amount: 150000,
      proof_url: "/qris-default.jpg",
      proof_type: "image/jpeg",
      ocr_result: null,
      source_method: "manual",
      shared_note: null,
      status: "APPROVED",
      rejection_note: null,
      idempotency_key: "seed-1",
      created_at: "2026-12-24T13:15:00.000Z",
      verified_at: "2026-12-24T14:00:00.000Z",
      verified_by: "admin",
    },
    {
      id: "33333333-3333-4333-8333-333333333302",
      debt_id: "22222222-2222-4222-8222-222222222202",
      transaction_code: "DP-20261225-B10002",
      amount: 40000,
      proof_url: "/qris-default.jpg",
      proof_type: "image/jpeg",
      ocr_result: null,
      source_method: "manual",
      shared_note: null,
      status: "APPROVED",
      rejection_note: null,
      idempotency_key: "seed-2",
      created_at: "2026-12-25T16:10:00.000Z",
      verified_at: "2026-12-25T17:00:00.000Z",
      verified_by: "admin",
    },
    {
      id: "33333333-3333-4333-8333-333333333303",
      debt_id: "22222222-2222-4222-8222-222222222204",
      transaction_code: "DP-20261226-S20001",
      amount: 200000,
      proof_url: "/qris-default.jpg",
      proof_type: "image/jpeg",
      ocr_result: null,
      source_method: "share_target",
      shared_note: null,
      status: "PENDING",
      rejection_note: null,
      idempotency_key: "seed-3",
      created_at: "2026-12-26T10:30:00.000Z",
      verified_at: null,
      verified_by: null,
    },
    {
      id: "33333333-3333-4333-8333-333333333304",
      debt_id: "22222222-2222-4222-8222-222222222207",
      transaction_code: "DP-20261225-N40001",
      amount: 120000,
      proof_url: "/qris-default.jpg",
      proof_type: "image/jpeg",
      ocr_result: null,
      source_method: "manual",
      shared_note: null,
      status: "APPROVED",
      rejection_note: null,
      idempotency_key: "seed-4",
      created_at: "2026-12-25T09:00:00.000Z",
      verified_at: "2026-12-25T09:20:00.000Z",
      verified_by: "admin",
    },
  ],
  payment_logs: [
    {
      id: "44444444-4444-4444-8444-444444444401",
      payment_id: "33333333-3333-4333-8333-333333333301",
      admin_id: "admin",
      action: "APPROVED",
      notes: "Payment verified on QRIS statement.",
      created_at: "2026-12-24T14:00:00.000Z",
    },
    {
      id: "44444444-4444-4444-8444-444444444402",
      payment_id: "33333333-3333-4333-8333-333333333303",
      admin_id: null,
      action: "SUBMITTED",
      notes: "Submitted via Share Target for Rp 200,000.",
      created_at: "2026-12-26T10:30:00.000Z",
    },
  ],
  settings: DEFAULT_SETTINGS,
};

const globalStore = globalThis as unknown as {
  __debtpayMemoryDb?: SpreadsheetDatabase;
};

const BLOB_DB_PATH = "debtpay-database.json";

export function getGoogleSheetsUrl(): string | null {
  const url = (process.env.GOOGLE_SHEETS_WEBAPP_URL || "").trim();
  if (!url || url.includes("your-script-id")) return null;
  return url;
}

export function isVercelBlobConfigured(): boolean {
  return Boolean((process.env.BLOB_READ_WRITE_TOKEN || "").trim());
}

export function getStorageMode(): "google_sheets" | "local_spreadsheet" {
  return getGoogleSheetsUrl() ? "google_sheets" : "local_spreadsheet";
}

function getLocalDbPaths(): string[] {
  return [
    path.join(process.cwd(), "data", "debtpay-spreadsheet.json"),
    path.join("/tmp", "debtpay-spreadsheet.json"),
  ];
}

function cloneStarter(): SpreadsheetDatabase {
  return JSON.parse(JSON.stringify(STARTER_SPREADSHEET)) as SpreadsheetDatabase;
}

async function readBlobDb(): Promise<SpreadsheetDatabase | null> {
  if (!isVercelBlobConfigured()) return null;
  try {
    const result = await blobGet(BLOB_DB_PATH, {
      access: "private",
      useCache: false,
    });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return null;
    }
    const text = await new Response(result.stream).text();
    const parsed = JSON.parse(text) as SpreadsheetDatabase;
    if (parsed && Array.isArray(parsed.profiles) && Array.isArray(parsed.debts)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

async function writeBlobDb(db: SpreadsheetDatabase): Promise<void> {
  if (!isVercelBlobConfigured()) return;
  await blobPut(BLOB_DB_PATH, JSON.stringify(db, null, 2), {
    access: "private",
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: "application/json",
  });
}

async function readLocalDb(): Promise<SpreadsheetDatabase> {
  // Always prioritize persistent shared Vercel Blob on Vercel so Admin & Public stay 100% synced
  if (isVercelBlobConfigured()) {
    const blobDb = await readBlobDb();
    if (blobDb) return blobDb;
    const fresh = cloneStarter();
    await writeBlobDb(fresh).catch(() => undefined);
    return fresh;
  }

  if (globalStore.__debtpayMemoryDb) {
    return globalStore.__debtpayMemoryDb;
  }

  for (const filePath of getLocalDbPaths()) {
    try {
      const raw = await fs.readFile(filePath, "utf8");
      const parsed = JSON.parse(raw) as SpreadsheetDatabase;
      if (parsed && Array.isArray(parsed.profiles) && Array.isArray(parsed.debts)) {
        globalStore.__debtpayMemoryDb = parsed;
        return parsed;
      }
    } catch {
      // try next path
    }
  }

  const fresh = cloneStarter();
  globalStore.__debtpayMemoryDb = fresh;
  await writeLocalDb(fresh);
  return fresh;
}

async function writeLocalDb(db: SpreadsheetDatabase): Promise<void> {
  globalStore.__debtpayMemoryDb = db;

  if (isVercelBlobConfigured()) {
    await writeBlobDb(db);
    return;
  }

  const serialized = JSON.stringify(db, null, 2);
  for (const filePath of getLocalDbPaths()) {
    try {
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, serialized, "utf8");
      return;
    } catch {
      // read-only workspace on serverless falls back to /tmp
    }
  }
}

async function callGoogleSheets<T = unknown>(
  action: string,
  payload?: Record<string, unknown>
): Promise<T> {
  const baseUrl = getGoogleSheetsUrl();
  if (!baseUrl) {
    throw new Error("GOOGLE_SHEETS_WEBAPP_URL is not configured.");
  }

  const secret = (process.env.GOOGLE_SHEETS_API_SECRET || "").trim();

  if (action === "snapshot") {
    const url = new URL(baseUrl);
    url.searchParams.set("action", "snapshot");
    if (secret) url.searchParams.set("secret", secret);
    const res = await fetch(url.toString(), {
      method: "GET",
      cache: "no-store",
      redirect: "follow",
    });
    if (!res.ok) throw new Error(`Google Sheets returned HTTP ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data as T;
  }

  const res = await fetch(baseUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, secret, ...(payload || {}) }),
    cache: "no-store",
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`Google Sheets write failed (HTTP ${res.status})`);
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data as T;
}

export async function readSpreadsheetDb(): Promise<SpreadsheetDatabase> {
  if (getGoogleSheetsUrl()) {
    try {
      const snap = await callGoogleSheets<Partial<SpreadsheetDatabase>>("snapshot");
      return {
        profiles: Array.isArray(snap.profiles) ? snap.profiles : [],
        debts: Array.isArray(snap.debts) ? snap.debts : [],
        payments: Array.isArray(snap.payments) ? snap.payments : [],
        payment_logs: Array.isArray(snap.payment_logs) ? snap.payment_logs : [],
        settings: snap.settings
          ? {
              ...DEFAULT_SETTINGS,
              ...snap.settings,
              qris_image_url: snap.settings.qris_image_url || "/qris-default.jpg",
            }
          : DEFAULT_SETTINGS,
      };
    } catch {
      // Fall back gracefully if Sheets endpoint is unreachable
      return readLocalDb();
    }
  }
  return readLocalDb();
}

// --- Mutations ---

export async function sheetCreateProfile(input: {
  full_name: string;
  phone: string | null;
  is_guest?: boolean;
}): Promise<SheetProfile> {
  const person: SheetProfile = {
    id: crypto.randomUUID(),
    full_name: input.full_name,
    phone: input.phone,
    is_active: true,
    is_guest: Boolean(input.is_guest),
    created_at: new Date().toISOString(),
  };

  if (getGoogleSheetsUrl()) {
    await callGoogleSheets("create_profile", { profile: person });
    return person;
  }

  const db = await readLocalDb();
  db.profiles.unshift(person);
  await writeLocalDb(db);
  return person;
}

export async function sheetUpdateProfile(
  id: string,
  updates: Partial<Pick<SheetProfile, "full_name" | "phone" | "is_active">>
): Promise<SheetProfile | null> {
  if (getGoogleSheetsUrl()) {
    const res = await callGoogleSheets<{ profile: SheetProfile | null }>("update_profile", {
      id,
      updates,
    });
    return res.profile || null;
  }

  const db = await readLocalDb();
  const idx = db.profiles.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  db.profiles[idx] = { ...db.profiles[idx], ...updates };
  await writeLocalDb(db);
  return db.profiles[idx];
}

export async function sheetDeleteProfile(id: string): Promise<boolean> {
  if (getGoogleSheetsUrl()) {
    await callGoogleSheets("delete_profile", { id });
    return true;
  }

  const db = await readLocalDb();
  const removedDebtIds = new Set(
    db.debts.filter((d) => d.profile_id === id).map((d) => d.id)
  );
  const removedPaymentIds = new Set(
    db.payments.filter((p) => removedDebtIds.has(p.debt_id)).map((p) => p.id)
  );
  db.profiles = db.profiles.filter((p) => p.id !== id);
  db.debts = db.debts.filter((d) => d.profile_id !== id);
  db.payments = db.payments.filter((p) => !removedDebtIds.has(p.debt_id));
  db.payment_logs = db.payment_logs.filter((l) => !removedPaymentIds.has(l.payment_id));
  await writeLocalDb(db);
  return true;
}

export async function sheetCreateDebt(input: {
  profile_id: string;
  description: string;
  original_amount: number;
  due_date: string | null;
}): Promise<SheetDebt> {
  const debt: SheetDebt = {
    id: crypto.randomUUID(),
    profile_id: input.profile_id,
    description: input.description,
    original_amount: input.original_amount,
    due_date: input.due_date,
    created_at: new Date().toISOString(),
  };

  if (getGoogleSheetsUrl()) {
    await callGoogleSheets("create_debt", { debt });
    return debt;
  }

  const db = await readLocalDb();
  if (!db.profiles.some((p) => p.id === input.profile_id)) {
    throw new Error("Person not found.");
  }
  db.debts.unshift(debt);
  await writeLocalDb(db);
  return debt;
}

export async function sheetCreateDebtsBulk(
  items: Array<{
    profile_id?: string;
    member_name?: string;
    description: string;
    original_amount: number;
    due_date?: string | null;
  }>,
  autoCreateMembers: boolean = true
): Promise<{ debts: SheetDebt[]; createdProfiles: SheetProfile[] }> {
  const now = new Date().toISOString();
  const db = await readSpreadsheetDb();
  const byId = new Map(db.profiles.map((p) => [p.id, p]));
  const byName = new Map(db.profiles.map((p) => [p.full_name.trim().toLowerCase(), p]));

  const createdProfiles: SheetProfile[] = [];
  const createdDebts: SheetDebt[] = [];

  for (const item of items) {
    let targetProfile: SheetProfile | undefined;

    if (item.profile_id) {
      targetProfile = byId.get(item.profile_id);
    }
    if (!targetProfile && item.member_name) {
      const normalized = item.member_name.trim().toLowerCase();
      targetProfile = byName.get(normalized);
      if (!targetProfile && autoCreateMembers) {
        targetProfile = {
          id: crypto.randomUUID(),
          full_name: item.member_name.trim(),
          phone: null,
          is_active: true,
          created_at: now,
        };
        byId.set(targetProfile.id, targetProfile);
        byName.set(normalized, targetProfile);
        createdProfiles.push(targetProfile);
      }
    }

    if (!targetProfile) {
      throw new Error(
        `Member "${item.member_name || item.profile_id || "Unknown"}" not found.`
      );
    }

    createdDebts.push({
      id: crypto.randomUUID(),
      profile_id: targetProfile.id,
      description: item.description.trim(),
      original_amount: Math.round(item.original_amount),
      due_date: item.due_date || null,
      created_at: now,
    });
  }

  if (getGoogleSheetsUrl()) {
    for (const p of createdProfiles) {
      await callGoogleSheets("create_profile", { profile: p });
    }
    for (const d of createdDebts) {
      await callGoogleSheets("create_debt", { debt: d });
    }
    return { debts: createdDebts, createdProfiles };
  }

  // Single atomic write to Vercel Blob or local spreadsheet store
  db.profiles = [...createdProfiles, ...db.profiles];
  db.debts = [...createdDebts, ...db.debts];
  await writeLocalDb(db);
  return { debts: createdDebts, createdProfiles };
}

export async function sheetUpdateDebt(
  id: string,
  updates: Partial<Pick<SheetDebt, "description" | "original_amount" | "due_date">>
): Promise<SheetDebt | null> {
  const db = await readSpreadsheetDb();
  const existing = db.debts.find((d) => d.id === id);
  if (!existing) return null;

  if (updates.original_amount !== undefined) {
    const approvedSum = db.payments
      .filter((p) => p.debt_id === id && p.status === "APPROVED")
      .reduce((acc, p) => acc + Number(p.amount), 0);
    if (updates.original_amount < approvedSum) {
      throw new Error(
        `New debt amount cannot be less than already approved payments (${approvedSum}).`
      );
    }
  }

  if (getGoogleSheetsUrl()) {
    const res = await callGoogleSheets<{ debt: SheetDebt | null }>("update_debt", {
      id,
      updates,
    });
    return res.debt || null;
  }

  const local = await readLocalDb();
  const idx = local.debts.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  local.debts[idx] = { ...local.debts[idx], ...updates };
  await writeLocalDb(local);
  return local.debts[idx];
}

export async function sheetDeleteDebt(id: string): Promise<void> {
  const db = await readSpreadsheetDb();
  const hasApproved = db.payments.some((p) => p.debt_id === id && p.status === "APPROVED");
  if (hasApproved) {
    throw new Error("Cannot delete a debt that already has approved payments.");
  }

  if (getGoogleSheetsUrl()) {
    await callGoogleSheets("delete_debt", { id });
    return;
  }

  const local = await readLocalDb();
  const removedPayIds = new Set(local.payments.filter((p) => p.debt_id === id).map((p) => p.id));
  local.debts = local.debts.filter((d) => d.id !== id);
  local.payments = local.payments.filter((p) => p.debt_id !== id);
  local.payment_logs = local.payment_logs.filter((l) => !removedPayIds.has(l.payment_id));
  await writeLocalDb(local);
}

export async function sheetSubmitPayment(input: {
  debt_id: string;
  transaction_code: string;
  amount: number;
  proof_url: string;
  proof_type: string;
  ocr_result: OcrResult | null;
  source_method: "manual" | "share_target";
  shared_note: string | null;
  idempotency_key: string;
}): Promise<{ duplicate: boolean; payment: SheetPayment }> {
  const db = await readSpreadsheetDb();

  if (input.idempotency_key) {
    const dup = db.payments.find((p) => p.idempotency_key === input.idempotency_key);
    if (dup) return { duplicate: true, payment: dup };
  }

  const debt = db.debts.find((d) => d.id === input.debt_id);
  if (!debt) throw new Error("DEBT_NOT_FOUND: Selected debt does not exist.");

  const profile = db.profiles.find((p) => p.id === debt.profile_id);
  if (!profile || !profile.is_active) {
    throw new Error("PROFILE_INACTIVE: This profile is inactive.");
  }

  const approved = db.payments
    .filter((p) => p.debt_id === debt.id && p.status === "APPROVED")
    .reduce((acc, p) => acc + Number(p.amount), 0);
  const pending = db.payments
    .filter((p) => p.debt_id === debt.id && p.status === "PENDING")
    .reduce((acc, p) => acc + Number(p.amount), 0);

  const available = Number(debt.original_amount) - approved - pending;
  if (available <= 0) {
    throw new Error("NO_AVAILABLE_BALANCE: This debt is already paid or covered by pending submissions.");
  }
  if (input.amount > available) {
    throw new Error(
      `OVERPAYMENT_BLOCKED: Amount exceeds available remaining balance (${available} available after pending payments).`
    );
  }

  const now = new Date().toISOString();
  const payment: SheetPayment = {
    id: crypto.randomUUID(),
    debt_id: input.debt_id,
    transaction_code: input.transaction_code,
    amount: input.amount,
    proof_url: input.proof_url,
    proof_type: input.proof_type,
    ocr_result: input.ocr_result,
    source_method: input.source_method,
    shared_note: input.shared_note,
    status: "PENDING",
    rejection_note: null,
    idempotency_key: input.idempotency_key,
    created_at: now,
    verified_at: null,
    verified_by: null,
  };

  const logEntry: SheetPaymentLog = {
    id: crypto.randomUUID(),
    payment_id: payment.id,
    admin_id: null,
    action: "SUBMITTED",
    notes: `Submitted via ${input.source_method} for amount ${input.amount}.`,
    created_at: now,
  };

  if (getGoogleSheetsUrl()) {
    await callGoogleSheets("submit_payment", { payment, log: logEntry });
    return { duplicate: false, payment };
  }

  const local = await readLocalDb();
  local.payments.unshift(payment);
  local.payment_logs.unshift(logEntry);
  await writeLocalDb(local);
  return { duplicate: false, payment };
}

export async function sheetApprovePayment(
  paymentId: string,
  adminId: string,
  notes?: string
): Promise<SheetPayment> {
  const db = await readSpreadsheetDb();
  const payment = db.payments.find((p) => p.id === paymentId);
  if (!payment) throw new Error("Payment not found.");
  if (payment.status !== "PENDING") {
    throw new Error(`Payment is already ${payment.status} and cannot be approved again.`);
  }

  const debt = db.debts.find((d) => d.id === payment.debt_id);
  if (!debt) throw new Error("Parent debt not found.");

  const approvedSum = db.payments
    .filter((p) => p.debt_id === payment.debt_id && p.status === "APPROVED")
    .reduce((acc, p) => acc + Number(p.amount), 0);
  const remaining = Number(debt.original_amount) - approvedSum;

  if (Number(payment.amount) > remaining) {
    throw new Error(`Overpayment prevented: approving ${payment.amount} exceeds remaining balance (${remaining}).`);
  }

  const now = new Date().toISOString();
  const updated: SheetPayment = {
    ...payment,
    status: "APPROVED",
    verified_at: now,
    verified_by: adminId,
    rejection_note: null,
  };
  const logEntry: SheetPaymentLog = {
    id: crypto.randomUUID(),
    payment_id: payment.id,
    admin_id: adminId,
    action: "APPROVED",
    notes: notes?.trim() || `Approved payment of ${payment.amount}. Remaining balance: ${remaining - Number(payment.amount)}.`,
    created_at: now,
  };

  if (getGoogleSheetsUrl()) {
    await callGoogleSheets("approve_payment", { payment: updated, log: logEntry });
    return updated;
  }

  const local = await readLocalDb();
  const idx = local.payments.findIndex((p) => p.id === paymentId);
  local.payments[idx] = updated;
  local.payment_logs.unshift(logEntry);
  await writeLocalDb(local);
  return updated;
}

export async function sheetRejectPayment(
  paymentId: string,
  adminId: string,
  rejectionNote: string
): Promise<SheetPayment> {
  const db = await readSpreadsheetDb();
  const payment = db.payments.find((p) => p.id === paymentId);
  if (!payment) throw new Error("Payment not found.");
  if (payment.status !== "PENDING") {
    throw new Error(`Payment is already ${payment.status} and cannot be rejected.`);
  }

  const now = new Date().toISOString();
  const updated: SheetPayment = {
    ...payment,
    status: "REJECTED",
    rejection_note: rejectionNote,
    verified_at: now,
    verified_by: adminId,
  };
  const logEntry: SheetPaymentLog = {
    id: crypto.randomUUID(),
    payment_id: payment.id,
    admin_id: adminId,
    action: "REJECTED",
    notes: rejectionNote,
    created_at: now,
  };

  if (getGoogleSheetsUrl()) {
    await callGoogleSheets("reject_payment", { payment: updated, log: logEntry });
    return updated;
  }

  const local = await readLocalDb();
  const idx = local.payments.findIndex((p) => p.id === paymentId);
  local.payments[idx] = updated;
  local.payment_logs.unshift(logEntry);
  await writeLocalDb(local);
  return updated;
}

export async function sheetDeletePayment(paymentId: string): Promise<boolean> {
  const db = await readSpreadsheetDb();
  const payment = db.payments.find((p) => p.id === paymentId);
  if (!payment) return false;

  if (getGoogleSheetsUrl()) {
    await callGoogleSheets("delete_payment", { id: paymentId });
    return true;
  }

  const local = await readLocalDb();
  const parentDebt = local.debts.find((d) => d.id === payment.debt_id);
  local.payments = local.payments.filter((p) => p.id !== paymentId);
  local.payment_logs = local.payment_logs.filter((l) => l.payment_id !== paymentId);

  // If the deleted payment belonged to a one-off guest entry with no other payments, clean it up
  if (parentDebt) {
    const profile = local.profiles.find((p) => p.id === parentDebt.profile_id);
    const otherPaymentsForDebt = local.payments.some((p) => p.debt_id === parentDebt.id);
    if (profile?.is_guest && !otherPaymentsForDebt) {
      local.debts = local.debts.filter((d) => d.id !== parentDebt.id);
      const otherDebtsForProfile = local.debts.some((d) => d.profile_id === profile.id);
      if (!otherDebtsForProfile) {
        local.profiles = local.profiles.filter((p) => p.id !== profile.id);
      }
    }
  }

  await writeLocalDb(local);
  return true;
}

export async function sheetUpdateSettings(
  updates: Partial<AdminSettings>
): Promise<AdminSettings> {
  const db = await readSpreadsheetDb();
  const merged: AdminSettings = {
    ...db.settings,
    ...updates,
    updated_at: new Date().toISOString(),
  };

  if (getGoogleSheetsUrl()) {
    await callGoogleSheets("update_settings", { settings: merged });
    return merged;
  }

  const local = await readLocalDb();
  local.settings = merged;
  await writeLocalDb(local);
  return merged;
}
