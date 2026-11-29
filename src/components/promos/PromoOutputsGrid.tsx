'use client';

import React from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { GeneratedPromoContent } from '@/lib/types/domain';

export function PromoOutputsGrid({
  promo,
  copiedKey,
  onCopy,
  onChangeField,
}: {
  promo: GeneratedPromoContent;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  onChangeField: <K extends keyof GeneratedPromoContent>(
    key: K,
    val: GeneratedPromoContent[K]
  ) => void;
}) {
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(promo.whatsappMessage)}`;

  return (
    <>
      <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[#0B2545]">WhatsApp Broadcast Message</h2>
            <Badge tone={promo.aiPowered ? 'emerald' : 'navy'}>
              {promo.aiPowered ? 'SmartVyapaar AI' : 'Smart Template'}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onCopy('wa', promo.whatsappMessage)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              {copiedKey === 'wa' ? (
                <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {copiedKey === 'wa' ? 'Copied' : 'Copy'}
            </button>
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              Share via WhatsApp
            </a>
          </div>
        </div>

        <label htmlFor="wa-message-editor" className="sr-only">
          Editable WhatsApp broadcast message
        </label>
        <textarea
          id="wa-message-editor"
          rows={6}
          value={promo.whatsappMessage}
          onChange={(e) => onChangeField('whatsappMessage', e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-emerald-50/40 p-3.5 text-sm text-slate-900 leading-relaxed"
        />
      </section>

      <div className="grid sm:grid-cols-2 gap-4 no-print">
        {[
          { key: 'advertisementCopy' as const, title: 'Product Advertisement' },
          { key: 'clearanceAnnouncement' as const, title: 'Clearance Announcement' },
          { key: 'bundlePromo' as const, title: 'Bundle Promotion' },
          { key: 'shortCaption' as const, title: 'Short Marketing Caption' },
        ].map((block) => (
          <section
            key={block.key}
            className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-2"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#0B2545]">
                {block.title}
              </h3>
              <button
                type="button"
                onClick={() => onCopy(block.key, promo[block.key])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
              >
                {copiedKey === block.key ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {copiedKey === block.key ? 'Copied' : 'Copy'}
              </button>
            </div>
            <textarea
              rows={3}
              aria-label={block.title}
              value={promo[block.key]}
              onChange={(e) => onChangeField(block.key, e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-2.5 text-sm text-slate-800 leading-relaxed"
            />
          </section>
        ))}
      </div>
    </>
  );
}
