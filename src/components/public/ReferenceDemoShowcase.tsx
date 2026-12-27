"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Info } from "lucide-react";
import {
  CuteAnimalAvatar,
  CuteCat,
  CuteChick,
  CuteHippo,
  CuteStarMascot,
  CuteSunBadge,
} from "@/components/ui/CuteMascots";
import { formatCurrency } from "@/lib/utils";

type ScreenTab = "summary" | "home" | "pay";

const SAMPLE_PEOPLE = [
  { name: "Tifanny", remaining: "Rp 89.000", pct: "89%" },
  { name: "Joe", remaining: "Rp 130.000", pct: "87%" },
  { name: "Daniel", remaining: "Rp 170.000", pct: "83%" },
  { name: "Eva", remaining: "Rp 200.000", pct: "80%" },
];

const BUBBLE_AMOUNTS = [
  { id: "50k", label: "50K", value: 50000 },
  { id: "100k", label: "100K", value: 100000 },
  { id: "150k", label: "150K", value: 150000 },
  { id: "200k", label: "200K", value: 200000 },
  { id: "250k", label: "250K", value: 250000 },
  { id: "500k", label: "Full", value: 500000 },
];

/**
 * Interactive 3-phone cute DebtPay preview faithfully mirroring the uploaded
 * playful mascot reference (olive meadow progress + peeking chick & cat,
 * warm cream home with hippo/chick sky banner & sun/star tiles, and sky-blue
 * cloud-and-hill circular payment bubble selector).
 */
