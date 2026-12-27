import { cn } from "@/lib/utils";

/**
 * Handcrafted DebtPay cute mascots inspired directly by the user's attached
 * playful character reference (glasses chick, waving purple hippo, peeking brown cat,
 * smiling sun/star tiles, and pastel animal avatars).
 */

export function CuteChick({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 84 84" fill="none" className={cn("select-none", className)} aria-hidden="true">
      {/* Round golden-orange chick body */}
      <circle cx="42" cy="46" r="28" fill="#F8AE56" />
      <ellipse cx="42" cy="54" rx="22" ry="18" fill="#F79B46" />
      {/* Little top tuft */}
      <path d="M38 19C39 13 44 12 45 18C48 14 52 16 50 21" stroke="#F8AE56" strokeWidth="5" strokeLinecap="round" />
      {/* Rosy cheeks */}
      <circle cx="24" cy="52" r="4" fill="#F27A54" opacity="0.55" />
      <circle cx="60" cy="52" r="4" fill="#F27A54" opacity="0.55" />
      {/* Big expressive round eyes + dark glasses */}
      <circle cx="32" cy="43" r="11" fill="#FFFFFF" stroke="#2D231E" strokeWidth="2.5" />
      <circle cx="52" cy="43" r="11" fill="#FFFFFF" stroke="#2D231E" strokeWidth="2.5" />
      <path d="M43 43H41" stroke="#2D231E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="33.5" cy="43" r="5.5" fill="#1C1917" />
      <circle cx="50.5" cy="43" r="5.5" fill="#1C1917" />
      <circle cx="35.5" cy="40.5" r="2" fill="#FFFFFF" />
      <circle cx="52.5" cy="40.5" r="2" fill="#FFFFFF" />
      {/* Cute orange beak */}
      <ellipse cx="42" cy="54" rx="6.5" ry="4" fill="#EE6C2E" />
      <path d="M37 54H47" stroke="#C84E17" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function CuteHippo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 110 110" fill="none" className={cn("select-none", className)} aria-hidden="true">
      {/* Waving arm */}
      <path d="M26 78C14 70 11 58 18 52C24 47 32 54 34 66" fill="#4645C7" />
      {/* Yellow vest body */}
      <path d="M28 106C28 84 42 74 58 74C74 74 88 84 88 106H28Z" fill="#F9DB6D" />
      <path d="M40 78V106M76 78V106" stroke="#F4A842" strokeWidth="5" />
      {/* Cute round ears */}
      <circle cx="35" cy="24" r="9" fill="#4645C7" />
      <circle cx="35" cy="24" r="4.5" fill="#7D7CF5" />
      <circle cx="81" cy="24" r="9" fill="#4645C7" />
      <circle cx="81" cy="24" r="4.5" fill="#7D7CF5" />
      {/* Purple head */}
      <rect x="24" y="22" width="68" height="58" rx="28" fill="#6362E6" />
      {/* Big friendly eyes */}
      <circle cx="44" cy="44" r="9.5" fill="#FFFFFF" />
      <circle cx="72" cy="44" r="9.5" fill="#FFFFFF" />
      <circle cx="45.5" cy="44" r="4.8" fill="#18181A" />
      <circle cx="70.5" cy="44" r="4.8" fill="#18181A" />
      <circle cx="47.2" cy="41.8" r="1.8" fill="#FFFFFF" />
      <circle cx="72.2" cy="41.8" r="1.8" fill="#FFFFFF" />
      {/* Wide hippo snout */}
      <rect x="30" y="54" width="56" height="26" rx="13" fill="#7C7BF0" />
      <circle cx="46" cy="64" r="3" fill="#3B3AA8" />
      <circle cx="70" cy="64" r="3" fill="#3B3AA8" />
      {/* Happy smile */}
      <path d="M47 72C52 76 64 76 69 72" stroke="#2B2A7A" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function CuteCat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 80" fill="none" className={cn("select-none", className)} aria-hidden="true">
      {/* Pointed cat ears */}
      <path d="M18 34L14 10L36 22Z" fill="#4B2B1A" />
      <path d="M78 34L82 10L60 22Z" fill="#4B2B1A" />
      <path d="M19 28L17 15L30 22Z" fill="#7A4930" />
      <path d="M77 28L79 15L66 22Z" fill="#7A4930" />
      {/* Head */}
      <rect x="14" y="20" width="68" height="56" rx="26" fill="#4B2B1A" />
      {/* Whiskers */}
      <path d="M6 46H17M6 54H17M79 46H90M79 54H90" stroke="#4B2B1A" strokeWidth="2.5" strokeLinecap="round" />
      {/* Huge curious eyes */}
      <circle cx="34" cy="45" r="11.5" fill="#FFFFFF" />
      <circle cx="62" cy="45" r="11.5" fill="#FFFFFF" />
      <circle cx="35.5" cy="45" r="6" fill="#181514" />
      <circle cx="60.5" cy="45" r="6" fill="#181514" />
      <circle cx="37.5" cy="42.5" r="2" fill="#FFFFFF" />
      <circle cx="62.5" cy="42.5" r="2" fill="#FFFFFF" />
      {/* Cute pink nose & open happy meow */}
      <ellipse cx="48" cy="59" rx="8" ry="7" fill="#C9735B" />
      <ellipse cx="48" cy="56" rx="3.2" ry="2" fill="#3B1E11" />
      <circle cx="48" cy="62" r="2.5" fill="#5A2118" />
    </svg>
  );
}

