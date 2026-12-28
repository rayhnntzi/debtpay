"use client";

import { useEffect, useRef, useState } from "react";
import { formatCurrency } from "@/lib/utils";

interface AnimatedNumberProps {
  value: number;
  mode?: "currency" | "number" | "percent";
  currencyCode?: string;
  duration?: number;
  prefix?: string;
  className?: string;
}

/**
 * Smooth easeOutCubic number count-up animation using requestAnimationFrame.
 * Respects prefers-reduced-motion automatically.
 */
export function AnimatedNumber({
  value,
  mode = "currency",
  currencyCode = "IDR",
  duration = 750,
  prefix = "",
  className,
}: AnimatedNumberProps) {
  const safeTarget = Number.isFinite(value) ? Math.round(value) : 0;
  const [display, setDisplay] = useState(0);
  const prevTargetRef = useRef(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || duration <= 0) {
      setDisplay(safeTarget);
      prevTargetRef.current = safeTarget;
      return;
    }

    const startVal = prevTargetRef.current;
    const delta = safeTarget - startVal;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // easeOutQuart
      const eased = 1 - Math.pow(1 - t, 4);
      const current = Math.round(startVal + delta * eased);
      setDisplay(current);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevTargetRef.current = safeTarget;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [safeTarget, duration]);

  const formatted =
    mode === "currency"
      ? formatCurrency(display, currencyCode)
      : mode === "percent"
      ? `${display}%`
      : new Intl.NumberFormat("en-US").format(display);

  return (
    <span className={className}>
      {prefix}
      {formatted}
    </span>
  );
}
