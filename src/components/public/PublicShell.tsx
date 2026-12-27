"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Search, Share2, ShieldCheck, Users } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";

interface PublicShellProps {
  children: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  maxWidthClass?: string;
  hideHeaderNav?: boolean;
}

const NAV_LINKS = [
  { href: "/", label: "People", icon: Users },
  { href: "/status", label: "Status", icon: Search },
  { href: "/share", label: "Share Proof", icon: Share2 },
];

export function PublicShell({
  children,
  backHref,
  backLabel = "Go back",
  maxWidthClass = "max-w-[960px]",
  hideHeaderNav = false,
}: PublicShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-[100dvh] bg-skycanvas px-3 pt-3 pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-7 flex flex-col">
      <div className="w-full max-w-[1180px] mx-auto flex-1 flex flex-col gap-4 sm:gap-5">
        <header className="no-print flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            {backHref ? (
              <Link href={backHref} aria-label={backLabel} className="icon-circle-btn">
                <ArrowLeft className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
              </Link>
            ) : null}
            <Link href="/" className="inline-flex items-center rounded-xl whitespace-nowrap">
              <Logo />
            </Link>
          </div>

          {!hideHeaderNav && (
            <nav
              aria-label="Main navigation"
              className="hidden md:flex items-center gap-1 bg-white/95 rounded-full p-1.5 shadow-card ring-1 ring-white shrink-0"
            >
              {NAV_LINKS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/" || pathname.startsWith("/debts") || pathname.startsWith("/pay")
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full text-sm font-bold whitespace-nowrap transition-colors",
                      active
                        ? "bg-ink text-white"
                        : "text-ink-soft hover:bg-surface-pill hover:text-ink"
                    )}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full text-sm font-semibold text-ink-soft hover:bg-surface-pill hover:text-ink whitespace-nowrap transition-colors"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Admin</span>
              </Link>
            </nav>
          )}

          {/* Compact tablet & phone Admin trigger */}
          <Link
            href="/admin"
            aria-label="Open admin workspace"
            className="md:hidden inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full bg-white text-ink font-bold text-xs shadow-card whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Admin</span>
          </Link>
        </header>

        <main className={cn("w-full mx-auto flex-1 flex flex-col gap-4 sm:gap-5", maxWidthClass)}>
          {children}
        </main>

        <footer className="no-print hidden md:flex items-center justify-between px-2 pt-1 text-xs font-semibold text-ink-soft/90">
          <span>DebtPay static QRIS debt tracker</span>
          <div className="flex items-center gap-4">
            <Link href="/demo" className="text-ink hover:underline">
              Interactive Preview
            </Link>
            <Link href="/status" className="text-ink hover:underline">
              Track Transaction ID
            </Link>
          </div>
        </footer>
      </div>

      {/* Mobile & Tablet compact bottom pill bar with safe-area insets */}
      {!hideHeaderNav && (
        <nav
          aria-label="Mobile navigation"
          className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] bg-gradient-to-t from-skycanvas via-skycanvas/95 to-transparent pointer-events-none"
        >
          <div className="pointer-events-auto max-w-[460px] mx-auto bg-white rounded-full shadow-shell p-1.5 flex items-center justify-between gap-1 ring-2 ring-white">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/" || pathname.startsWith("/debts") || pathname.startsWith("/pay")
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2 rounded-full text-xs font-bold transition-colors",
                    active ? "bg-ink text-white" : "text-ink-soft hover:bg-surface-pill"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
