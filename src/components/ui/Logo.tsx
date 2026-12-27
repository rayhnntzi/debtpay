import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  compact?: boolean;
}

/**
 * DebtPay brand mark echoing the thick rounded progress ring motif from the reference design.
 */
export function Logo({ className, compact = false }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-ink shrink-0"
        aria-hidden="true"
      >
        <svg viewBox="0 0 36 36" width="24" height="24" fill="none">
          <circle cx="18" cy="18" r="11" stroke="#3F4549" strokeWidth="4.5" />
          <path
            d="M18 7 A11 11 0 1 1 8.5 23.5"
            stroke="#39B04A"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <circle cx="18" cy="18" r="3.2" fill="#FFFFFF" />
        </svg>
      </span>
      {!compact && (
        <span className="font-display font-bold text-xl tracking-tight text-ink">
          Debt<span className="text-paid-dark">Pay</span>
        </span>
      )}
    </span>
  );
}