export function CuteStarMascot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={cn("select-none", className)} aria-hidden="true">
      <path
        d="M40 10L48.5 27.5L68 30.2L53.8 43.8L57.2 63L40 53.8L22.8 63L26.2 43.8L12 30.2L31.5 27.5L40 10Z"
        fill="#FCE77D"
        stroke="#F6D155"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="34" cy="39" r="3" fill="#231F20" />
      <circle cx="46" cy="39" r="3" fill="#231F20" />
      <circle cx="29" cy="44" r="2.8" fill="#F59E6C" opacity="0.7" />
      <circle cx="51" cy="44" r="2.8" fill="#F59E6C" opacity="0.7" />
      <path d="M36 46C38 48.5 42 48.5 44 46" stroke="#231F20" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function CuteSunBadge({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={cn("select-none", className)} aria-hidden="true">
      <circle cx="40" cy="40" r="26" fill="#FFFFFF" />
      <circle cx="40" cy="40" r="20" fill="#FCEB8B" />
      <circle cx="33" cy="39" r="7" fill="#FFFFFF" stroke="#2D231E" strokeWidth="2" />
      <circle cx="47" cy="39" r="7" fill="#FFFFFF" stroke="#2D231E" strokeWidth="2" />
      <path d="M40 39H40.2" stroke="#2D231E" strokeWidth="2" />
      <circle cx="33.5" cy="39" r="3.4" fill="#18181A" />
      <circle cx="46.5" cy="39" r="3.4" fill="#18181A" />
      <path d="M36 49C38.5 51.5 41.5 51.5 44 49" stroke="#D96B27" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Deterministic cute animal avatar badge for every person row (matching Tifanny/Joe/Daniel/Eva).
 */
export function CuteAnimalAvatar({
  seed,
  className,
}: {
  seed: string;
  className?: string;
}) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const variant = hash % 4;

  if (variant === 0) {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full bg-[#C8DF78] overflow-hidden shrink-0",
          className
        )}
        aria-hidden="true"
      >
        <CuteChick className="w-[86%] h-[86%]" />
      </span>
    );
  }
  if (variant === 1) {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full bg-[#BCE5F7] overflow-hidden shrink-0",
          className
        )}
        aria-hidden="true"
      >
        <CuteHippo className="w-[92%] h-[92%] translate-y-1" />
      </span>
    );
  }
  if (variant === 2) {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full bg-[#F9D9C4] overflow-hidden shrink-0",
          className
        )}
        aria-hidden="true"
      >
        <CuteCat className="w-[88%] h-[88%] translate-y-0.5" />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full bg-[#D9D5FC] overflow-hidden shrink-0",
        className
      )}
      aria-hidden="true"
    >
      <CuteStarMascot className="w-[88%] h-[88%]" />
    </span>
  );
}
