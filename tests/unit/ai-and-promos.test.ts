import { describe, expect, it } from 'vitest';
import {
  buildDeterministicPromo,
  enhanceTriageWithGemini,
  generatePromoWithGemini,
  validateAiPromoOutput,
  validateAiTriageOutput,
} from '@/lib/ai/gemini';
import { runDeterministicTriage } from '@/lib/triage/engine';
import { createDemoInventory, createDemoProfile } from '@/lib/db/demoSeed';

describe('AI Output Validation & Multilingual Promo Fallbacks', () => {
  it('validates structured AI triage output and rejects malformed JSON', () => {
    const valid = JSON.stringify({
      aiSummary: 'Focus on dairy clearance today and replenish staples.',
      insights: ['Clear milk within 48 hours.', 'Reorder Tata Salt before evening rush.'],
      clearanceActions: [{ itemId: 'demo-item-1', recommendedAction: 'Place near billing counter.' }],
      bundleSuggestions: [],
    });
    expect(validateAiTriageOutput(valid).insights).toHaveLength(2);

    expect(() => validateAiTriageOutput('{"aiSummary":"short"}')).toThrow();
  });

  it('validates structured AI promo output', () => {
    const validPromo = JSON.stringify({
      whatsappMessage: 'Special offer on Amul Milk at Shree Ganesh Kirana today!',
      advertisementCopy: 'Fresh milk available at 25% off today in Dadar West.',
      clearanceAnnouncement: 'Clearance sale: 25% off Amul Milk while stock lasts.',
      bundlePromo: 'Buy Milk + Bread combo and save 15% today.',
      signboardHeadline: '25% OFF Amul Milk',
      signboardSubtext: 'Today Only at Counter • ₹21',
      shortCaption: 'Fresh dairy savings at Shree Ganesh Kirana!',
    });
    expect(validateAiPromoOutput(validPromo).signboardHeadline).toBe('25% OFF Amul Milk');
  });

  it('generates localized English, Hindi, and Marathi promos deterministically', () => {
    const base = {
      productName: 'Britannia Bread',
      originalPrice: 55,
      discountedPrice: 36,
      discountPercent: 35,
      promotionType: 'clearance' as const,
      tone: 'urgent' as const,
      shopName: 'Shree Ganesh Kirana',
      shopLocation: 'Dadar West, Mumbai',
    };

    const en = buildDeterministicPromo({ ...base, language: 'en' });
    const hi = buildDeterministicPromo({ ...base, language: 'hi' });
    const mr = buildDeterministicPromo({ ...base, language: 'mr' });

    expect(en.whatsappMessage).toContain('35% OFF');
    expect(hi.whatsappMessage).toContain('छूट');
    expect(mr.whatsappMessage).toContain('सूट');
  });

  it('gracefully falls back to deterministic engine when GEMINI_API_KEY is absent', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const items = createDemoInventory();
      const profile = createDemoProfile('demo__test');
      const det = runDeterministicTriage(items);

      const report = await enhanceTriageWithGemini(items, det, profile);
      expect(report.aiPowered).toBe(false);
      expect(report.urgentClearance.length).toBeGreaterThan(0);

      const promo = await generatePromoWithGemini({
        productName: 'Amul Milk',
        originalPrice: 28,
        discountedPrice: 21,
        discountPercent: 25,
        promotionType: 'clearance',
        language: 'hi',
        tone: 'friendly',
        shopName: profile.businessName,
        shopLocation: profile.shopLocation,
      });
      expect(promo.aiPowered).toBe(false);
      expect(promo.language).toBe('hi');
    } finally {
      if (prevKey) process.env.GEMINI_API_KEY = prevKey;
    }
  });
});
