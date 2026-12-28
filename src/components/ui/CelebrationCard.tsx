import { cn } from "@/lib/utils";
import { CutePanda } from "@/components/ui/CutePanda";

interface CelebrationCardProps {
  eyebrow?: string;
  amountLabel: string;
  headline?: string;
  subtitle: string;
  leftMetaLabel: string;
  leftMetaValue: string;
  rightMetaLabel: string;
  rightMetaValue: string;
  topAction?: React.ReactNode;
  bottomAction?: React.ReactNode;
  className?: string;
}

/**
 * Exact right-screen celebration card (#4FB061) with static confetti dashes,
 * cheering purple coin-panda mascot, bold white total, 2-column hairline divider,
 * and dark pill CTA.
 */
export function CelebrationCard({
  eyebrow,
  amountLabel,
  headline,
  subtitle,
  leftMetaLabel,
  leftMetaValue,
  rightMetaLabel,
  rightMetaValue,
  topAction,
  bottomAction,
  className,
}: CelebrationCardProps) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-[34px] bg-paid text-white shadow-shell ring-2 ring-white/90 p-5 sm:p-6 flex flex-col justify-between min-h-[540px]",
        className
      )}
    >
      {/* Static confetti dashes matching reference top half */}
      <svg
        viewBox="0 0 360 230"
        className="pointer-events-none select-none absolute inset-x-0 top-0 w-full h-[230px]"
        aria-hidden="true"
      >
        <rect x="28" y="22" width="18" height="6" rx="3" fill="#E84C3D" transform="rotate(-38 28 22)" />
        <rect x="78" y="14" width="16" height="6" rx="3" fill="#FFF3B0" transform="rotate(24 78 14)" />
        <rect x="132" y="34" width="18" height="6" rx="3" fill="#B5A6F8" transform="rotate(-55 132 34)" />
        <rect x="210" y="18" width="16" height="6" rx="3" fill="#E84C3D" transform="rotate(42 210 18)" />
        <rect x="286" y="26" width="18" height="6" rx="3" fill="#F9C74F" transform="rotate(-28 286 26)" />
        <rect x="330" y="64" width="18" height="6" rx="3" fill="#E84C3D" transform="rotate(62 330 64)" />
        <rect x="18" y="96" width="18" height="6" rx="3" fill="#FFFFFF" opacity="0.85" transform="rotate(28 18 96)" />
        <rect x="64" y="144" width="18" height="6" rx="3" fill="#B5A6F8" transform="rotate(-48 64 144)" />
        <rect x="312" y="128" width="18" height="6" rx="3" fill="#FFF3B0" transform="rotate(35 312 128)" />
        <rect x="296" y="176" width="18" height="6" rx="3" fill="#E84C3D" transform="rotate(-52 296 176)" />
        <rect x="34" y="182" width="16" height="6" rx="3" fill="#F9C74F" transform="rotate(18 34 182)" />
      </svg>

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between min-h-[36px]">
        <div>{topAction}</div>
        {eyebrow ? (
          <span className="text-[11px] font-bold uppercase tracking-wider text-white bg-black/15 px-3 py-1 rounded-full">
            {eyebrow}
          </span>
        ) : null}
      </div>

      {/* Center hero */}
      <div className="relative z-10 flex flex-col items-center text-center my-4 gap-2">
        <CutePanda variant="celebrate" className="w-36 h-36 drop-shadow-sm animate-float-gentle" />

        <p className="font-display font-bold heading-amount text-white tabular-nums-clean animate-pop-in">
          {amountLabel}
        </p>

        {headline ? (
          <h1 className="font-display font-bold text-xl text-white">{headline}</h1>
        ) : null}

        <p className="text-sm sm:text-[15px] text-white/95 max-w-[30ch] leading-relaxed font-medium">
          {subtitle}
        </p>

        <div className="w-full max-w-[320px] grid grid-cols-2 items-center pt-4 mt-1">
          <div className="pr-3 text-center">
            <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-white/80">
              {leftMetaLabel}
            </span>
            <span className="block text-xs sm:text-sm font-bold text-white mt-1 break-words">
              {leftMetaValue}
            </span>
          </div>
          <div className="pl-3 text-center border-l border-white/30">
            <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-white/80">
              {rightMetaLabel}
            </span>
            <span className="block text-xs sm:text-sm font-bold text-white mt-1 break-all">
              {rightMetaValue}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom pinned dark pill CTA */}
      <div className="relative z-10 pt-2">{bottomAction}</div>
    </section>
  );
}
