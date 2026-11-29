import {
  answerShopQuestionLocally,
  buildOutOfScopeReply,
  type ChatMessageTurn,
  OFF_TOPIC_OR_INAPPROPRIATE,
} from '@/lib/ai/chatLocal';
import { generateGeminiWithFallback } from '@/lib/ai/client';
import { CHAT_SYSTEM_INSTRUCTION } from '@/lib/ai/prompts';
import { isGeminiConfigured } from '@/lib/config/env';
import { sanitizeForPrompt, sanitizeText } from '@/lib/security/sanitize';
import { calculateDashboardMetrics, runDeterministicTriage } from '@/lib/triage/engine';
import type {
  CustomBundle,
  InventoryItem,
  MerchantProfile,
  SupportedLanguage,
} from '@/lib/types/domain';

export { answerShopQuestionLocally, type ChatMessageTurn };

export interface ChatResponsePayload {
  reply: string;
  aiPowered: boolean;
  suggestedPrompts: string[];
}

function getSuggestedPrompts(lang: SupportedLanguage): string[] {
  if (lang === 'hi') {
    return [
      'कौन से प्रोडक्ट जल्दी एक्सपायर हो रहे हैं?',
      'वीकेंड बिक्री बढ़ाने के लिए सबसे अच्छा प्लान बताओ',
      'मेरी दुकान का कुल स्टॉक मूल्य कितना है?',
      'Amul Milk पर कितना डिस्काउंट देना चाहिए?',
    ];
  }
  if (lang === 'mr') {
    return [
      'कोणती उत्पादने लवकर एक्सपायर होणार आहेत?',
      'विक्री वाढवण्यासाठी सर्वोत्तम प्लॅन सांगा',
      'एकूण स्टॉक मूल्य किती आहे?',
      'Amul Milk वर किती सूट द्यावी?',
    ];
  }
  return [
    'Which items are expiring soon and what should I do?',
    'How can I boost sales and clear slow stock today?',
    'What is running low and my reorder budget?',
    'Compare my top categories by stock value',
  ];
}

/**
 * Answers merchant questions using structured Gemini turns separated from store JSON data,
 * falling back cleanly to deterministic localized advisor answers when unavailable.
 */
export async function generateVyapaarChatReply(params: {
  message: string;
  history: ChatMessageTurn[];
  items: InventoryItem[];
  customBundles: CustomBundle[];
  profile: MerchantProfile;
  language: SupportedLanguage;
}): Promise<ChatResponsePayload> {
  const { message, history, items, customBundles, profile, language } = params;
  const suggestedPrompts = getSuggestedPrompts(language);

  if (OFF_TOPIC_OR_INAPPROPRIATE.test(message)) {
    return {
      reply: buildOutOfScopeReply(language),
      aiPowered: false,
      suggestedPrompts,
    };
  }

  const localReply = answerShopQuestionLocally({
    question: message,
    history,
    items,
    customBundles,
    profile,
    language,
  });

  if (!isGeminiConfigured()) {
    return { reply: localReply, aiPowered: false, suggestedPrompts };
  }

  try {
    const metrics = calculateDashboardMetrics(items);
    const triage = runDeterministicTriage(items);

    const langInstruction =
      language === 'hi'
        ? 'Reply naturally in Hindi (Devanagari script) with ₹ INR amounts.'
        : language === 'mr'
          ? 'Reply naturally in Marathi (Devanagari script) with ₹ INR amounts.'
          : 'Reply clearly and conversationally in English for an Indian retail shopkeeper with ₹ INR amounts.';

    const storeContext = {
      businessName: sanitizeForPrompt(profile.businessName, 80),
      category: profile.businessCategory,
      location: sanitizeForPrompt(profile.shopLocation, 80),
      metrics,
      urgentClearance: triage.urgentClearance.slice(0, 10),
      restockAlerts: triage.restockAlerts.slice(0, 10),
      bundles: [...customBundles, ...triage.smartBundling.slice(0, 4)],
      inventory: items.slice(0, 40).map((i) => ({
        name: sanitizeForPrompt(i.name, 80),
        category: sanitizeForPrompt(i.category, 40),
        qty: i.quantity,
        unitPrice: i.unitPrice,
        date: i.expiryOrRestockDate,
        dateType: i.dateType,
        minThreshold: i.minThreshold,
      })),
    };

    const structuredContents = [
      {
        role: 'user' as const,
        parts: [
          {
            text: `${langInstruction}\n<store_context>\n${JSON.stringify(storeContext)}\n</store_context>`,
          },
        ],
      },
      {
        role: 'model' as const,
        parts: [{ text: 'Understood. I will ground all numbers and advice in the live store context.' }],
      },
      ...history.slice(-8).map((turn) => ({
        role: (turn.role === 'user' ? 'user' : 'model') as 'user' | 'model',
        parts: [{ text: sanitizeForPrompt(turn.content, 500) }],
      })),
      {
        role: 'user' as const,
        parts: [{ text: sanitizeForPrompt(message, 500) }],
      },
    ];

    const response = await generateGeminiWithFallback({
      contents: structuredContents,
      config: {
        systemInstruction: CHAT_SYSTEM_INSTRUCTION,
      },
    });

    const text = response.text?.trim();
    if (!text) {
      return { reply: localReply, aiPowered: false, suggestedPrompts };
    }

    return {
      reply: sanitizeText(text, 1800),
      aiPowered: true,
      suggestedPrompts,
    };
  } catch (err) {
    console.warn('[Gemini chat fallback]', (err as Error).message);
    return { reply: localReply, aiPowered: false, suggestedPrompts };
  }
}