export function ReferenceDemoShowcase() {
  const [selectedBubble, setSelectedBubble] = useState("150k");
  const [showQrisOverlay, setShowQrisOverlay] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mobileScreen, setMobileScreen] = useState<ScreenTab>("home");

  const activeAmount =
    BUBBLE_AMOUNTS.find((b) => b.id === selectedBubble) || BUBBLE_AMOUNTS[2];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(String(activeAmount.value));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  /* SCREEN 1 (Left): Olive-green celebration + sky-blue ring + peeking Chick & Cat + white people card */
  const screenOne = (
    <article className="relative overflow-hidden rounded-[34px] bg-meadow text-white shadow-shell ring-2 ring-white/90 flex flex-col justify-between min-h-[650px]">
      <svg
        viewBox="0 0 360 280"
        className="pointer-events-none select-none absolute inset-x-0 top-0 w-full h-[280px]"
        aria-hidden="true"
      >
        <path d="M52 110L60 126L78 128L65 140L68 158L52 149L36 158L39 140L26 128L44 126Z" fill="#FCE77D" />
        <path d="M294 34L299 46L312 47L302 56L305 69L294 62L283 69L286 56L276 47L289 46Z" fill="#FCE77D" />
        <path d="M312 206L316 216L327 217L319 224L321 234L312 229L303 234L305 224L297 217L308 216Z" fill="#FFF3B0" />
        <circle cx="180" cy="170" r="92" fill="#7CA02E" opacity="0.55" />
      </svg>

      <div className="relative z-10 p-5 flex flex-col items-center text-center gap-2">
        <div className="w-full flex items-center justify-between">
          <Link href="/" aria-label="Back to homepage" className="text-white hover:opacity-80 p-1">
            <ArrowLeft className="w-5 h-5" strokeWidth={2.5} aria-hidden="true" />
          </Link>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-black/15 px-2.5 py-1 rounded-full">
            Sample Preview
          </span>
        </div>

        <h2 className="font-display font-bold text-3xl text-white">Selamat</h2>

        <div className="relative inline-flex items-center justify-center my-1">
          <div className="w-[144px] h-[144px] rounded-full border-[10px] border-skybright bg-meadow flex flex-col items-center justify-center shadow-card">
            <span className="font-display font-bold text-4xl text-white leading-none tabular-nums-clean">
              89%
            </span>
            <span className="text-sm font-bold text-white/95 mt-0.5">Lunas</span>
          </div>
          <CuteChick className="w-16 h-16 absolute -left-8 -bottom-2 -rotate-12" />
        </div>

        <span className="inline-flex items-center px-5 py-1.5 rounded-full bg-white text-warmorange font-display font-bold text-sm shadow-card -mt-3">
          Bagus!
        </span>
      </div>

      {/* Bottom white floating people leaderboard with peeking brown cat */}
      <div className="relative z-10 px-4 pb-4 pt-6">
        <CuteCat className="w-24 h-20 absolute -top-9 right-3 pointer-events-none" />
        <div className="rounded-[26px] bg-white text-ink p-3 shadow-card flex flex-col gap-1.5">
          {SAMPLE_PEOPLE.map((person, idx) => (
            <div
              key={person.name}
              className={`rounded-[16px] px-3 py-2.5 flex items-center justify-between gap-2 ${
                idx === 0 ? "bg-warmorange-soft" : "bg-transparent"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <CuteAnimalAvatar seed={person.name} className="w-9 h-9" />
                <span className="font-display font-bold text-sm text-ink truncate">
                  {person.name}
                </span>
              </div>
              <span className="font-display font-bold text-sm text-warmorange tabular-nums-clean shrink-0">
                {person.pct}
              </span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );

  /* SCREEN 2 (Middle): Warm cream card + top avatar pill + Sky Hippo/Chick banner + Sun & Star pastel tiles */
  const screenTwo = (
    <article className="app-shell-card bg-surface-creamCard p-5 flex flex-col justify-between min-h-[650px] gap-4">
      {/* Top avatar pill */}
      <div className="flex items-center justify-between gap-2 rounded-full bg-surface-pill p-1.5 pr-4">
        <div className="flex items-center gap-2.5 bg-white rounded-full py-1 pl-1.5 pr-4 shadow-sm">
          <CuteAnimalAvatar seed="Tifanny" className="w-9 h-9" />
          <span className="font-display font-bold text-sm text-ink">Tifanny</span>
        </div>
        <span className="font-display font-bold text-sm text-ink-soft">89%</span>
      </div>

      {/* Sky-blue Hippo + Chick banner */}
      <div className="relative overflow-hidden rounded-[24px] bg-skybright p-4 min-h-[195px] flex flex-col justify-between">
        <svg
          viewBox="0 0 360 200"
          className="pointer-events-none select-none absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <circle cx="322" cy="18" r="32" fill="#F9C74F" />
          <ellipse cx="332" cy="54" rx="44" ry="18" fill="#FFFFFF" opacity="0.95" />
          <path d="M0 132 Q70 98 150 144 T360 128 L360 200 L0 200 Z" fill="#9BC342" />
          <path d="M0 156 Q110 126 220 162 T360 148 L360 200 L0 200 Z" fill="#8BAE36" />
        </svg>

        <div className="relative z-10 max-w-[68%]">
          <h2 className="font-display font-bold text-xl text-ink leading-tight">
            Bayar Tagihan QRIS
          </h2>
          <p className="text-xs font-semibold text-ink/85 mt-0.5">
            Pilih nominal &amp; kirim bukti
          </p>
          <button
            type="button"
            onClick={() => setShowQrisOverlay((prev) => !prev)}
            className="mt-3 inline-flex items-center justify-center min-h-[38px] px-5 rounded-full bg-white text-ink font-display font-bold text-sm shadow-card hover:bg-warmorange-soft transition-colors"
          >
            {showQrisOverlay ? "Tutup QRIS" : "Mulai"}
          </button>
        </div>

        <CuteChick className="w-16 h-16 absolute left-0 -bottom-2 rotate-6 pointer-events-none" />
        <CuteHippo className="w-28 h-28 absolute -right-1 -bottom-2 pointer-events-none" />
      </div>

      {/* Toggle between real static QRIS card & cute Sun/Star action tiles */}
      {showQrisOverlay ? (
        <div className="rounded-[22px] bg-white p-4 shadow-card flex flex-col items-center gap-3 text-center">
          <div className="w-[156px] aspect-[3/4] rounded-[16px] overflow-hidden bg-surface-warm p-1.5">
            <img
              src="/qris-default.jpg"
              alt="Static QRIS code for Rayhan Athiyya Alfarizi"
              width={312}
              height={416}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex items-center justify-between w-full gap-2 rounded-[16px] bg-warmorange-soft px-3 py-2">
            <span className="font-display font-bold text-sm text-ink tabular-nums-clean">
              {formatCurrency(activeAmount.value, "IDR")}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-ink text-xs font-bold shadow-sm"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-paid-dark" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <h3 className="font-display font-bold text-lg text-ink px-1">Menu Cepat</h3>
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/status"
              className="group flex flex-col gap-2 rounded-[20px] bg-white p-2.5 shadow-sm hover:shadow-card transition-shadow"
            >
              <div className="w-full aspect-square rounded-[16px] bg-skybright flex items-center justify-center">
                <CuteSunBadge className="w-20 h-20 group-hover:scale-105 transition-transform" />
              </div>
              <div className="px-0.5">
                <p className="font-display font-bold text-sm text-ink leading-snug">
                  Cek Status Pembayaran
                </p>
                <p className="text-[11px] font-medium text-ink-muted mt-0.5">ID Transaksi</p>
              </div>
            </Link>

            <Link
              href="/share"
              className="group flex flex-col gap-2 rounded-[20px] bg-white p-2.5 shadow-sm hover:shadow-card transition-shadow"
            >
              <div className="w-full aspect-square rounded-[16px] bg-lavender flex items-center justify-center">
                <CuteStarMascot className="w-20 h-20 group-hover:scale-105 transition-transform" />
              </div>
              <div className="px-0.5">
                <p className="font-display font-bold text-sm text-ink leading-snug">
                  Kirim Bukti QRIS
                </p>
                <p className="text-[11px] font-medium text-ink-muted mt-0.5">Share / Galeri</p>
              </div>
            </Link>
          </div>
        </div>
      )}

      {/* Clean bottom action pill */}
      <Link href="/" className="btn-primary w-full bg-meadow hover:bg-meadow-deep">
        Lihat Semua Daftar Utang
      </Link>
    </article>
  );

  /* SCREEN 3 (Right): Sky-blue clouds & rolling hills with chunky white circular bubbles + peeking Hippo & Chick */
  const screenThree = (
    <article className="relative overflow-hidden rounded-[34px] bg-skybright shadow-shell ring-2 ring-white/90 p-5 flex flex-col justify-between min-h-[650px]">
      <svg
        viewBox="0 0 360 640"
        className="pointer-events-none select-none absolute inset-0 w-full h-full"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <ellipse cx="220" cy="22" rx="64" ry="24" fill="#FFFFFF" opacity="0.95" />
        <ellipse cx="38" cy="96" rx="34" ry="15" fill="#FFFFFF" opacity="0.9" />
        <ellipse cx="318" cy="148" rx="28" ry="11" fill="#FFFFFF" opacity="0.88" />
        <path d="M0 365 L95 270 L185 330 L275 245 L360 325 L360 640 L0 640 Z" fill="#5CBCE8" opacity="0.55" />
        <path d="M0 445 Q105 365 215 430 T360 405 L360 640 L0 640 Z" fill="#A5CC52" />
        <path d="M0 520 Q120 465 235 515 T360 490 L360 640 L0 640 Z" fill="#92BB3F" />
        <circle cx="140" cy="495" r="7" fill="#F4A842" />
        <circle cx="215" cy="465" r="7" fill="#F4A842" />
      </svg>

      {/* Top progress bar */}
      <div className="relative z-10 flex items-center justify-between">
        <Link href="/" aria-label="Back to homepage" className="text-white hover:opacity-80 p-1">
          <ArrowLeft className="w-5 h-5" strokeWidth={2.5} aria-hidden="true" />
        </Link>
        <div className="h-2 w-28 rounded-full bg-black/15 overflow-hidden" aria-hidden="true">
          <div className="h-full w-1/2 rounded-full bg-white" />
        </div>
        <button
          type="button"
          onClick={() => setShowQrisOverlay(true)}
          aria-label="Show static QRIS preview"
          className="text-white hover:opacity-80 p-1"
        >
          <Info className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Prompt title */}
      <div className="relative z-10 text-center my-2">
        <p className="text-xs font-extrabold uppercase tracking-wider text-ink/70">
          Pilih Nominal Bayar
        </p>
        <h2 className="font-display font-bold text-3xl text-ink tabular-nums-clean mt-1">
          {formatCurrency(activeAmount.value, "IDR")}
        </h2>
      </div>

      {/* 2x3 chunky white circular bubble buttons matching reference right screen */}
      <div className="relative z-10 grid grid-cols-2 gap-4 max-w-[244px] mx-auto w-full my-auto">
        {BUBBLE_AMOUNTS.map((item) => {
          const active = selectedBubble === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedBubble(item.id)}
              className={`aspect-square rounded-full flex flex-col items-center justify-center font-display font-bold text-2xl transition-transform active:scale-95 shadow-bubble ${
                active
                  ? "bg-meadow text-white ring-4 ring-white"
                  : "bg-white text-ink hover:bg-warmorange-soft"
              }`}
            >
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Peeking Chick (above bottom CTA) & Hippo (mid-right) */}
      <CuteHippo className="w-28 h-28 absolute -right-6 top-[50%] pointer-events-none" />
      <CuteChick className="w-16 h-16 absolute left-2 bottom-[74px] pointer-events-none" />

      <div className="relative z-10 pt-3">
        <button
          type="button"
          onClick={() => setShowQrisOverlay(true)}
          className="btn-primary w-full bg-ink/90 hover:bg-ink"
        >
          Bayar {formatCurrency(activeAmount.value, "IDR")}
        </button>
      </div>
    </article>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div>
          <h1 className="font-display font-bold text-2xl text-ink">
            DebtPay Cute UI Preview
          </h1>
          <p className="text-xs sm:text-sm font-medium text-ink-soft">
            Sample placeholder data only. Real Supabase records load automatically on the homepage once environment variables are configured.
          </p>
        </div>

        <div
          className="flex lg:hidden items-center gap-1.5 bg-white rounded-full p-1 shadow-card self-start"
          role="tablist"
          aria-label="Preview screen selector"
        >
          {(
            [
              { id: "summary", label: "89% Lunas" },
              { id: "home", label: "Home & QRIS" },
              { id: "pay", label: "Nominal" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={mobileScreen === t.id}
              onClick={() => setMobileScreen(t.id)}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold transition-colors ${
                mobileScreen === t.id
                  ? "bg-meadow text-white"
                  : "text-ink-soft hover:bg-surface-pill"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="hidden lg:grid lg:grid-cols-3 gap-6 items-start">
        {screenOne}
        {screenTwo}
        {screenThree}
      </div>

      <div className="lg:hidden max-w-[400px] w-full mx-auto">
        {mobileScreen === "summary" && screenOne}
        {mobileScreen === "home" && screenTwo}
        {mobileScreen === "pay" && screenThree}
      </div>
    </div>
  );
}
