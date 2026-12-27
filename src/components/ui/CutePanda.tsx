import { cn } from "@/lib/utils";

/**
 * Cute purple coin-panda mascot inspired by the user's Koby-style reference image.
 * Includes a "cap" variant (for payment/QRIS setup) and a "celebrate" variant
 * (arms raised with stars for fully paid & payment submitted screens).
 */
export function CutePanda({
  variant = "cap",
  className,
}: {
  variant?: "cap" | "celebrate";
  className?: string;
}) {
  if (variant === "celebrate") {
    return (
      <svg viewBox="0 0 140 140" fill="none" className={cn("select-none", className)} aria-hidden="true">
        {/* Ears */}
        <circle cx="38" cy="36" r="14" fill="#9E8DF7" stroke="#18181A" strokeWidth="4.5" />
        <circle cx="38" cy="36" r="6" fill="#2B2638" />
        <circle cx="102" cy="36" r="14" fill="#9E8DF7" stroke="#18181A" strokeWidth="4.5" />
        <circle cx="102" cy="36" r="6" fill="#2B2638" />
        {/* Raised happy arms */}
        <path
          d="M36 86 C18 76 16 56 26 52 C34 49 42 62 46 76"
          fill="#A999FA"
          stroke="#18181A"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M104 86 C122 76 124 56 114 52 C106 49 98 62 94 76"
          fill="#A999FA"
          stroke="#18181A"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        {/* Body & legs */}
        <path
          d="M44 82 C44 74 96 74 96 82 L98 116 C98 124 88 128 80 124 L76 116 L64 116 L60 124 C52 128 42 124 42 116 Z"
          fill="#A999FA"
          stroke="#18181A"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        {/* Head */}
        <ellipse cx="70" cy="60" rx="38" ry="30" fill="#B5A6FC" stroke="#18181A" strokeWidth="4.5" />
        {/* Eye patches */}
        <ellipse cx="52" cy="58" rx="11" ry="12" transform="rotate(-12 52 58)" fill="#18181A" />
        <ellipse cx="88" cy="58" rx="11" ry="12" transform="rotate(12 88 58)" fill="#18181A" />
        {/* Big glossy eyes */}
        <circle cx="53" cy="57" r="7" fill="#FFFFFF" />
        <circle cx="87" cy="57" r="7" fill="#FFFFFF" />
        <circle cx="54" cy="57" r="4" fill="#18181A" />
        <circle cx="86" cy="57" r="4" fill="#18181A" />
        <circle cx="55.5" cy="55" r="1.6" fill="#FFFFFF" />
        <circle cx="87.5" cy="55" r="1.6" fill="#FFFFFF" />
        {/* Happy mouth */}
        <path d="M62 68 Q70 81 78 68 Z" fill="#18181A" />
        <path d="M65 73 Q70 78 75 73 Z" fill="#F27A8A" />
        {/* Bright green-yellow coin badge on belly */}
        <circle cx="70" cy="99" r="11" fill="#CBEF6A" stroke="#18181A" strokeWidth="3" />
        <text
          x="70"
          y="104"
          textAnchor="middle"
          fill="#18181A"
          fontSize="13"
          fontWeight="800"
          fontFamily="sans-serif"
        >
          $
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 140 140" fill="none" className={cn("select-none", className)} aria-hidden="true">
      {/* Body & legs */}
      <path
        d="M46 84 C46 78 94 78 94 84 L95 118 C95 125 86 128 79 124 L76 117 L64 117 L61 124 C54 128 45 125 45 118 Z"
        fill="#A999FA"
        stroke="#18181A"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {/* Arms */}
      <path
        d="M46 88 C36 92 34 106 42 108 C47 109 50 103 50 98"
        fill="#A999FA"
        stroke="#18181A"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M94 88 C104 92 106 106 98 108 C93 109 90 103 90 98"
        fill="#A999FA"
        stroke="#18181A"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      {/* Ears */}
      <circle cx="42" cy="46" r="11" fill="#9E8DF7" stroke="#18181A" strokeWidth="4" />
      <circle cx="98" cy="46" r="11" fill="#9E8DF7" stroke="#18181A" strokeWidth="4" />
      {/* Head */}
      <ellipse cx="70" cy="64" rx="35" ry="27" fill="#B5A6FC" stroke="#18181A" strokeWidth="4.5" />
      {/* Cute blue baseball cap */}
      <path
        d="M37 52 C39 30 62 22 76 24 C92 26 102 36 103 52 Z"
        fill="#3E96F7"
        stroke="#18181A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M36 51 C54 44 86 44 106 54 C96 58 50 56 36 51 Z"
        fill="#2B7AD4"
        stroke="#18181A"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M68 24 C73 34 75 42 75 48" stroke="#FCE068" strokeWidth="3" strokeLinecap="round" />
      {/* Eyes */}
      <ellipse cx="54" cy="64" rx="9.5" ry="10.5" fill="#18181A" />
      <ellipse cx="86" cy="64" rx="9.5" ry="10.5" fill="#18181A" />
      <circle cx="55" cy="63" r="6" fill="#FFFFFF" />
      <circle cx="85" cy="63" r="6" fill="#FFFFFF" />
      <circle cx="56" cy="63" r="3.4" fill="#18181A" />
      <circle cx="84" cy="63" r="3.4" fill="#18181A" />
      <circle cx="57" cy="61.5" r="1.4" fill="#FFFFFF" />
      <circle cx="85" cy="61.5" r="1.4" fill="#FFFFFF" />
      {/* Smile */}
      <path d="M64 73 Q70 81 76 73 Z" fill="#18181A" />
      <path d="M66 76 Q70 79 74 76 Z" fill="#F27A8A" />
      {/* White dollar belly mark */}
      <circle cx="70" cy="101" r="10.5" fill="#FFFFFF" stroke="#18181A" strokeWidth="3" />
      <text
        x="70"
        y="106"
        textAnchor="middle"
        fill="#18181A"
        fontSize="13"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        $
      </text>
    </svg>
  );
}
