# DebtPay

DebtPay is a full-stack debt tracking and static QRIS payment verification web application built with Next.js App Router, TypeScript, Tailwind CSS, Supabase (PostgreSQL, Auth, Storage), Progressive Web App (PWA) installability, and the Web Share Target API.

No external payment gateway or banking scraping API is used. All payments use a static QRIS image managed by the admin, and every transaction stays `PENDING` until an authenticated admin manually verifies the receipt proof.

## Features

- **Public access (no login required)**
  - Searchable list of people with live debt totals, status badges, and remaining balances (`/`)
  - Individual debt details with circular progress ring, debt records, payment history, and paid celebration card (`/debts/[profileId]`)
  - Partial or full payment amount form that blocks amounts exceeding `original - approved - pending` (`/pay/[debtId]`)
  - Static QRIS payment screen with copyable amount, payee details, NMID, instructions, and saveable QRIS image (`/pay/[debtId]/qris`)
  - Manual payment proof upload (JPG, JPEG, PNG, WEBP, PDF up to 5 MB) with image preview, magic-byte validation, idempotency protection, and optional browser OCR helper (`/pay/[debtId]/upload`)
  - Web Share Target receiver page for shared receipts from mobile banking apps (`/share`)
  - Transaction ID status lookup without exposing private proof files (`/status`, `/status/[transactionCode]`)
- **Admin workspace (Supabase Auth + `admin_users` allow-list)**
  - Email and password login (`/admin/login`)
  - Dashboard with overall totals, status counts, 14-day payment volume chart, and latest transactions (`/admin`)
  - People management: add, edit, activate/deactivate, delete (`/admin/people`)
  - Debt management: create multiple debts per person, edit amounts safely, delete debts with no approved payments (`/admin/debts`)
  - Payment verification queue: inspect private proofs via 5-minute signed URLs, compare optional OCR findings, approve atomically via RPC, or reject with a required rejection note, plus full audit log (`/admin/payments`)
  - QRIS settings: upload or replace the static QRIS image, update merchant name, NMID, currency, and instructions (`/admin/settings`)

## Project Structure

```text
debtpay/
├── public/
│   ├── icons/                    # PWA icons (192, 512, maskable, apple-touch)
│   ├── manifest.json             # Web App Manifest + share_target definition
│   ├── qris-default.jpg          # Bundled initial static QRIS image
│   └── sw.js                     # Service Worker (shell cache + Share Target handler)
├── src/
│   ├── app/
│   │   ├── admin/                # login, dashboard, people, debts, payments, settings
│   │   ├── api/                  # public, payment submit/status, share-target, admin CRUD
│   │   ├── debts/[profileId]/    # Debt details page
│   │   ├── pay/[debtId]/         # Payment amount, /qris, and /upload pages
│   │   ├── share/                # Web Share Target proof receiving page
│   │   ├── status/               # Transaction status lookup & detail pages
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── not-found.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── admin/                # AdminShell, Login, Dashboard, People, Debts, Payments, Settings
│   │   ├── public/               # PublicShell, Home, PaymentForm, QRIS, Upload, Share, Status
│   │   └── ui/                   # Logo, ProgressRing, StatusBadge, PwaManager
│   ├── lib/
│   │   ├── supabase/             # Browser client, server SSR client, server-only admin client
│   │   ├── auth.ts               # Session + admin_users verification
│   │   ├── data.ts               # Public safe data loaders (omits proof_url)
│   │   ├── ocr-parser.ts         # Receipt parser (amount, date, time, merchant, reference)
│   │   ├── security.ts           # Origin CSRF check, rate limiter, magic-byte validator, tickets
│   │   ├── share-db.ts           # IndexedDB helper for SW -> /share handoff
│   │   ├── types.ts
│   │   ├── utils.ts
│   │   └── validation.ts         # Zod schemas
│   └── middleware.ts             # Protects /admin/* routes and refreshes Supabase cookies
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql
│       └── 002_seed_admin_template.sql
├── .env.example
├── next.config.ts
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## Environment Variables

Copy `.env.example` to `.env.local` for local development (and add the same variables in Vercel Project Settings):

| Variable | Visibility | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon/public key for Auth cookies |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Used strictly inside server API routes for private storage uploads, signed URLs, and safe public projections |
| `SHARE_TICKET_SECRET` | Server-only (optional) | Custom HMAC secret for temporary Web Share Target fallback tickets |
| `NEXT_PUBLIC_APP_URL` | Public (optional) | Canonical deployed origin (e.g. `https://debtpay.vercel.app`) for CSRF origin validation |

