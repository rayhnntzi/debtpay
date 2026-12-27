-- Optional: Seed the first DebtPay Admin user AFTER creating the account in Supabase Auth.
-- Steps:
-- 1. Go to Supabase Dashboard -> Authentication -> Users -> Add user (create with email & strong password).
-- 2. Copy the newly created user's UUID.
-- 3. Replace YOUR_AUTH_USER_UUID and admin@example.com below and run in SQL Editor.

/*
INSERT INTO public.admin_users (user_id, email, role)
VALUES ('YOUR_AUTH_USER_UUID', 'admin@example.com', 'superadmin')
ON CONFLICT (user_id) DO NOTHING;
*/

-- Optional: Sample real-structure seed records (uncomment ONLY if you want test records).
/*
DO $$
DECLARE
  v_profile_id UUID;
BEGIN
  INSERT INTO public.profiles (full_name, phone)
  VALUES ('Sample Borrower', '081200000000')
  RETURNING id INTO v_profile_id;

  INSERT INTO public.debts (profile_id, description, original_amount)
  VALUES (v_profile_id, 'Clinic treatment session', 500000);
END $$;
*/
