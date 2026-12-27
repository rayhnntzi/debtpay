import "server-only";
import { getStorageMode, readSpreadsheetDb } from "@/lib/sheet-db";
import {
  computeDebtStatus,
  type AdminSettings,
  type ProfileSummary,
  type PublicDebtItem,
  type PublicPaymentRecord,
  type PublicProfileDetail,
} from "@/lib/types";

export function isBackendReady(): boolean {
  return true;
}

export async function getPublicSettings(): Promise<{
  configured: boolean;
  storageMode: "google_sheets" | "local_spreadsheet";
  settings: AdminSettings;
}> {
  const db = await readSpreadsheetDb();
  return {
    configured: true,
    storageMode: getStorageMode(),
    settings: {
      ...db.settings,
      qris_image_url: db.settings.qris_image_url || "/qris-default.jpg",
      currency_code: db.settings.currency_code === "USD" ? "USD" : "IDR",
    },
  };
}

export async function getPublicPeopleSummary(search?: string): Promise<{
  configured: boolean;
  storageMode: "google_sheets" | "local_spreadsheet";
  error: string | null;
  currency_code: string;
  people: ProfileSummary[];
}> {
  try {
    const db = await readSpreadsheetDb();
    const activeProfiles = db.profiles
      .filter((p) => p.is_active && !p.is_guest)
      .sort((a, b) => a.full_name.localeCompare(b.full_name));

    const debtToProfile = new Map<string, string>();
    const totalsByProfile = new Map<
      string,
      { debtCount: number; original: number; approved: number; pending: number }
    >();

    for (const p of activeProfiles) {
      totalsByProfile.set(p.id, { debtCount: 0, original: 0, approved: 0, pending: 0 });
    }

    for (const d of db.debts) {
      debtToProfile.set(d.id, d.profile_id);
      const entry = totalsByProfile.get(d.profile_id);
      if (entry) {
        entry.debtCount += 1;
        entry.original += Number(d.original_amount) || 0;
      }
    }

    for (const pay of db.payments) {
      const profileId = debtToProfile.get(pay.debt_id);
      if (!profileId) continue;
      const entry = totalsByProfile.get(profileId);
      if (!entry) continue;
      if (pay.status === "APPROVED") entry.approved += Number(pay.amount) || 0;
      if (pay.status === "PENDING") entry.pending += Number(pay.amount) || 0;
    }

    const query = (search || "").trim().toLowerCase();
    const people: ProfileSummary[] = activeProfiles
      .filter((p) => (!query ? true : p.full_name.toLowerCase().includes(query)))
      .map((p) => {
        const agg = totalsByProfile.get(p.id) || {
          debtCount: 0,
          original: 0,
          approved: 0,
          pending: 0,
        };
        const remaining = Math.max(agg.original - agg.approved, 0);
        const available = Math.max(agg.original - agg.approved - agg.pending, 0);
        const pct =
          agg.original > 0 ? Math.min(100, Math.round((agg.approved / agg.original) * 100)) : 0;

        return {
          id: p.id,
          full_name: p.full_name,
          is_active: p.is_active,
          created_at: p.created_at,
          debt_count: agg.debtCount,
          original_total: agg.original,
          approved_total: agg.approved,
          pending_total: agg.pending,
          remaining_total: remaining,
          available_to_pay: available,
          paid_percentage: pct,
          status: computeDebtStatus(agg.original, agg.approved, agg.pending),
        };
      });

    return {
      configured: true,
      storageMode: getStorageMode(),
      error: null,
      currency_code: db.settings.currency_code || "IDR",
      people,
    };
  } catch {
    return {
      configured: true,
      storageMode: getStorageMode(),
      error: "Unable to read spreadsheet data right now.",
      currency_code: "IDR",
      people: [],
    };
  }
}

