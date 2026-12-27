"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";

interface PublicShellProps {
  children: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  maxWidthClass?: string;
  hideHeaderNav?: boolean;
}

export function PublicShell({
  children,
  backHref,
  backLabel = "Go back",
  maxWidthClass = "max-w-[960px]",
  hideHeaderNav = false,
}: PublicShellProps) {
  return (
    <div className="min-h-[100dvh] bg-skycanvas px-3 py-4 sm:px-6 sm:py-7 flex flex-col">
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
            <Link
              href="/admin"
              aria-label="Open admin workspace"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-white text-ink font-bold text-xs sm:text-sm shadow-card hover:bg-surface-pill whitespace-nowrap shrink-0 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Admin</span>
            </Link>
          )}
        </header>

        <main className={cn("w-full mx-auto flex-1 flex flex-col gap-4 sm:gap-5 pb-6", maxWidthClass)}>
          {children}
        </main>
      </div>
    </div>
  );
}