Never commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY` in client components.

## Supabase Setup

1. Create a new Supabase project.
2. Open **SQL Editor** in the Supabase Dashboard.
3. Paste and run `supabase/migrations/001_initial_schema.sql`. This creates:
   - Tables: `admin_users`, `profiles`, `debts`, `payments`, `payment_logs`, `admin_settings`
   - Row Level Security (RLS) policies protecting private proofs, phones, and status transitions
   - Atomic RPC functions: `submit_payment`, `approve_payment`, `reject_payment`
   - Storage buckets: `payment-proofs` (private) and `qris-assets` (public read, admin write)
   - Initial `admin_settings` row pointing to `/qris-default.jpg`
4. Create your first admin account:
   - Go to **Authentication > Users > Add user** and create a user with email and a strong password.
   - Copy the generated **User UID**.
   - Run the insert statement from `supabase/migrations/002_seed_admin_template.sql` replacing `YOUR_AUTH_USER_UUID` and `admin@example.com`.
5. Copy **Project URL**, **anon public key**, and **service_role secret key** from **Project Settings > API** into `.env.local`.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Verify environment readiness at `http://localhost:3000/api/health`.

Check types and production build:

```bash
npm run typecheck
npm run build
```

## PWA & Web Share Target Limitations

DebtPay includes `/manifest.json` with a `share_target` (`POST /api/share-target`, `multipart/form-data`) accepting images (`JPG`, `JPEG`, `PNG`, `WEBP`), `PDF`, `title`, `text`, and `url`.

When installed as a PWA on Android Chrome:
- If the Service Worker is active, it intercepts `POST /api/share-target`, stores the shared file in IndexedDB (`debtpay-share-target`), and redirects (`303`) to `/share?source=sw`.
- If the Service Worker is not yet active, the server route `/api/share-target` validates magic bytes and file size, saves the file temporarily under the private `shared-inbox/` prefix, signs a short-lived HMAC ticket, and redirects to `/share?source=ticket&ticket=...`.
- If a banking app shares only text (no receipt file), DebtPay displays that text as initial information and blocks submission until a valid receipt image or PDF is attached.

Real-world limitations:
- Not all mobile banking apps allow sharing receipt files directly via the Android Share menu.
- iOS Safari and most desktop browsers do not support installed Web Share Target file receiving.
- HTTPS is required in production (provided automatically by Vercel).
- Manual upload on `/pay/[debtId]/upload` and `/share` is always available as a reliable fallback.

## OCR Disclaimer

DebtPay includes an optional browser-based OCR helper powered by `tesseract.js` (loaded dynamically only when the user clicks the scan button). It attempts to extract amount, date, time, merchant name, and reference/RRN to assist the admin during manual review. OCR results **never** auto-approve payments.

## Security Notes

- **Row Level Security**: Public roles cannot read `payments.proof_url`, `profiles.phone`, or modify payment statuses.
- **Private Storage**: `payment-proofs` is strictly private. Admins view receipts exclusively via 5-minute signed URLs issued by `/api/admin/payments/[paymentId]/proof`.
- **Atomic Transactions**: `submit_payment`, `approve_payment`, and `reject_payment` lock parent rows with `FOR UPDATE` to prevent double approval, duplicate submissions, and overpayment (including pending totals).
- **File Validation**: Both client and server enforce a 5 MB cap, allowed formats, and binary magic-byte inspection (`FF D8 FF` JPEG, `89 50 4E 47` PNG, `RIFF...WEBP`, `%PDF-`).
- **CSRF & Rate Limiting**: Mutating API routes check same-origin headers and apply sliding-window rate limits per IP. For multi-region high-traffic Vercel deployments, pair with Upstash Redis or Vercel WAF rules.
- **Password Hashing**: Handled by Supabase Auth. No passwords or secret keys exist in frontend bundles.

## Deploying to GitHub and Vercel

1. Push this folder to a new GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial DebtPay app"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/debtpay.git
   git push -u origin main
   ```
2. Sign in to [Vercel](https://vercel.com) and click **Add New > Project**.
3. Import your `debtpay` repository.
4. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` (your Vercel domain, e.g. `https://debtpay.vercel.app`)
5. Click **Deploy**.
6. Once deployed over HTTPS, visit the site on Android Chrome and tap **Install** to enable Web Share Target.
