import { z } from "zod";

export const uuidSchema = z.string().uuid("Invalid ID format.");

export const profileInputSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name is too long."),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long.")
    .optional()
    .nullable(),
  is_active: z.boolean().optional(),
});

export const debtCreateSchema = z.object({
  profile_id: uuidSchema,
  description: z
    .string()
    .trim()
    .min(2, "Description must be at least 2 characters.")
    .max(240, "Description is too long."),
  original_amount: z
    .number()
    .int("Amount must be a whole number.")
    .positive("Amount must be greater than 0.")
    .max(10_000_000_000, "Amount exceeds supported maximum."),
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .optional()
    .nullable(),
});

export const debtUpdateSchema = z.object({
  description: z
    .string()
    .trim()
    .min(2, "Description must be at least 2 characters.")
    .max(240, "Description is too long.")
    .optional(),
  original_amount: z
    .number()
    .int("Amount must be a whole number.")
    .positive("Amount must be greater than 0.")
    .max(10_000_000_000, "Amount exceeds supported maximum.")
    .optional(),
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .optional()
    .nullable(),
});

export const paymentAmountSchema = z.coerce
  .number()
  .int("Payment amount must be a whole number.")
  .positive("Payment amount must be greater than 0.")
  .max(10_000_000_000, "Payment amount exceeds supported maximum.");

export const ocrResultSchema = z
  .object({
    raw_text: z.string().max(4000).default(""),
    detected_amount: z.number().int().positive().nullable().default(null),
    detected_date: z.string().max(60).nullable().default(null),
    detected_time: z.string().max(40).nullable().default(null),
    detected_merchant: z.string().max(120).nullable().default(null),
    detected_reference: z.string().max(64).nullable().default(null),
    confidence: z.number().min(0).max(100).nullable().default(null),
    scanned_at: z.string().max(50).default(() => new Date().toISOString()),
  })
  .nullable()
  .optional();

export const rejectPaymentSchema = z.object({
  rejection_note: z
    .string()
    .trim()
    .min(3, "Please enter a clear rejection reason (at least 3 characters).")
    .max(500, "Rejection note must be 500 characters or fewer."),
});

export const approvePaymentSchema = z.object({
  notes: z.string().trim().max(500).optional(),
});

export const transactionCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^DP-\d{8}-[A-Z0-9]{6}$/, "Transaction ID should look like DP-YYYYMMDD-XXXXXX.");
