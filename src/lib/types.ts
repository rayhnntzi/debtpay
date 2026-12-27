export type PaymentStatus = "PENDING" | "APPROVED" | "REJECTED";
export type DebtStatus = "PAID" | "PARTIAL" | "PENDING_REVIEW" | "UNPAID";

export interface OcrResult {
  raw_text: string;
  detected_amount: number | null;
  detected_date: string | null;
  detected_time: string | null;
  detected_merchant: string | null;
  detected_reference: string | null;
  confidence: number | null;
  scanned_at: string;
}

export interface ProfileSummary {
  id: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  debt_count: number;
  original_total: number;
  approved_total: number;
  pending_total: number;
  remaining_total: number;
  available_to_pay: number;
  paid_percentage: number;
  status: DebtStatus;
}

export interface PublicDebtItem {
  id: string;
  profile_id: string;
  description: string;
  original_amount: number;
  approved_amount: number;
  pending_amount: number;
  remaining_amount: number;
  available_to_pay: number;
  due_date: string | null;
  created_at: string;
  status: DebtStatus;
}

export interface PublicPaymentRecord {
  id: string;
  debt_id: string;
  debt_description?: string;
  transaction_code: string;
  amount: number;
  proof_type: string;
  source_method: "manual" | "share_target";
  status: PaymentStatus;
  rejection_note: string | null;
  created_at: string;
  verified_at: string | null;
}

export interface PublicProfileDetail {
  profile: {
    id: string;
    full_name: string;
    is_active: boolean;
    created_at: string;
  };
  totals: {
    original_total: number;
    approved_total: number;
    pending_total: number;
    remaining_total: number;
    available_to_pay: number;
    paid_percentage: number;
    status: DebtStatus;
  };
  debts: PublicDebtItem[];
  payments: PublicPaymentRecord[];
  currency_code: string;
}

export interface AdminSettings {
  id: string;
  qris_image_url: string | null;
  merchant_name: string;
  nmid: string | null;
  payment_instructions: string;
  currency_code: "IDR" | "USD";
  updated_at: string;
}

export interface AdminPaymentRecord extends PublicPaymentRecord {
  proof_url: string;
  ocr_result: OcrResult | null;
  shared_note: string | null;
  verified_by: string | null;
  debt_original_amount: number;
  profile_id: string;
  profile_name: string;
  logs: Array<{
    id: string;
    action: string;
    notes: string | null;
    admin_id: string | null;
    created_at: string;
  }>;
}

export const ALLOWED_PROOF_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const ALLOWED_PROOF_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "pdf"] as const;

export const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function computeDebtStatus(
  original: number,
  approved: number,
  pending: number
): DebtStatus {
  if (original > 0 && approved >= original) return "PAID";
  if (pending > 0) return "PENDING_REVIEW";
  if (approved > 0) return "PARTIAL";
  return "UNPAID";
}
