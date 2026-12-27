import { cn } from "@/lib/utils";

interface ProgressRingProps {
  percentage: number;
  label?: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

/**
 * Circular thick-stroke progress ring matching the exact eucalyptus-sage arc
 * (#BDD7C2 over #F3F1F2 track) from the center screen of the design reference.
 */
export function ProgressRing({
  percentage,
  label = "PAID",
  size = 164,
  strokeWidth = 18,
  className,
}: ProgressRingProps) {
  const safePct = Math.max(0, Math.min(100, Math.round(percentage)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (safePct / 100) * circumference;

  return (
    <div
      className={cn("relative inline-flex items-center justify-center shrink-0", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${safePct} percent ${label.toLowerCase()}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#F3F1F2"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={safePct >= 100 ? "#4FB061" : "#BDD7C2"}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span
          className={cn(
            "font-display font-bold text-ink leading-none tabular-nums-clean",
            size >= 145 ? "text-[34px]" : size >= 96 ? "text-xl" : "text-xs"
          )}
        >
          {safePct}%
        </span>
        {size >= 96 && (
          <span className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
