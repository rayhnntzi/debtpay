"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Loader2, Lock } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export function AdminLoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Password salah.");
        return;
      }
      router.push(nextPath.startsWith("/admin") ? nextPath : "/admin");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-skycanvas px-4 py-8 flex items-center justify-center">
      <div className="app-shell-card w-full max-w-[400px] p-7 sm:p-9 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <Logo />
          <h1 className="font-display font-bold text-2xl text-ink mt-2">Admin Login</h1>
          <p className="text-sm text-ink-soft">
            Masukkan password admin untuk mengelola daftar nama, utang, dan verifikasi pembayaran QRIS.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-password" className="text-sm font-bold text-ink">
              Password Admin
            </label>
            <input
              id="admin-password"
              type="password"
              inputMode="numeric"
              required
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              placeholder="Masukkan password..."
              className="input-field text-center font-display text-xl tracking-widest min-h-[54px]"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-2xl bg-rejected-soft px-4 py-3 text-sm font-semibold text-rejected flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full mt-1">
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Masuk...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Masuk Admin</span>
              </>
            )}
          </button>
        </form>

        <div className="text-center">
          <Link href="/" className="text-sm font-semibold text-ink-soft hover:text-ink hover:underline">
            Kembali ke daftar nama
          </Link>
        </div>
      </div>
    </div>
  );
}
