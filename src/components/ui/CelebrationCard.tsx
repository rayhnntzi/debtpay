import { cn } from "@/lib/utils";
import { CuteCat, CuteChick } from "@/components/ui/CuteMascots";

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
 * Cute olive-meadow celebration screen (#8BAE36) with sky-blue ring, peeking Chick
 * and Cat mascots, stars, white info badge, and pinned pill CTA.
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
        "relative overflow-hidden rounded-[34px] bg-meadow text-white shadow-shell ring-2 ring-white/90 p-5 sm:p-6 flex flex-col justify-between min-h-[540px]",
        className
      )}
    >
      {/* Subtle cute pastel stars from reference top canvas */}
      <svg
        viewBox="0 0 360 220"
        className="pointer-events-none select-none absolute inset-x-0 top-0 w-full h-[220px]"
        aria-hidden="true"
      >
        <path d="M56 84L63 99L79 101L67 112L70 128L56 120L42 128L45 112L33 101L49 99Z" fill="#FCE77D" />
        <path d="M294 36L298 46L309 47L301 54L303 65L294 59L285 65L287 54L279 47L290 46Z" fill="#FCE77D" />
        <path d="M312 146L316 155L326 156L319 163L321 172L312 167L303 172L305 163L298 156L308 155Z" fill="#FFF3B0" />
        <circle cx="180" cy="140" r="88" fill="#7CA02E" opacity="0.55" />
      </svg>

      {/* Top row */}
      <div className="relative z-10 flex items-center justify-between min-h-[36px]">
        <div>{topAction}</div>
        {eyebrow ? (
          <span className="text-[11px] font-bold uppercase tracking-wider text-white bg-black/15 px-3 py-1 rounded-full">
            {eyebrow}
          </span>
        ) : null}
      </div>

      {/* Center hero with sky-blue ring + peeking Chick */}
      <div className="relative z-10 flex flex-col items-center text-center my-4 gap-3">
        <p className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
          {headline || "Selamat!"}
        </p>

        <div className="relative inline-flex items-center justify-center">
          <div className="w-[154px] h-[154px] rounded-full border-[11px] border-skybright bg-meadow flex flex-col items-center justify-center px-3 shadow-card">
            <span className="font-display font-bold text-2xl sm:text-[26px] text-white leading-tight tabular-nums-clean">
              {amountLabel}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/95 mt-0.5">
              Verified
            </span>
          </div>
          <CuteChick className="w-16 h-16 absolute -left-8 -bottom-2 -rotate-12 drop-shadow-sm" />
        </div>

        <span className="inline-flex items-center px-5 py-1.5 rounded-full bg-white text-warmorange font-display font-bold text-sm shadow-card -mt-1">
          Bagus!
        </span>

        <p className="text-sm text-white/95 max-w-[30ch] leading-relaxed font-medium">
          {subtitle}
        </p>
      </div>

      {/* Bottom white info sheet with peeking Cat */}
      <div className="relative z-10 mt-2">
        <CuteCat className="w-20 h-16 absolute -top-11 right-2 pointer-events-none" />
        <div className="rounded-[26px] bg-white text-ink p-4 shadow-card flex flex-col gap-3">
          <div className="grid grid-cols-2 items-center rounded-[18px] bg-warmorange-soft px-3 py-2.5">
            <div className="pr-2 text-center">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-ink-muted">
                {leftMetaLabel}
              </span>
              <span className="block text-xs sm:text-sm font-bold text-ink mt-0.5 break-words">
                {leftMetaValue}
              </span>
            </div>
            <div className="pl-2 text-center border-l border-warmorange/25">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-ink-muted">
                {rightMetaLabel}
              </span>
              <span className="block text-xs sm:text-sm font-bold text-warmorange mt-0.5 break-all">
                {rightMetaValue}
              </span>
            </div>
          </div>
          {bottomAction}
        </div>
      </div>
    </section>
  );
}
