-- DebtPay Initial Database Schema, RLS Policies, Storage Buckets, and Atomic RPCs
-- Run this SQL file in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query).

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Admin allow-list table (links Supabase Auth users to DebtPay Admin privileges)
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'superadmin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Helper function used across RLS policies and RPCs
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
  );
$$;

-- 3. Core Tables
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.debts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 2),
  original_amount BIGINT NOT NULL CHECK (original_amount > 0),
  due_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  debt_id UUID NOT NULL REFERENCES public.debts(id) ON DELETE CASCADE,
  transaction_code TEXT NOT NULL UNIQUE,
  amount BIGINT NOT NULL CHECK (amount > 0),
  -- Stores the private Supabase Storage object path (e.g. proofs/<debt_id>/<uuid>.jpg), never a public URL
  proof_url TEXT NOT NULL,
  proof_type TEXT NOT NULL CHECK (proof_type IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  ocr_result JSONB,
  source_method TEXT NOT NULL DEFAULT 'manual' CHECK (source_method IN ('manual', 'share_target')),
  shared_note TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  rejection_note TEXT,
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.payment_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN ('SUBMITTED', 'APPROVED', 'REJECTED', 'OCR_UPDATED', 'NOTE_UPDATED')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  qris_image_url TEXT,
  merchant_name TEXT NOT NULL DEFAULT 'RAYHAN ATHIYYA ALFARIZI, AHLI CHIROPRACTIC',
  nmid TEXT DEFAULT 'ID1025455994695',
  payment_instructions TEXT NOT NULL DEFAULT E'1. Open your mobile banking or e-wallet app.\n2. Choose Scan QR / QRIS and scan the code shown above.\n3. Enter the exact payment amount manually (this is a static QRIS).\n4. Verify the merchant name matches before confirming.\n5. Save or share the payment receipt back to DebtPay as proof.',
  currency_code TEXT NOT NULL DEFAULT 'IDR' CHECK (currency_code IN ('IDR', 'USD')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for query performance
CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON public.profiles USING gin (to_tsvector('simple', full_name));
CREATE INDEX IF NOT EXISTS idx_debts_profile_id ON public.debts(profile_id);
CREATE INDEX IF NOT EXISTS idx_payments_debt_id ON public.payments(debt_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON public.payments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_transaction_code ON public.payments(transaction_code);
CREATE INDEX IF NOT EXISTS idx_payment_logs_payment_id ON public.payment_logs(payment_id);

-- 4. Row Level Security (RLS)
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

-- admin_users: only admins can read their own or all rows; managed manually via SQL editor or superadmin
DROP POLICY IF EXISTS "Admins can read admin_users" ON public.admin_users;
CREATE POLICY "Admins can read admin_users"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- profiles: public CANNOT directly query phone numbers; public reads aggregated data via SECURITY DEFINER RPC.
-- Admins have full CRUD.
DROP POLICY IF EXISTS "Admins full access to profiles" ON public.profiles;
CREATE POLICY "Admins full access to profiles"
  ON public.profiles FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- debts: admins have full CRUD. Public reads safe debt data via RPC/server API.
DROP POLICY IF EXISTS "Admins full access to debts" ON public.debts;
CREATE POLICY "Admins full access to debts"
  ON public.debts FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- payments: STRICTLY NO public SELECT/INSERT/UPDATE/DELETE!
-- Public submissions go through server API with service role + atomic RPC.
-- Public status lookups go through server API omitting proof_url.
DROP POLICY IF EXISTS "Admins can view payments" ON public.payments;
CREATE POLICY "Admins can view payments"
  ON public.payments FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update payments via RPC" ON public.payments;
CREATE POLICY "Admins can update payments via RPC"
  ON public.payments FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- payment_logs: admins only
DROP POLICY IF EXISTS "Admins can read payment_logs" ON public.payment_logs;
CREATE POLICY "Admins can read payment_logs"
  ON public.payment_logs FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert payment_logs" ON public.payment_logs;
CREATE POLICY "Admins can insert payment_logs"
  ON public.payment_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- admin_settings: public can read QRIS display info; only admins can modify
DROP POLICY IF EXISTS "Public can read admin_settings" ON public.admin_settings;
CREATE POLICY "Public can read admin_settings"
  ON public.admin_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can manage admin_settings" ON public.admin_settings;
CREATE POLICY "Admins can manage admin_settings"
  ON public.admin_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5. Atomic RPC Functions (SECURITY DEFINER)

-- 5a. Submit a new payment safely (prevents overpayment including PENDING amounts & duplicate submissions)
CREATE OR REPLACE FUNCTION public.submit_payment(
  p_debt_id UUID,
  p_transaction_code TEXT,
  p_amount BIGINT,
  p_proof_url TEXT,
  p_proof_type TEXT,
  p_ocr_result JSONB DEFAULT NULL,
  p_source_method TEXT DEFAULT 'manual',
  p_shared_note TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_debt RECORD;
  v_approved BIGINT;
  v_pending BIGINT;
  v_available BIGINT;
  v_existing RECORD;
  v_inserted RECORD;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'INVALID_AMOUNT: Payment amount must be greater than zero.';
  END IF;

  IF p_proof_url IS NULL OR trim(p_proof_url) = '' THEN
    RAISE EXCEPTION 'MISSING_PROOF: Payment proof file path is required.';
  END IF;

  -- Idempotency check to prevent duplicate submissions from double-taps or network retries
  IF p_idempotency_key IS NOT NULL AND trim(p_idempotency_key) <> '' THEN
    SELECT id, transaction_code, amount, status, created_at
    INTO v_existing
    FROM public.payments
    WHERE idempotency_key = p_idempotency_key;

    IF FOUND THEN
      RETURN jsonb_build_object(
        'duplicate', true,
        'id', v_existing.id,
        'transaction_code', v_existing.transaction_code,
        'amount', v_existing.amount,
        'status', v_existing.status,
        'created_at', v_existing.created_at
      );
    END IF;
  END IF;

  -- Lock the debt row to serialize concurrent submissions against the same debt
  SELECT d.id, d.original_amount, d.profile_id, p.is_active
  INTO v_debt
  FROM public.debts d
  JOIN public.profiles p ON p.id = d.profile_id
  WHERE d.id = p_debt_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'DEBT_NOT_FOUND: The selected debt does not exist.';
  END IF;

  IF NOT v_debt.is_active THEN
    RAISE EXCEPTION 'PROFILE_INACTIVE: This person profile is inactive and cannot accept new payments.';
  END IF;

  SELECT
    COALESCE(SUM(CASE WHEN status = 'APPROVED' THEN amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN status = 'PENDING' THEN amount ELSE 0 END), 0)
  INTO v_approved, v_pending
  FROM public.payments
  WHERE debt_id = p_debt_id;

  v_available := v_debt.original_amount - v_approved - v_pending;

  IF v_available <= 0 THEN
    RAISE EXCEPTION 'NO_AVAILABLE_BALANCE: This debt is already fully paid or covered by pending submissions.';
  END IF;

  IF p_amount > v_available THEN
    RAISE EXCEPTION 'OVERPAYMENT_BLOCKED: Amount exceeds available remaining balance (% available after pending payments).', v_available;
  END IF;

  INSERT INTO public.payments (
    debt_id,
    transaction_code,
    amount,
    proof_url,
    proof_type,
    ocr_result,
    source_method,
    shared_note,
    status,
    idempotency_key
  ) VALUES (
    p_debt_id,
    p_transaction_code,
    p_amount,
    p_proof_url,
    p_proof_type,
    p_ocr_result,
    CASE WHEN p_source_method = 'share_target' THEN 'share_target' ELSE 'manual' END,
    NULLIF(trim(COALESCE(p_shared_note, '')), ''),
    'PENDING',
    NULLIF(trim(COALESCE(p_idempotency_key, '')), '')
  )
  RETURNING id, transaction_code, amount, status, created_at
  INTO v_inserted;

  INSERT INTO public.payment_logs (payment_id, admin_id, action, notes)
  VALUES (
    v_inserted.id,
    NULL,
    'SUBMITTED',
    format('Payment submitted via %s for amount %s.', p_source_method, p_amount)
  );

  RETURN jsonb_build_object(
    'duplicate', false,
    'id', v_inserted.id,
    'transaction_code', v_inserted.transaction_code,
    'amount', v_inserted.amount,
    'status', v_inserted.status,
    'created_at', v_inserted.created_at
  );
END;
$$;

-- Restrict submit_payment execution to service_role only (called exclusively by validated server API)
REVOKE ALL ON FUNCTION public.submit_payment(UUID, TEXT, BIGINT, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_payment(UUID, TEXT, BIGINT, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.submit_payment(UUID, TEXT, BIGINT, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.submit_payment(UUID, TEXT, BIGINT, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT) TO service_role;

-- 5b. Approve payment atomically (locks payment and debt rows, prevents double approval & overpayment)
CREATE OR REPLACE FUNCTION public.approve_payment(
  p_payment_id UUID,
  p_admin_id UUID DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID;
  v_payment RECORD;
  v_debt RECORD;
  v_approved BIGINT;
  v_remaining BIGINT;
BEGIN
  v_actor := COALESCE(auth.uid(), p_admin_id);

  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN: Admin access required.';
  END IF;

  IF v_actor IS NULL OR NOT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = v_actor) THEN
    RAISE EXCEPTION 'FORBIDDEN: Valid admin user ID is required.';
  END IF;

  -- Lock payment row first
  SELECT *
  INTO v_payment
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_NOT_FOUND: Payment record not found.';
  END IF;

  IF v_payment.status <> 'PENDING' THEN
    RAISE EXCEPTION 'INVALID_STATUS: Payment is already % and cannot be approved again.', v_payment.status;
  END IF;

  -- Lock parent debt row to serialize concurrent approvals
  SELECT *
  INTO v_debt
  FROM public.debts
  WHERE id = v_payment.debt_id
  FOR UPDATE;

  SELECT COALESCE(SUM(amount), 0)
  INTO v_approved
  FROM public.payments
  WHERE debt_id = v_payment.debt_id
    AND status = 'APPROVED';

  v_remaining := v_debt.original_amount - v_approved;

  IF v_payment.amount > v_remaining THEN
    RAISE EXCEPTION 'OVERPAYMENT_PREVENTED: Approving % exceeds remaining debt balance (%).', v_payment.amount, v_remaining;
  END IF;

  UPDATE public.payments
  SET
    status = 'APPROVED',
    verified_at = now(),
    verified_by = v_actor,
    rejection_note = NULL
  WHERE id = p_payment_id;

  INSERT INTO public.payment_logs (payment_id, admin_id, action, notes)
  VALUES (
    p_payment_id,
    v_actor,
    'APPROVED',
    COALESCE(NULLIF(trim(COALESCE(p_notes, '')), ''), format('Approved payment of %s. New remaining balance: %s.', v_payment.amount, v_remaining - v_payment.amount))
  );

  RETURN jsonb_build_object(
    'id', p_payment_id,
    'status', 'APPROVED',
    'verified_at', now(),
    'verified_by', v_actor,
    'new_remaining_balance', v_remaining - v_payment.amount
  );
END;
$$;

REVOKE ALL ON FUNCTION public.approve_payment(UUID, UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.approve_payment(UUID, UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.approve_payment(UUID, UUID, TEXT) TO authenticated, service_role;

-- 5c. Reject payment atomically (requires rejection note, leaves remaining debt untouched)
CREATE OR REPLACE FUNCTION public.reject_payment(
  p_payment_id UUID,
  p_admin_id UUID DEFAULT NULL,
  p_rejection_note TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID;
  v_payment RECORD;
  v_note TEXT;
BEGIN
  v_actor := COALESCE(auth.uid(), p_admin_id);
  v_note := trim(COALESCE(p_rejection_note, ''));

  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN: Admin access required.';
  END IF;

  IF v_actor IS NULL OR NOT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = v_actor) THEN
    RAISE EXCEPTION 'FORBIDDEN: Valid admin user ID is required.';
  END IF;

  IF char_length(v_note) < 3 THEN
    RAISE EXCEPTION 'REJECTION_NOTE_REQUIRED: Please provide a clear reason (at least 3 characters) when rejecting a payment.';
  END IF;

  SELECT *
  INTO v_payment
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_NOT_FOUND: Payment record not found.';
  END IF;

  IF v_payment.status <> 'PENDING' THEN
    RAISE EXCEPTION 'INVALID_STATUS: Payment is already % and cannot be rejected.', v_payment.status;
  END IF;

  UPDATE public.payments
  SET
    status = 'REJECTED',
    rejection_note = v_note,
    verified_at = now(),
    verified_by = v_actor
  WHERE id = p_payment_id;

  INSERT INTO public.payment_logs (payment_id, admin_id, action, notes)
  VALUES (
    p_payment_id,
    v_actor,
    'REJECTED',
    v_note
  );

  RETURN jsonb_build_object(
    'id', p_payment_id,
    'status', 'REJECTED',
    'rejection_note', v_note,
    'verified_at', now(),
    'verified_by', v_actor
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reject_payment(UUID, UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reject_payment(UUID, UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.reject_payment(UUID, UUID, TEXT) TO authenticated, service_role;

-- 6. Storage Buckets & Policies
-- payment-proofs: strictly PRIVATE (zero public read/write)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'payment-proofs',
  'payment-proofs',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

-- qris-assets: public read for the static QRIS code image, admin-only writes
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'qris-assets',
  'qris-assets',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Admins can read private payment proofs" ON storage.objects;
CREATE POLICY "Admins can read private payment proofs"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'payment-proofs' AND public.is_admin());

DROP POLICY IF EXISTS "Public can view QRIS assets" ON storage.objects;
CREATE POLICY "Public can view QRIS assets"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'qris-assets');

DROP POLICY IF EXISTS "Admins can upload QRIS assets" ON storage.objects;
CREATE POLICY "Admins can upload QRIS assets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'qris-assets' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update QRIS assets" ON storage.objects;
CREATE POLICY "Admins can update QRIS assets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'qris-assets' AND public.is_admin())
  WITH CHECK (bucket_id = 'qris-assets' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete QRIS assets" ON storage.objects;
CREATE POLICY "Admins can delete QRIS assets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'qris-assets' AND public.is_admin());

-- 7. Initial default QRIS settings row (points to bundled /qris-default.jpg until admin uploads a new image)
INSERT INTO public.admin_settings (qris_image_url, merchant_name, nmid, payment_instructions, currency_code)
SELECT
  '/qris-default.jpg',
  'RAYHAN ATHIYYA ALFARIZI, AHLI CHIROPRACTIC',
  'ID1025455994695',
  E'1. Open your mobile banking or e-wallet app.\n2. Choose Scan QR / QRIS and scan the code shown above.\n3. Enter the exact payment amount manually (this is a static QRIS).\n4. Verify the payee name matches before paying.\n5. Share or upload the transaction receipt to DebtPay as proof.',
  'IDR'
WHERE NOT EXISTS (SELECT 1 FROM public.admin_settings);
