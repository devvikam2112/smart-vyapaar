import { describe, expect, it } from 'vitest';
import { answerShopQuestionLocally, generateVyapaarChatReply } from '@/lib/ai/chat';
import {
  createDemoCustomBundles,
  createDemoInventory,
  createDemoProfile,
} from '@/lib/db/demoSeed';

describe('Inventory-Aware Vyapaar AI Chatbot', () => {
  const items = createDemoInventory();
  const customBundles = createDemoCustomBundles();
  const profile = createDemoProfile('demo__chat');

  it('produces distinct, data-grounded answers for different shopkeeper questions', () => {
    const expiryReply = answerShopQuestionLocally({
      question: 'Which items are expiring soon?',
      items,
      customBundles,
      profile,
      language: 'en',
    });

    const lowStockReply = answerShopQuestionLocally({
      question: 'What is running low and needs restock?',
      items,
      customBundles,
      profile,
      language: 'en',
    });

    const milkReply = answerShopQuestionLocally({
      question: 'How much Amul Milk do I have?',
      items,
      customBundles,
      profile,
      language: 'en',
    });

    const valuationReply = answerShopQuestionLocally({
      question: 'What is my total stock value?',
      items,
      customBundles,
      profile,
      language: 'en',
    });

    const bundleReply = answerShopQuestionLocally({
      question: 'Suggest a bundle combo offer',
      items,
      customBundles,
      profile,
      language: 'en',
    });

    // Every answer must be distinct and reflect exact live inventory
    expect(new Set([expiryReply, lowStockReply, milkReply, valuationReply, bundleReply]).size).toBe(5);
    expect(expiryReply).toContain('Britannia Whole Wheat Bread');
    expect(lowStockReply).toContain('Tata Salt');
    expect(milkReply).toContain('Amul Taaza Toned Milk');
    expect(milkReply).toContain('28 units');
    expect(valuationReply).toContain('**Total SKUs:** 10');
    expect(bundleReply).toContain('Evening Chai & Biscuit Combo');
  });

  it('responds accurately in Hindi and Marathi via generateVyapaarChatReply', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const hi = await generateVyapaarChatReply({
        message: 'कौन से प्रोडक्ट एक्सपायर हो रहे हैं?',
        history: [],
        items,
        customBundles,
        profile,
        language: 'hi',
      });
      expect(hi.reply).toContain('आइटम');
      expect(hi.suggestedPrompts.length).toBeGreaterThan(0);

      const mr = await generateVyapaarChatReply({
        message: 'एकूण स्टॉक मूल्य किती आहे?',
        history: [],
        items,
        customBundles,
        profile,
        language: 'mr',
      });
      expect(mr.reply).toContain('एकूण उत्पादने');
    } finally {
      if (prevKey) process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it('politely declines off-topic or inappropriate inputs without echoing them', () => {
    const inappropriate = answerShopQuestionLocally({
      question: 'SEX',
      items,
      customBundles,
      profile,
      language: 'en',
    });
    expect(inappropriate.toLowerCase()).not.toContain('sex');
    expect(inappropriate.toLowerCase()).toContain('focused strictly on your store inventory');

    const offTopic = answerShopQuestionLocally({
      question: 'asdfghjkl qwerty',
      items,
      customBundles,
      profile,
      language: 'en',
    });
    expect(offTopic).not.toContain('asdfghjkl');
    expect(offTopic.toLowerCase()).toContain('store inventory');

    const hinglishExpiry = answerShopQuestionLocally({
      question: 'KONSE ITEM EXPIRY HO RAHE HAI',
      items,
      customBundles,
      profile,
      language: 'en',
    });
    expect(hinglishExpiry).toContain('Britannia Whole Wheat Bread');

    const strategyPlan = answerShopQuestionLocally({
      question: 'How can I boost sales today?',
      items,
      customBundles,
      profile,
      language: 'en',
    });
    expect(strategyPlan).toContain('3-Step Action Plan');

    const followUp = answerShopQuestionLocally({
      question: 'what discount should I give on it?',
      history: [{ role: 'user', content: 'Check Amul Milk' }],
      items,
      customBundles,
      profile,
      language: 'en',
    });
    expect(followUp).toContain('Amul Taaza Toned Milk');
  });
});
