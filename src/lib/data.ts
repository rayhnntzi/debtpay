import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured, isSupabaseEnvConfigured } from "@/lib/supabase/server";
import {
  computeDebtStatus,
  type AdminSettings,
  type ProfileSummary,
  type PublicDebtItem,
  type PublicPaymentRecord,
  type PublicProfileDetail,
} from "@/lib/types";

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  id: "default",
  qris_image_url: "/qris-default.jpg",
  merchant_name: "RAYHAN ATHIYYA ALFARIZI, AHLI CHIROPRACTIC",
  nmid: "ID1025455994695",
  payment_instructions:
    "1. Open your mobile banking or e-wallet app.\n2. Choose Scan QR / QRIS and scan the code shown above.\n3. Enter the exact payment amount manually (this is a static QRIS).\n4. Verify the payee name matches before paying.\n5. Share or upload the transaction receipt to DebtPay as proof.",
  currency_code: "IDR",
  updated_at: new Date(0).toISOString(),
};

export function isBackendReady(): boolean {
  return isSupabaseEnvConfigured() && isSupabaseAdminConfigured();
}

export async function getPublicSettings(): Promise<{
  configured: boolean;
  settings: AdminSettings;
}> {
  if (!isBackendReady()) {
    return { configured: false, settings: DEFAULT_ADMIN_SETTINGS };
  }

  try {
    const db = createAdminSupabaseClient();
    const { data, error } = await db
      .from("admin_settings")
      .select("id, qris_image_url, merchant_name, nmid, payment_instructions, currency_code, updated_at")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return { configured: true, settings: DEFAULT_ADMIN_SETTINGS };
    }

    return {
      configured: true,
      settings: {
        ...data,
        qris_image_url: data.qris_image_url || "/qris-default.jpg",
        currency_code: data.currency_code === "USD" ? "USD" : "IDR",
      } as AdminSettings,
    };
  } catch {
    return { configured: false, settings: DEFAULT_ADMIN_SETTINGS };
  }
}

export async function getPublicPeopleSummary(search?: string): Promise<{
  configured: boolean;
  error: string | null;
  currency_code: string;
  people: ProfileSummary[];
}> {
  if (!isBackendReady()) {
    return {
      configured: false,
      error: null,
      currency_code: "IDR",
      people: [],
    };
  }

  try {
    const db = createAdminSupabaseClient();

    const [{ data: profiles, error: pErr }, { data: debts, error: dErr }, { data: payments, error: payErr }, settingsRes] =
      await Promise.all([
        db
          .from("profiles")
          .select("id, full_name, is_active, created_at")
          .eq("is_active", true)
          .order("full_name", { ascending: true }),
        db.from("debts").select("id, profile_id, original_amount"),
        db.from("payments").select("debt_id, amount, status"),
        getPublicSettings(),
      ]);

    if (pErr || dErr || payErr) {
      return {
        configured: true,
        error: "Unable to load debt records right now. Check that SQL migrations have been executed.",
        currency_code: settingsRes.settings.currency_code,
        people: [],
      };
    }

    const debtToProfile = new Map<string, string>();
    const totalsByProfile = new Map<
      string,
      { debtCount: number; original: number; approved: number; pending: number }
    >();

    for (const p of profiles || []) {
      totalsByProfile.set(p.id, { debtCount: 0, original: 0, approved: 0, pending: 0 });
    }

    for (const d of debts || []) {
      debtToProfile.set(d.id, d.profile_id);
      const entry = totalsByProfile.get(d.profile_id);
      if (entry) {
        entry.debtCount += 1;
        entry.original += Number(d.original_amount) || 0;
      }
    }

    for (const pay of payments || []) {
      const profileId = debtToProfile.get(pay.debt_id);
      if (!profileId) continue;
      const entry = totalsByProfile.get(profileId);
      if (!entry) continue;
      if (pay.status === "APPROVED") entry.approved += Number(pay.amount) || 0;
      if (pay.status === "PENDING") entry.pending += Number(pay.amount) || 0;
    }

    const query = (search || "").trim().toLowerCase();

    const people: ProfileSummary[] = (profiles || [])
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
      error: null,
      currency_code: settingsRes.settings.currency_code,
      people,
    };
  } catch {
    return {
      configured: true,
      error: "Unexpected error while loading debt records.",
      currency_code: "IDR",
      people: [],
    };
  }
}

