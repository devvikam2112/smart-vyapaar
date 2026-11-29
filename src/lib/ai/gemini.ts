import { Type } from '@google/genai';
import { z } from 'zod';
import { generateGeminiWithFallback } from '@/lib/ai/client';
import { buildDeterministicPromo, type PromoContextParams } from '@/lib/ai/fallback';
import {
  buildPromoPromptPayload,
  buildTriagePromptPayload,
  PROMO_SYSTEM_INSTRUCTION,
  TRIAGE_SYSTEM_INSTRUCTION,
} from '@/lib/ai/prompts';
import { isGeminiConfigured } from '@/lib/config/env';
import { sanitizeText } from '@/lib/security/sanitize';
import type {
  GeneratedPromoContent,
  InventoryItem,
  MerchantProfile,
  SmartBundleRecommendation,
  TriageReport,
} from '@/lib/types/domain';

export { buildDeterministicPromo, type PromoContextParams };

const aiTriageSchema = z.object({
  aiSummary: z.string().min(10).max(500),
  insights: z.array(z.string().min(5).max(240)).min(1).max(5),
  clearanceActions: z
    .array(
      z.object({
        itemId: z.string(),
        recommendedAction: z.string().min(5).max(220),
      })
    )
    .optional()
    .default([]),
  bundleSuggestions: z
    .array(
      z.object({
        title: z.string().min(3).max(100),
        itemIds: z.array(z.string()).min(2).max(3),
        reason: z.string().min(5).max(220),
        discountPercent: z.number().min(5).max(50),
        potentialBenefit: z.string().min(5).max(200),
      })
    )
    .optional()
    .default([]),
});

const aiPromoSchema = z.object({
  whatsappMessage: z.string().min(10).max(1000),
  advertisementCopy: z.string().min(10).max(800),
  clearanceAnnouncement: z.string().min(10).max(600),
  bundlePromo: z.string().min(10).max(600),
  signboardHeadline: z.string().min(4).max(120),
  signboardSubtext: z.string().min(4).max(220),
  shortCaption: z.string().min(5).max(240),
});

/**
 * Validates Gemini stock triage JSON output against a strict Zod schema.
 */
export function validateAiTriageOutput(rawJson: string) {
  const parsed = JSON.parse(rawJson);
  return aiTriageSchema.parse(parsed);
}

/**
 * Validates Gemini promo JSON output against a strict Zod schema.
 */
export function validateAiPromoOutput(rawJson: string) {
  const parsed = JSON.parse(rawJson);
  return aiPromoSchema.parse(parsed);
}

/**
 * Enriches deterministic triage calculations with Google Gemini retail insights and bundle suggestions.
 * Falls back cleanly to deterministic triage on timeout, invalid JSON, or missing credentials.
 */
