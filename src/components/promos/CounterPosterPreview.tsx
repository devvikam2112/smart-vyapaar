'use client';

import React from 'react';
import { Download, Printer, Tag } from 'lucide-react';
import { formatIndianDate, formatINR, getTodayIsoDate } from '@/lib/format/indian';
import type { SupportedLanguage } from '@/lib/types/domain';

export type PosterTheme = 'dukaan' | 'festive' | 'minimal';

const POSTER_COPY: Record<
  SupportedLanguage,
  {
    counterBadge: string;
    offWord: string;
    mrpWord: string;
    nowWord: string;
    footerNote: string;
    validLabel: string;
    verifiedDeal: string;
  }
> = {
  en: {
    counterBadge: "Today's Counter Special",
    offWord: 'OFF',
    mrpWord: 'MRP',
    nowWord: 'NOW',
    footerNote: 'ASK AT BILLING COUNTER • LIMITED STOCK',
    validLabel: 'Valid',
    verifiedDeal: 'SmartVyapaar Verified Deal',
  },
  hi: {
    counterBadge: 'आज का काउंटर स्पेशल ऑफर',
    offWord: 'छूट',
    mrpWord: 'पहले दाम',
    nowWord: 'अब',
    footerNote: 'बिलिंग काउंटर पर पूछें • स्टॉक सीमित है',
    validLabel: 'मान्य',
    verifiedDeal: 'SmartVyapaar सत्यापित ऑफर',
  },
  mr: {
    counterBadge: 'आजचा काउंटर स्पेशल ऑफर',
    offWord: 'सूट',
    mrpWord: 'पूर्वी दर',
    nowWord: 'फक्त',
    footerNote: 'बिलिंग काउंटरवर विचारा • मर्यादित स्टॉक',
    validLabel: 'वैध',
    verifiedDeal: 'SmartVyapaar प्रमाणित ऑफर',
  },
};

function downloadPosterPng(params: {
  shopName: string;
  shopLocation: string;
  headline: string;
  subtext: string;
  discountPercent: number;
  originalPrice: number;
  offerPrice: number;
  theme: PosterTheme;
  language: SupportedLanguage;
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 1240;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const copy = POSTER_COPY[params.language];
  const palettes: Record<
    PosterTheme,
    { bg1: string; bg2: string; accent: string; pill: string; text: string; sub: string }
  > = {
    dukaan: {
      bg1: '#0B2545',
      bg2: '#0D4433',
      accent: '#22C55E',
      pill: '#15803D',
      text: '#FFFFFF',
      sub: '#D1FAE5',
    },
    festive: {
      bg1: '#5C1111',
      bg2: '#9A3412',
      accent: '#FBBF24',
      pill: '#B45309',
      text: '#FFFBEB',
      sub: '#FDE68A',
    },
    minimal: {
      bg1: '#FFFFFF',
      bg2: '#F0FDF4',
      accent: '#15803D',
      pill: '#0B2545',
      text: '#0B2545',
      sub: '#334155',
    },
  };

  const p = palettes[params.theme];
  const grad = ctx.createLinearGradient(0, 0, 1000, 1240);
  grad.addColorStop(0, p.bg1);
  grad.addColorStop(1, p.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1000, 1240);

  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 14;
  ctx.strokeRect(32, 32, 936, 1176);

  ctx.fillStyle = p.sub;
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(params.shopName.toUpperCase(), 500, 115);
  ctx.font = '500 24px sans-serif';
  ctx.fillText(params.shopLocation, 500, 155);

  ctx.fillStyle = p.pill;
  ctx.beginPath();
  ctx.roundRect(260, 215, 480, 130, 65);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 64px sans-serif';
  ctx.fillText(`${params.discountPercent}% ${copy.offWord}`, 500, 302);

  ctx.fillStyle = p.text;
  ctx.font = '800 54px sans-serif';
  const words = params.headline.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 820) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, idx) => {
    ctx.fillText(l, 500, 455 + idx * 70);
  });

  ctx.fillStyle = params.theme === 'minimal' ? '#0B2545' : 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(140, 700, 720, 220, 28);
  ctx.fill();

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 30px sans-serif';
  ctx.fillText(`${copy.mrpWord}: ${formatINR(params.originalPrice)}`, 500, 765);

  ctx.fillStyle = '#4ADE80';
  ctx.font = '900 84px sans-serif';
  ctx.fillText(`${copy.nowWord} ${formatINR(params.offerPrice)}`, 500, 870);

  ctx.fillStyle = p.sub;
  ctx.font = '600 28px sans-serif';
  ctx.fillText(params.subtext.slice(0, 56), 500, 1005);

  ctx.fillStyle = p.accent;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(copy.footerNote, 500, 1100);
  ctx.fillStyle = p.sub;
  ctx.font = '500 20px sans-serif';
  ctx.fillText(`${copy.verifiedDeal} • ${formatIndianDate(getTodayIsoDate())}`, 500, 1155);

  const link = document.createElement('a');
  link.download = 'smartvyapaar-counter-poster.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

