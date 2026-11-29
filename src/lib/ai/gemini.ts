import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { envConfig, isGeminiConfigured } from '@/lib/config/env';
import { formatINR } from '@/lib/format/indian';
import { sanitizeText } from '@/lib/validation/inventory';
import type {
  GeneratedPromoContent,
  InventoryItem,
  MerchantProfile,
  PromoTone,
  SmartBundleRecommendation,
  SupportedLanguage,
  TriageReport,
} from '@/lib/types/domain';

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

export function validateAiTriageOutput(rawJson: string) {
  const parsed = JSON.parse(rawJson);
  return aiTriageSchema.parse(parsed);
}

export function validateAiPromoOutput(rawJson: string) {
  const parsed = JSON.parse(rawJson);
  return aiPromoSchema.parse(parsed);
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs = 12_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Gemini API request timed out.')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function enhanceTriageWithGemini(
  items: InventoryItem[],
  deterministicReport: TriageReport,
  profile: MerchantProfile
): Promise<TriageReport> {
  if (!isGeminiConfigured() || items.length === 0) {
    return deterministicReport;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: envConfig.geminiApiKey });
    const compactItems = items.slice(0, 35).map((i) => ({
      id: i.id,
      name: i.name,
      category: i.category,
      qty: i.quantity,
      priceInr: i.unitPrice,
      date: i.expiryOrRestockDate,
      dateType: i.dateType,
      minThreshold: i.minThreshold,
    }));

    const prompt = [
      `You are SmartVyapaar AI Retail Advisor for an Indian shop "${sanitizeText(profile.businessName, 80)}" (${profile.businessCategory}) in ${sanitizeText(profile.shopLocation, 80)}.`,
      `Deterministic calculations already flagged ${deterministicReport.urgentClearance.length} clearance items and ${deterministicReport.restockAlerts.length} restock alerts.`,
      `Inventory snapshot (use ONLY these exact itemIds): ${JSON.stringify(compactItems)}`,
      `Flagged clearance IDs: ${JSON.stringify(deterministicReport.urgentClearance.map((c) => c.itemId))}`,
      `Provide practical, concise Indian retail guidance: an executive summary, 3 insights, sharper action tips for flagged clearance items, and up to 3 smart product bundles using ONLY valid itemIds from the snapshot.`,
    ].join('\n');

    const response = await withTimeout(
      ai.models.generateContent({
        model: envConfig.geminiModel,
        contents: prompt,
        config: {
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
      })
    );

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

      const originalTotal = Math.round(
        matchedItems.reduce((sum, x) => sum + x.unitPrice, 0) * 100
      ) / 100;
      const discountPercent = Math.round(Math.min(50, Math.max(5, b.discountPercent)));
      const suggestedBundlePrice = Math.max(
        1,
        Math.round(originalTotal * (1 - discountPercent / 100))
      );

      aiBundles.push({
        id: `ai-bundle-${matchedItems.map((m) => m.id).join('-')}`,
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

export interface PromoContextParams {
  productName: string;
  originalPrice: number;
  discountedPrice: number;
  discountPercent: number;
  bundleItems?: string[];
  promotionType: 'clearance' | 'bundle' | 'restock_arrival' | 'festival_offer';
  language: SupportedLanguage;
  tone: PromoTone;
  shopName: string;
  shopLocation: string;
  includeMapsLink?: boolean;
  shopMapsUrl?: string;
}

export function buildDeterministicPromo(params: PromoContextParams): GeneratedPromoContent {
  const {
    productName,
    originalPrice,
    discountedPrice,
    discountPercent,
    bundleItems,
    language,
    tone,
    shopName,
    shopLocation,
    includeMapsLink,
    shopMapsUrl,
  } = params;

  const orig = formatINR(originalPrice);
  const offer = formatINR(discountedPrice);
  const bundleLabel = bundleItems && bundleItems.length >= 2 ? bundleItems.join(' + ') : productName;
  const mapsLineEn = includeMapsLink && shopMapsUrl ? `\n🗺️ Visit Shop: ${shopMapsUrl}` : '';
  const mapsLineHi = includeMapsLink && shopMapsUrl ? `\n🗺️ दुकान का पता (Google Maps): ${shopMapsUrl}` : '';
  const mapsLineMr = includeMapsLink && shopMapsUrl ? `\n🗺️ दुकानाचा पत्ता (Google Maps): ${shopMapsUrl}` : '';

  if (language === 'hi') {
    const urgencyTag =
      tone === 'urgent'
        ? 'आज ही आख़िरी मौका!'
        : tone === 'festive'
          ? 'त्योहार स्पेशल ऑफर!'
          : tone === 'local'
            ? 'आपके अपने मोहल्ले की दुकान से खास ऑफर!'
            : 'सीमित समय के लिए विशेष बचत!';

    return {
      whatsappMessage: `🛍️ *${shopName}* (${shopLocation})\n✨ *${urgencyTag}*\n\n*${productName}* पर पाएं शानदार *${discountPercent}% की छूट*!\n💰 पहले: ~${orig}~ ➡️ अब सिर्फ *${offer}*\n\n📍 आज ही हमारी दुकान पर आएं या व्हाट्सएप पर ऑर्डर बुक करें। स्टॉक सीमित है!${mapsLineHi}`,
      advertisementCopy: `${shopName} लेकर आया है ${productName} पर ${discountPercent}% की बचत। सिर्फ ${offer} में ताज़ा और भरोसेमंद क्वालिटी — आज ही ${shopLocation} स्टोर पर पधारें।`,
      clearanceAnnouncement: `⚡ क्लीयरेंस सेल: ${productName} अब ${discountPercent}% छूट के साथ मात्र ${offer} में उपलब्ध है। पहले आएं, पहले पाएं!`,
      bundlePromo: `🎁 स्मार्ट कॉम्बो ऑफर: ${bundleLabel} एक साथ लें और ${discountPercent}% बचाएं — सिर्फ ${offer} में!`,
      signboardHeadline: `${discountPercent}% OFF • ${productName}`,
      signboardSubtext: `खास दाम: ${offer} (MRP ${orig}) | ${shopName}`,
      shortCaption: `${productName} सिर्फ ${offer} में! ${discountPercent}% बचत — ${shopName}, ${shopLocation}।`,
      language,
      tone,
      aiPowered: false,
      generatedAt: new Date().toISOString(),
    };
  }

  if (language === 'mr') {
    const urgencyTag =
      tone === 'urgent'
        ? 'फक्त आजच संधी!'
        : tone === 'festive'
          ? 'सणासुदीची खास ऑफर!'
          : tone === 'local'
            ? 'तुमच्या घरगुती दुकानातून खास बचत!'
            : 'मर्यादित काळासाठी विशेष सवलत!';

    return {
      whatsappMessage: `🛍️ *${shopName}* (${shopLocation})\n✨ *${urgencyTag}*\n\n*${productName}* वर मिळवा थेट *${discountPercent}% सूट*!\n💰 पूर्वी: ~${orig}~ ➡️ आता फक्त *${offer}*\n\n📍 आजच दुकानात भेट द्या किंवा WhatsApp वर ऑर्डर नोंदवा. मर्यादित स्टॉक!${mapsLineMr}`,
      advertisementCopy: `${shopName} मध्ये ${productName} वर ${discountPercent}% खास सवलत! केवळ ${offer} मध्ये दर्जेदार व ताजा माल — आजच ${shopLocation} येथे या.`,
      clearanceAnnouncement: `⚡ क्लिअरन्स ऑफर: ${productName} आता ${discountPercent}% सवलतीत फक्त ${offer} मध्ये! स्टॉक संपेपर्यंतच लागू.`,
      bundlePromo: `🎁 स्मार्ट कॉम्बो डील: ${bundleLabel} एकत्र घ्या आणि ${discountPercent}% वाचवा — फक्त ${offer}!`,
      signboardHeadline: `${discountPercent}% सूट • ${productName}`,
      signboardSubtext: `खास किंमत: ${offer} (पूर्वी ${orig}) | ${shopName}`,
      shortCaption: `${productName} फक्त ${offer} मध्ये! ${discountPercent}% बचत — ${shopName}, ${shopLocation}.`,
      language,
      tone,
      aiPowered: false,
      generatedAt: new Date().toISOString(),
    };
  }

  const toneLead: Record<PromoTone, string> = {
    professional: 'Neighborhood Value Update',
    friendly: 'Warm Greetings from Your Local Store',
    attractive: 'Unbeatable Neighborhood Savings',
    urgent: 'Today-Only Flash Clearance',
    festive: 'Festive Family Savings Offer',
    local: 'Apna Mohalla Special Deal',
  };

  return {
    whatsappMessage: `🛍️ *${shopName}* (${shopLocation})\n✨ *${toneLead[tone]}!*\n\nSave *${discountPercent}% OFF* on *${productName}* today!\n💰 Was: ~${orig}~ ➡️ Now Only *${offer}*\n\n📍 Walk in at ${shopLocation} or reply to reserve your pack before stock runs out!${mapsLineEn}`,
    advertisementCopy: `${toneLead[tone]} at ${shopName}: Get ${productName} for just ${offer} (${discountPercent}% off MRP ${orig}). Fresh neighborhood stock available while supplies last at ${shopLocation}.`,
    clearanceAnnouncement: `⚡ Clearance Alert: ${productName} is now ${discountPercent}% OFF at ${offer} (down from ${orig}). Hurry — limited counter stock!`,
    bundlePromo: `🎁 Smart Combo Deal: Grab ${bundleLabel} together for just ${offer} and save ${discountPercent}% on your basket!`,
    signboardHeadline: `${discountPercent}% OFF — ${productName}`,
    signboardSubtext: `Today Only: ${offer} (MRP ${orig}) • ${shopName}`,
    shortCaption: `Fresh deal at ${shopName}: ${productName} at ${offer} (${discountPercent}% OFF)!`,
    language,
    tone,
    aiPowered: false,
    generatedAt: new Date().toISOString(),
  };
}

export async function generatePromoWithGemini(
  params: PromoContextParams
): Promise<GeneratedPromoContent> {
  const fallback = buildDeterministicPromo(params);
  if (!isGeminiConfigured()) {
    return fallback;
  }

  const languageNames: Record<SupportedLanguage, string> = {
    en: 'English',
    hi: 'Hindi (written naturally in Devanagari script)',
    mr: 'Marathi (written naturally in Devanagari script)',
  };

  try {
    const ai = new GoogleGenAI({ apiKey: envConfig.geminiApiKey });
    const prompt = [
      `You are a hyperlocal Indian retail copywriter for "${sanitizeText(params.shopName, 80)}" located in "${sanitizeText(params.shopLocation, 80)}".`,
      `Write promotional copy in ${languageNames[params.language]} with a "${params.tone}" marketing tone.`,
      `Offer details:`,
      `- Promotion Type: ${params.promotionType}`,
      `- Product / Bundle: ${sanitizeText(params.productName, 100)}`,
      params.bundleItems?.length ? `- Bundle Items: ${params.bundleItems.join(', ')}` : '',
      `- Original Price: ${formatINR(params.originalPrice)}`,
      `- Discount: ${params.discountPercent}%`,
      `- Offer Price: ${formatINR(params.discountedPrice)}`,
      `Requirements: Concise, authentic Indian local commerce style, ready for WhatsApp broadcasts and printed counter signboards. Do not invent fake prices or unverified claims.`,
    ]
      .filter(Boolean)
      .join('\n');

    const response = await withTimeout(
      ai.models.generateContent({
        model: envConfig.geminiModel,
        contents: prompt,
        config: {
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
      })
    );

    if (!response.text) return fallback;
    const validated = validateAiPromoOutput(response.text);
    let whatsappMessage = sanitizeText(validated.whatsappMessage, 1000);
    if (params.includeMapsLink && params.shopMapsUrl && !whatsappMessage.includes('maps.google.com') && !whatsappMessage.includes('google.com/maps')) {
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