export async function enhanceTriageWithGemini(
  items: InventoryItem[],
  deterministicReport: TriageReport,
  profile: MerchantProfile
): Promise<TriageReport> {
  if (!isGeminiConfigured() || items.length === 0) {
    return deterministicReport;
  }

  try {
    const prompt = buildTriagePromptPayload(items, deterministicReport, profile);
    const response = await generateGeminiWithFallback({
      contents: prompt,
      config: {
        systemInstruction: TRIAGE_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            aiSummary: { type: Type.STRING },
            insights: { type: Type.ARRAY, items: { type: Type.STRING } },
            clearanceActions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  itemId: { type: Type.STRING },
                  recommendedAction: { type: Type.STRING },
                },
                required: ['itemId', 'recommendedAction'],
              },
            },
            bundleSuggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  itemIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                  reason: { type: Type.STRING },
                  discountPercent: { type: Type.NUMBER },
                  potentialBenefit: { type: Type.STRING },
                },
                required: ['title', 'itemIds', 'reason', 'discountPercent', 'potentialBenefit'],
              },
            },
          },
          required: ['aiSummary', 'insights'],
        },
      },
    });

    if (!response.text) return deterministicReport;
    const validated = validateAiTriageOutput(response.text);

    const itemById = new Map(items.map((item) => [item.id, item]));
    const actionMap = new Map(
      validated.clearanceActions.map((a) => [a.itemId, sanitizeText(a.recommendedAction, 220)])
    );

    const enhancedClearance = deterministicReport.urgentClearance.map((c) => {
      const aiNote = actionMap.get(c.itemId);
      return aiNote ? { ...c, recommendedAction: aiNote, source: 'ai-enhanced' as const } : c;
    });

    const aiBundles: SmartBundleRecommendation[] = [];
    for (const b of validated.bundleSuggestions) {
      const matchedItems = b.itemIds
        .map((id) => itemById.get(id))
        .filter((x): x is InventoryItem => Boolean(x));
      if (matchedItems.length < 2) continue;

      const originalTotal =
        Math.round(matchedItems.reduce((sum, x) => sum + x.unitPrice, 0) * 100) / 100;
      const discountPercent = Math.round(Math.min(50, Math.max(5, b.discountPercent)));
      const suggestedBundlePrice = Math.max(
        1,
        Math.round(originalTotal * (1 - discountPercent / 100))
      );

      aiBundles.push({
        id: `ai-bundle-${matchedItems.map((m) => m.id).join('--')}`,
        title: sanitizeText(b.title, 100),
        itemIds: matchedItems.map((m) => m.id),
        itemNames: matchedItems.map((m) => m.name),
        reason: sanitizeText(b.reason, 220),
        originalTotal,
        suggestedBundlePrice,
        discountPercent,
        potentialBenefit: sanitizeText(b.potentialBenefit, 200),
        source: 'ai-enhanced',
      });
    }

    return {
      ...deterministicReport,
      aiPowered: true,
      aiSummary: sanitizeText(validated.aiSummary, 500),
      insights: validated.insights.map((s) => sanitizeText(s, 240)),
      urgentClearance: enhancedClearance,
      smartBundling: aiBundles.length > 0 ? aiBundles : deterministicReport.smartBundling,
    };
  } catch (err) {
    console.warn('[Gemini triage fallback]', (err as Error).message);
    return deterministicReport;
  }
}

/**
 * Generates localized WhatsApp & Counter Poster promotional copy via Gemini with Zod validation
 * and deterministic rule-based fallback.
 */
export async function generatePromoWithGemini(
  params: PromoContextParams
): Promise<GeneratedPromoContent> {
  const fallback = buildDeterministicPromo(params);
  if (!isGeminiConfigured()) {
    return fallback;
  }

  try {
    const prompt = buildPromoPromptPayload(params);
    const response = await generateGeminiWithFallback({
      contents: prompt,
      config: {
        systemInstruction: PROMO_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            whatsappMessage: { type: Type.STRING },
            advertisementCopy: { type: Type.STRING },
            clearanceAnnouncement: { type: Type.STRING },
            bundlePromo: { type: Type.STRING },
            signboardHeadline: { type: Type.STRING },
            signboardSubtext: { type: Type.STRING },
            shortCaption: { type: Type.STRING },
          },
          required: [
            'whatsappMessage',
            'advertisementCopy',
            'clearanceAnnouncement',
            'bundlePromo',
            'signboardHeadline',
            'signboardSubtext',
            'shortCaption',
          ],
        },
      },
    });

    if (!response.text) return fallback;
    const validated = validateAiPromoOutput(response.text);
    let whatsappMessage = sanitizeText(validated.whatsappMessage, 1000);
    if (
      params.includeMapsLink &&
      params.shopMapsUrl &&
      !whatsappMessage.includes('maps.google.com') &&
      !whatsappMessage.includes('google.com/maps')
    ) {
      const label =
        params.language === 'hi'
          ? 'दुकान लोकेशन'
          : params.language === 'mr'
            ? 'दुकानाचा पत्ता'
            : 'Visit Shop';
      whatsappMessage = `${whatsappMessage}\n🗺️ ${label}: ${params.shopMapsUrl}`;
    }

    return {
      whatsappMessage,
      advertisementCopy: sanitizeText(validated.advertisementCopy, 800),
      clearanceAnnouncement: sanitizeText(validated.clearanceAnnouncement, 600),
      bundlePromo: sanitizeText(validated.bundlePromo, 600),
      signboardHeadline: sanitizeText(validated.signboardHeadline, 120),
      signboardSubtext: sanitizeText(validated.signboardSubtext, 220),
      shortCaption: sanitizeText(validated.shortCaption, 240),
      language: params.language,
      tone: params.tone,
      aiPowered: true,
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn('[Gemini promo fallback]', (err as Error).message);
    return fallback;
  }
}