const POSTER_THEME_CLASSES: Record<PosterTheme, string> = {
  dukaan:
    'bg-gradient-to-br from-[#0B2545] via-[#0F3460] to-[#0E4D38] text-white border-[#22C55E]',
  festive:
    'bg-gradient-to-br from-[#6B1111] via-[#8E2411] to-[#9A3412] text-amber-50 border-amber-400',
  minimal: 'bg-gradient-to-b from-white to-emerald-50 text-[#0B2545] border-[#15803D]',
};

export function CounterPosterPreview(props: {
  shopName: string;
  shopLocation: string;
  headline: string;
  subtext: string;
  discountPercent: number;
  originalPrice: number;
  discountedPrice: number;
  language: SupportedLanguage;
  posterTheme: PosterTheme;
  setPosterTheme: (theme: PosterTheme) => void;
}) {
  const {
    shopName,
    shopLocation,
    headline,
    subtext,
    discountPercent,
    originalPrice,
    discountedPrice,
    language,
    posterTheme,
    setPosterTheme,
  } = props;

  const copy = POSTER_COPY[language];

  return (
    <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-base font-bold text-[#0B2545]">In-Store Counter Signboard Poster</h2>
          <p className="text-xs text-slate-600">
            Pick a theme, download as PNG for WhatsApp Status, or print for your shop counter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Counter poster theme"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs"
          >
            {(
              [
                { id: 'dukaan', label: 'Dukaan' },
                { id: 'festive', label: 'Festive' },
                { id: 'minimal', label: 'Minimal' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={posterTheme === t.id}
                onClick={() => setPosterTheme(t.id)}
                className={`px-2.5 py-1 rounded-md font-semibold ${
                  posterTheme === t.id
                    ? 'bg-[#0B2545] text-white'
                    : 'text-slate-700 hover:text-[#0B2545]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              downloadPosterPng({
                shopName,
                shopLocation,
                headline,
                subtext,
                discountPercent,
                originalPrice,
                offerPrice: discountedPrice,
                theme: posterTheme,
                language,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download PNG
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#06172E]"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Print
          </button>
        </div>
      </div>

      <div
        className={`rounded-2xl border-4 p-6 sm:p-8 text-center space-y-5 shadow-lg ${POSTER_THEME_CLASSES[posterTheme]}`}
      >
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.2em] opacity-90">
            {shopName} • {shopLocation}
          </p>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-wider ${
              posterTheme === 'minimal'
                ? 'bg-[#0B2545] text-white'
                : 'bg-white/15 text-white border border-white/25'
            }`}
          >
            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
            {copy.counterBadge}
          </span>
        </div>

        <div className="inline-block rounded-2xl bg-[#15803D] text-white px-7 py-2.5 shadow-md">
          <span className="text-3xl sm:text-4xl font-black tracking-tight">
            {discountPercent}% {copy.offWord}
          </span>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight">{headline}</h3>
          <p className="text-sm opacity-90 max-w-md mx-auto">{subtext}</p>
        </div>

        <div
          className={`max-w-sm mx-auto rounded-2xl p-4 border ${
            posterTheme === 'minimal'
              ? 'bg-[#0B2545] text-white border-[#0B2545]'
              : 'bg-black/30 border-white/20'
          }`}
        >
          <p className="text-xs uppercase tracking-wider text-slate-200">
            {copy.mrpWord} <span className="line-through">{formatINR(originalPrice)}</span>
          </p>
          <p className="text-3xl sm:text-4xl font-black text-emerald-300 mt-0.5">
            {copy.nowWord} {formatINR(discountedPrice)}
          </p>
        </div>

        <div className="pt-2 border-t border-current/15 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold opacity-90">
          <span>{copy.footerNote}</span>
          <span>
            {copy.validLabel} {formatIndianDate(getTodayIsoDate())}
          </span>
        </div>
      </div>
    </section>
  );
}
