"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Loader2, Lock } from "lucide-react";
import { createClient, isSupabaseClientConfigured } from "@/lib/supabase/client";
import { Logo } from "@/components/ui/Logo";

export function AdminLoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const configured = isSupabaseClientConfigured();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInErr) {
        setError(signInErr.message || "Invalid email or password.");
        return;
      }

      // Check admin_users allow-list via server API
      const checkRes = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (!checkRes.ok) {
        const json = await checkRes.json().catch(() => ({}));
        await supabase.auth.signOut();
        setError(
          json.error ||
            "Signed in, but this user is not listed in public.admin_users."
        );
        return;
      }

      router.push(nextPath.startsWith("/admin") ? nextPath : "/admin");
      router.refresh();
    } catch {
      setError("Unable to reach authentication service. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-skycanvas px-4 py-8 flex items-center justify-center">
      <div className="app-shell-card w-full max-w-[440px] p-7 sm:p-9 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <Logo />
          <h1 className="font-display font-bold text-2xl text-ink mt-2">Admin Sign In</h1>
          <p className="text-sm text-ink-soft">
            Authorized access only. Public users do not need an account to view debts or submit payment proofs.
          </p>
        </div>

        {!configured && (
          <div className="rounded-2xl bg-surface-cream p-4 text-xs text-ink-soft leading-relaxed">
            <p className="font-bold text-ink">Setup required</p>
            <p className="mt-1">
              Set <code className="bg-white px-1 rounded">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code className="bg-white px-1 rounded">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{" "}
              <code className="bg-white px-1 rounded">SUPABASE_SERVICE_ROLE_KEY</code> in <code className="bg-white px-1 rounded">.env.local</code>, then add your Auth user UUID to <code className="bg-white px-1 rounded">public.admin_users</code>.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-email" className="text-sm font-bold text-ink">
              Email address
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="input-field"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-password" className="text-sm font-bold text-ink">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="input-field"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-2xl bg-rejected-soft px-4 py-3 text-sm font-semibold text-rejected flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading || !configured} className="btn-primary w-full mt-1">
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Sign In to Admin</span>
              </>
            )}
          </button>
        </form>

        <div className="text-center">
          <Link href="/" className="text-sm font-semibold text-ink-soft hover:text-ink hover:underline">
            Back to public debt list
          </Link>
        </div>
      </div>
    </div>
  );
}
