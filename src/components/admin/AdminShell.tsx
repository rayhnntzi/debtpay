"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CheckSquare,
  Download,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";

const ADMIN_GROUPS = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/admin/payments", label: "Verify Payments", icon: CheckSquare, exact: false },
    ],
  },
  {
    label: "Records",
    items: [
      { href: "/admin/people", label: "People", icon: Users, exact: false },
      { href: "/admin/debts", label: "Debts", icon: Wallet, exact: false },
    ],
  },
  {
    label: "Configuration",
    items: [
      { href: "/admin/settings", label: "QRIS Settings", icon: QrCode, exact: false },
    ],
  },
];

export function AdminShell({
  children,
  adminEmail,
}: {
  children: React.ReactNode;
  adminEmail?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && drawerOpen) setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const renderNav = (onNavigate?: () => void) => (
    <div className="flex flex-col gap-5">
      {ADMIN_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-1.5">
          <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            {group.label}
          </p>
          {group.items.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "min-h-[44px] px-3.5 rounded-full inline-flex items-center gap-2.5 text-sm font-bold transition-colors",
                  active
                    ? "bg-ink text-white"
                    : "text-ink-soft hover:bg-surface-warm hover:text-ink"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}

      <div className="pt-3 border-t border-black/5 flex flex-col gap-1.5">
        <a
          href="/api/admin/export-csv"
          download="debtpay-spreadsheet.csv"
          className="min-h-[44px] px-3.5 rounded-full inline-flex items-center gap-2.5 text-sm font-semibold text-paid-dark hover:bg-paid-soft"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Export CSV Sheet</span>
        </a>
        <Link
          href="/"
          onClick={onNavigate}
          className="min-h-[44px] px-3.5 rounded-full inline-flex items-center gap-2.5 text-sm font-semibold text-ink-soft hover:bg-surface-warm hover:text-ink"
        >
          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Public Site</span>
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="min-h-[44px] px-3.5 rounded-full inline-flex items-center gap-2.5 text-sm font-semibold text-rejected hover:bg-rejected-soft text-left"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-skycanvas p-3 sm:p-6">
      <div className="max-w-[1220px] mx-auto flex flex-col lg:flex-row gap-4 sm:gap-5">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-[250px] shrink-0 app-shell-card p-5 justify-between self-start sticky top-6">
          <div className="flex flex-col gap-6">
            <Link href="/admin" className="px-1">
              <Logo />
              <span className="block text-[11px] font-bold uppercase tracking-wider text-paid-dark mt-1">
                Admin Workspace
              </span>
            </Link>
            <nav aria-label="Admin navigation">{renderNav()}</nav>
          </div>
          {adminEmail ? (
            <p className="mt-6 px-3 pt-3 border-t border-black/5 text-xs font-medium text-ink-muted truncate">
              {adminEmail}
            </p>
          ) : null}
        </aside>

        {/* Mobile Header with labelled Menu button (antislop-layoutmobile: no bare hamburger) */}
        <header className="lg:hidden flex items-center justify-between gap-3 app-shell-card px-4 py-3">
          <Link href="/admin" className="inline-flex items-center gap-2">
            <Logo compact />
            <span className="font-display font-bold text-lg text-ink">DebtPay Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open admin navigation menu"
            aria-expanded={drawerOpen}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full bg-ink text-white text-xs font-bold uppercase tracking-wide hover:bg-[#2B2B2F]"
          >
            <Menu className="w-4 h-4" aria-hidden="true" />
            <span>Menu</span>
          </button>
        </header>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <button
              type="button"
              aria-label="Close admin menu backdrop"
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-ink/40"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation drawer"
              className="relative z-10 w-[280px] max-w-[85vw] bg-surface h-full p-5 shadow-shell flex flex-col gap-5 overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <Logo />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close admin menu"
                  className="icon-circle-btn w-10 h-10"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              {renderNav(() => setDrawerOpen(false))}
              {adminEmail ? (
                <p className="mt-auto pt-3 border-t border-black/5 text-xs text-ink-muted truncate">
                  {adminEmail}
                </p>
              ) : null}
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 flex flex-col gap-4">{children}</main>
      </div>
    </div>
  );
}
