import React from 'react';

interface SmartVyapaarLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
  inverted?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: 38,
  md: 44,
  lg: 54,
} as const;

export const OFFICIAL_TAGLINE = 'SmartVyapaar – Apna Vyapaar, Ab Aur Bhi Smart!';

export function SmartVyapaarLogo({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  inverted = false,
  className = '',
}: SmartVyapaarLogoProps) {
  const px = SIZE_MAP[size];

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <div
        className={`shrink-0 rounded-xl flex items-center justify-center ${
          inverted ? 'bg-white p-1 shadow-sm' : ''
        }`}
        style={{ width: px, height: px }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/smartvyapaar-logo.png"
          alt="SmartVyapaar logo"
          width={px}
          height={px}
          className="w-full h-full object-contain"
        />
      </div>

      {showWordmark && (
        <div className="flex flex-col leading-snug">
          <span
            className={`font-extrabold tracking-tight ${
              size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-lg' : 'text-xl'
            } ${inverted ? 'text-white' : 'text-[#0B2545]'}`}
          >
            Smart<span className={inverted ? 'text-emerald-400' : 'text-[#15803D]'}>Vyapaar</span>
          </span>
          {showTagline && (
            <span
              className={`text-xs font-semibold tracking-normal ${
                inverted ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              Apna Vyapaar, Ab Aur Bhi Smart!
            </span>
          )}
        </div>
      )}
    </div>
  );
}