export async function getPublicProfileDetail(
  profileId: string
): Promise<{ configured: boolean; data: PublicProfileDetail | null; error: string | null }> {
  if (!isBackendReady()) {
    return { configured: false, data: null, error: null };
  }

  try {
    const db = createAdminSupabaseClient();
    const [{ data: profile, error: pErr }, { data: debts, error: dErr }, settingsRes] =
      await Promise.all([
        db
          .from("profiles")
          .select("id, full_name, is_active, created_at")
          .eq("id", profileId)
          .eq("is_active", true)
          .maybeSingle(),
        db
          .from("debts")
          .select("id, profile_id, description, original_amount, due_date, created_at")
          .eq("profile_id", profileId)
          .order("created_at", { ascending: false }),
        getPublicSettings(),
      ]);

    if (pErr || dErr) {
      return { configured: true, data: null, error: "Could not load debt details." };
    }
    if (!profile) {
      return { configured: true, data: null, error: "Person not found." };
    }

    const debtIds = (debts || []).map((d) => d.id);
    const debtDescMap = new Map<string, string>();
    for (const d of debts || []) debtDescMap.set(d.id, d.description);

    let rawPayments: Array<{
      id: string;
      debt_id: string;
      transaction_code: string;
      amount: number;
      proof_type: string;
      source_method: string;
      status: string;
      rejection_note: string | null;
      created_at: string;
      verified_at: string | null;
    }> = [];

    if (debtIds.length > 0) {
      // Strictly omit proof_url from public responses!
      const { data: payData } = await db
        .from("payments")
        .select(
          "id, debt_id, transaction_code, amount, proof_type, source_method, status, rejection_note, created_at, verified_at"
        )
        .in("debt_id", debtIds)
        .order("created_at", { ascending: false });
      rawPayments = payData || [];
    }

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

    const debtItems: PublicDebtItem[] = (debts || []).map((d) => {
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
      debt_description: debtDescMap.get(pay.debt_id) || "Debt item",
      transaction_code: pay.transaction_code,
      amount: Number(pay.amount) || 0,
      proof_type: pay.proof_type,
      source_method: pay.source_method === "share_target" ? "share_target" : "manual",
      status: pay.status as PublicPaymentRecord["status"],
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
        profile,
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
        currency_code: settingsRes.settings.currency_code,
      },
    };
  } catch {
    return { configured: true, data: null, error: "Unexpected error loading profile." };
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
  if (!isBackendReady()) {
    return { configured: false, error: null, data: null };
  }

  try {
    const db = createAdminSupabaseClient();
    const [{ data: debt, error: dErr }, settingsRes] = await Promise.all([
      db
        .from("debts")
        .select("id, profile_id, description, original_amount, due_date, created_at, profiles(id, full_name, is_active)")
        .eq("id", debtId)
        .maybeSingle(),
      getPublicSettings(),
    ]);

    if (dErr || !debt) {
      return { configured: true, error: "Debt record not found.", data: null };
    }

    const joinedProfile = Array.isArray(debt.profiles) ? debt.profiles[0] : debt.profiles;
    if (!joinedProfile || !joinedProfile.is_active) {
      return { configured: true, error: "This profile is inactive.", data: null };
    }

    const { data: payments } = await db
      .from("payments")
      .select("amount, status")
      .eq("debt_id", debtId);

    let approved = 0;
    let pending = 0;
    for (const pay of payments || []) {
      const amt = Number(pay.amount) || 0;
      if (pay.status === "APPROVED") approved += amt;
      if (pay.status === "PENDING") pending += amt;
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
        profile: {
          id: joinedProfile.id,
          full_name: joinedProfile.full_name,
        },
        settings: settingsRes.settings,
      },
    };
  } catch {
    return { configured: true, error: "Unable to load debt details.", data: null };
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
  if (!isBackendReady()) {
    return { configured: false, error: null, payment: null };
  }

  try {
    const db = createAdminSupabaseClient();
    const [{ data, error }, settingsRes] = await Promise.all([
      db
        .from("payments")
        .select(
          "transaction_code, debt_id, amount, proof_type, source_method, status, rejection_note, created_at, verified_at, debts(description, profile_id, profiles(full_name))"
        )
        .eq("transaction_code", transactionCode.toUpperCase().trim())
        .maybeSingle(),
      getPublicSettings(),
    ]);

    if (error || !data) {
      return { configured: true, error: "No transaction found with that ID.", payment: null };
    }

    const debt = Array.isArray(data.debts) ? data.debts[0] : data.debts;
    const profile = debt ? (Array.isArray(debt.profiles) ? debt.profiles[0] : debt.profiles) : null;

    return {
      configured: true,
      error: null,
      payment: {
        transaction_code: data.transaction_code,
        profile_name: profile?.full_name || "Unknown",
        debt_description: debt?.description || "Debt payment",
        debt_id: data.debt_id,
        profile_id: debt?.profile_id || "",
        amount: Number(data.amount) || 0,
        proof_type: data.proof_type,
        source_method: data.source_method,
        status: data.status as "PENDING" | "APPROVED" | "REJECTED",
        rejection_note: data.rejection_note,
        created_at: data.created_at,
        verified_at: data.verified_at,
        currency_code: settingsRes.settings.currency_code,
      },
    };
  } catch {
    return { configured: true, error: "Unable to look up transaction right now.", payment: null };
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
  if (!isBackendReady()) {
    return { configured: false, currency_code: "IDR", items: [] };
  }
  const db = createAdminSupabaseClient();
  const [{ data: debts }, { data: payments }, settingsRes] = await Promise.all([
    db
      .from("debts")
      .select("id, profile_id, description, original_amount, profiles!inner(full_name, is_active)")
      .eq("profiles.is_active", true)
      .order("created_at", { ascending: false }),
    db.from("payments").select("debt_id, amount, status"),
    getPublicSettings(),
  ]);

  const approvedByDebt = new Map<string, number>();
  const pendingByDebt = new Map<string, number>();
  for (const pay of payments || []) {
    const amt = Number(pay.amount) || 0;
    if (pay.status === "APPROVED") {
      approvedByDebt.set(pay.debt_id, (approvedByDebt.get(pay.debt_id) || 0) + amt);
    } else if (pay.status === "PENDING") {
      pendingByDebt.set(pay.debt_id, (pendingByDebt.get(pay.debt_id) || 0) + amt);
    }
  }

  const items = (debts || [])
    .map((d) => {
      const p = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
      const orig = Number(d.original_amount) || 0;
      const app = approvedByDebt.get(d.id) || 0;
      const pend = pendingByDebt.get(d.id) || 0;
      return {
        debt_id: d.id,
        profile_id: d.profile_id,
        profile_name: p?.full_name || "Unknown",
        description: d.description,
        remaining_amount: Math.max(orig - app, 0),
        available_to_pay: Math.max(orig - app - pend, 0),
      };
    })
    .filter((item) => item.available_to_pay > 0);

  return {
    configured: true,
    currency_code: settingsRes.settings.currency_code,
    items,
  };
}