export async function getPublicProfileDetail(profileId: string): Promise<{
  configured: boolean;
  data: PublicProfileDetail | null;
  error: string | null;
}> {
  try {
    const db = await readSpreadsheetDb();
    const profile = db.profiles.find((p) => p.id === profileId && p.is_active);
    if (!profile) {
      return { configured: true, data: null, error: "Person not found." };
    }

    const debts = db.debts
      .filter((d) => d.profile_id === profileId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const debtIdSet = new Set(debts.map((d) => d.id));
    const debtDescMap = new Map(debts.map((d) => [d.id, d.description]));

    // Strictly omit proof_url from public responses!
    const rawPayments = db.payments
      .filter((pay) => debtIdSet.has(pay.debt_id))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const approvedByDebt = new Map<string, number>();
    const pendingByDebt = new Map<string, number>();
    for (const pay of rawPayments) {
      const amt = Number(pay.amount) || 0;
      if (pay.status === "APPROVED") {
        approvedByDebt.set(pay.debt_id, (approvedByDebt.get(pay.debt_id) || 0) + amt);
      } else if (pay.status === "PENDING") {
        pendingByDebt.set(pay.debt_id, (pendingByDebt.get(pay.debt_id) || 0) + amt);
      }
    }

    let originalTotal = 0;
    let approvedTotal = 0;
    let pendingTotal = 0;

    const debtItems: PublicDebtItem[] = debts.map((d) => {
      const orig = Number(d.original_amount) || 0;
      const app = approvedByDebt.get(d.id) || 0;
      const pend = pendingByDebt.get(d.id) || 0;
      originalTotal += orig;
      approvedTotal += app;
      pendingTotal += pend;

      return {
        id: d.id,
        profile_id: d.profile_id,
        description: d.description,
        original_amount: orig,
        approved_amount: app,
        pending_amount: pend,
        remaining_amount: Math.max(orig - app, 0),
        available_to_pay: Math.max(orig - app - pend, 0),
        due_date: d.due_date,
        created_at: d.created_at,
        status: computeDebtStatus(orig, app, pend),
      };
    });

    const payments: PublicPaymentRecord[] = rawPayments.map((pay) => ({
      id: pay.id,
      debt_id: pay.debt_id,
      debt_description: debtDescMap.get(pay.debt_id) || "Payment",
      transaction_code: pay.transaction_code,
      amount: Number(pay.amount) || 0,
      proof_type: pay.proof_type,
      source_method: pay.source_method,
      status: pay.status,
      rejection_note: pay.rejection_note,
      created_at: pay.created_at,
      verified_at: pay.verified_at,
    }));

    const remainingTotal = Math.max(originalTotal - approvedTotal, 0);
    const availableToPay = Math.max(originalTotal - approvedTotal - pendingTotal, 0);
    const paidPct =
      originalTotal > 0 ? Math.min(100, Math.round((approvedTotal / originalTotal) * 100)) : 0;

    return {
      configured: true,
      error: null,
      data: {
        profile: {
          id: profile.id,
          full_name: profile.full_name,
          is_active: profile.is_active,
          created_at: profile.created_at,
        },
        totals: {
          original_total: originalTotal,
          approved_total: approvedTotal,
          pending_total: pendingTotal,
          remaining_total: remainingTotal,
          available_to_pay: availableToPay,
          paid_percentage: paidPct,
          status: computeDebtStatus(originalTotal, approvedTotal, pendingTotal),
        },
        debts: debtItems,
        payments,
        currency_code: db.settings.currency_code || "IDR",
      },
    };
  } catch {
    return { configured: true, data: null, error: "Failed to load debt details." };
  }
}

export async function getPublicDebtSummary(debtId: string): Promise<{
  configured: boolean;
  error: string | null;
  data: {
    debt: PublicDebtItem;
    profile: { id: string; full_name: string };
    settings: AdminSettings;
  } | null;
}> {
  try {
    const db = await readSpreadsheetDb();
    const debt = db.debts.find((d) => d.id === debtId);
    if (!debt) return { configured: true, error: "Debt not found.", data: null };

    const profile = db.profiles.find((p) => p.id === debt.profile_id && p.is_active);
    if (!profile) return { configured: true, error: "Profile is inactive.", data: null };

    let approved = 0;
    let pending = 0;
    for (const pay of db.payments) {
      if (pay.debt_id !== debtId) continue;
      if (pay.status === "APPROVED") approved += Number(pay.amount) || 0;
      if (pay.status === "PENDING") pending += Number(pay.amount) || 0;
    }

    const orig = Number(debt.original_amount) || 0;
    return {
      configured: true,
      error: null,
      data: {
        debt: {
          id: debt.id,
          profile_id: debt.profile_id,
          description: debt.description,
          original_amount: orig,
          approved_amount: approved,
          pending_amount: pending,
          remaining_amount: Math.max(orig - approved, 0),
          available_to_pay: Math.max(orig - approved - pending, 0),
          due_date: debt.due_date,
          created_at: debt.created_at,
          status: computeDebtStatus(orig, approved, pending),
        },
        profile: { id: profile.id, full_name: profile.full_name },
        settings: {
          ...db.settings,
          qris_image_url: db.settings.qris_image_url || "/qris-default.jpg",
        },
      },
    };
  } catch {
    return { configured: true, error: "Failed to load debt data.", data: null };
  }
}

export async function getPublicPaymentStatus(transactionCode: string): Promise<{
  configured: boolean;
  error: string | null;
  payment: {
    transaction_code: string;
    profile_name: string;
    debt_description: string;
    debt_id: string;
    profile_id: string;
    amount: number;
    proof_type: string;
    source_method: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    rejection_note: string | null;
    created_at: string;
    verified_at: string | null;
    currency_code: string;
  } | null;
}> {
  try {
    const db = await readSpreadsheetDb();
    const code = transactionCode.toUpperCase().trim();
    const pay = db.payments.find((p) => p.transaction_code.toUpperCase() === code);
    if (!pay) {
      return { configured: true, error: "Transaction not found.", payment: null };
    }
    const debt = db.debts.find((d) => d.id === pay.debt_id);
    const profile = debt ? db.profiles.find((p) => p.id === debt.profile_id) : null;

    return {
      configured: true,
      error: null,
      payment: {
        transaction_code: pay.transaction_code,
        profile_name: profile?.full_name || "Unknown",
        debt_description: debt?.description || "Payment",
        debt_id: pay.debt_id,
        profile_id: debt?.profile_id || "",
        amount: Number(pay.amount) || 0,
        proof_type: pay.proof_type,
        source_method: pay.source_method,
        status: pay.status,
        rejection_note: pay.rejection_note,
        created_at: pay.created_at,
        verified_at: pay.verified_at,
        currency_code: db.settings.currency_code || "IDR",
      },
    };
  } catch {
    return { configured: true, error: "Failed to check transaction status.", payment: null };
  }
}

export async function getAllPublicDebtsForPicker(): Promise<{
  configured: boolean;
  currency_code: string;
  items: Array<{
    debt_id: string;
    profile_id: string;
    profile_name: string;
    description: string;
    available_to_pay: number;
    remaining_amount: number;
  }>;
}> {
  const db = await readSpreadsheetDb();
  const profileMap = new Map(
    db.profiles.filter((p) => p.is_active && !p.is_guest).map((p) => [p.id, p])
  );

  const approvedByDebt = new Map<string, number>();
  const pendingByDebt = new Map<string, number>();
  for (const pay of db.payments) {
    const amt = Number(pay.amount) || 0;
    if (pay.status === "APPROVED") {
      approvedByDebt.set(pay.debt_id, (approvedByDebt.get(pay.debt_id) || 0) + amt);
    } else if (pay.status === "PENDING") {
      pendingByDebt.set(pay.debt_id, (pendingByDebt.get(pay.debt_id) || 0) + amt);
    }
  }

  const items = db.debts
    .filter((d) => profileMap.has(d.profile_id))
    .map((d) => {
      const p = profileMap.get(d.profile_id)!;
      const orig = Number(d.original_amount) || 0;
      const app = approvedByDebt.get(d.id) || 0;
      const pend = pendingByDebt.get(d.id) || 0;
      return {
        debt_id: d.id,
        profile_id: d.profile_id,
        profile_name: p.full_name,
        description: d.description,
        remaining_amount: Math.max(orig - app, 0),
        available_to_pay: Math.max(orig - app - pend, 0),
      };
    })
    .filter((item) => item.available_to_pay > 0);

  return {
    configured: true,
    currency_code: db.settings.currency_code || "IDR",
    items,
  };
}
