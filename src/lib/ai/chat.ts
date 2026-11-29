import { generateGeminiWithFallback } from '@/lib/ai/client';
import { CHAT_SYSTEM_INSTRUCTION } from '@/lib/ai/prompts';
import { isGeminiConfigured } from '@/lib/config/env';
import { formatIndianDate, formatIndianNumber, formatINR } from '@/lib/format/indian';
import { sanitizeForPrompt, sanitizeText } from '@/lib/security/sanitize';
import {
  buildAnalyticsBreakdown,
  calculateDashboardMetrics,
  runDeterministicTriage,
} from '@/lib/triage/engine';
import type {
  CustomBundle,
  InventoryItem,
  MerchantProfile,
  SupportedLanguage,
} from '@/lib/types/domain';

export interface ChatMessageTurn {
  role: 'user' | 'assistant';
  content: string;
}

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

const OFF_TOPIC_OR_INAPPROPRIATE =
  /\b(sex|porn|nude|xxx|fuck|shit|bitch|asshole|drugs|weapon|bomb|kill|murder|casino|betting|crypto|bitcoin|movie|cricket|politics|girlfriend|boyfriend|joke|poem)\b/i;

const RETAIL_DOMAIN_KEYWORDS =
  /(stock|inventory|item|product|price|cost|mrp|expir|restock|low|short|order|reorder|bundle|combo|promo|offer|discount|whatsapp|poster|sheet|csv|gst|gstin|pan|tax|shop|store|profit|margin|sale|sell|boost|increase|reduce|waste|weekend|strategy|plan|compare|advice|tip|recommend|category|dairy|snack|beverage|staple|bakery|milk|bread|salt|oil|tea|maggi|surf|bhujia|juice|parle|value|worth|total|summary|health|expensive|cheap|highest|lowest|list|all|help|how|why|what|which|konse|kaun|kya|kitna|batao|dikhao|maal|dukaan|sasta|mahanga|कैसे|स्टॉक|एक्सपायर|कीमत|दाम|बंडल|कॉम्बो|प्रमोशन|व्हाट्सएप|दुकान|कुल|कितना|रीस्टॉक|कम|ऑर्डर|प्रोडक्ट|उत्पादन|किती|एकूण|दर|दिनांक|माल|कमी|सूट|विक्री)/i;

function buildOutOfScopeReply(lang: SupportedLanguage): string {
  if (lang === 'hi') {
    return 'मैं केवल आपकी दुकान की इन्वेंटरी, एक्सपायरी अलर्ट, रीस्टॉक प्लानिंग, कीमत, GST/PAN और ग्राहक प्रमोशन से जुड़े सवालों में मदद करता हूँ। कृपया अपने स्टोर या किसी प्रोडक्ट के बारे में पूछें।';
  }
  if (lang === 'mr') {
    return 'मी फक्त तुमच्या दुकानातील इन्व्हेंटरी, एक्सपायरी अलर्ट, रीस्टॉक, दर, GST/PAN आणि प्रमोशन संबंधित प्रश्नांसाठी मदत करतो. कृपया तुमच्या दुकानाबद्दल किंवा उत्पादनाबद्दल विचारा.';
  }
  return "I'm SmartVyapaar AI, focused strictly on your store inventory, expiry clearance, restock planning, pricing, GST/PAN verification, and customer promotions. Please ask a question related to your shop or stock.";
}

function findMatchedItems(query: string, items: InventoryItem[]): InventoryItem[] {
  return items.filter((item) => {
    const cleanName = item.name.toLowerCase().replace(/\(.*?\)/g, '').trim();
    const tokens = cleanName.split(/\s+/).filter((t) => t.length >= 3);
    return query.includes(cleanName) || tokens.some((tok) => query.includes(tok));
  });
}

/**
 * Generates localized EN/HI/MR answers backed deterministically by live inventory,
 * triage rules, and recent conversation follow-ups.
 */
export function answerShopQuestionLocally(params: {
  question: string;
  history?: ChatMessageTurn[];
  items: InventoryItem[];
  customBundles: CustomBundle[];
  profile: MerchantProfile;
  language: SupportedLanguage;
}): string {
  const { question, history = [], items, customBundles, profile, language } = params;
  const q = question.toLowerCase().trim();

  if (OFF_TOPIC_OR_INAPPROPRIATE.test(q)) {
    return buildOutOfScopeReply(language);
  }

  if (
    /^(hi|hello|hey|namaste|namaskar|hola|good morning|good evening|नमस्ते|नमस्कार)[!.\s]*$/i.test(
      q
    )
  ) {
    if (language === 'hi') {
      return `नमस्ते! मैं **${profile.businessName}** का SmartVyapaar AI सहायक हूँ।\n\nअभी आपके पास **${items.length} प्रोडक्ट** ट्रैक हो रहे हैं। आप मुझसे पूछ सकते हैं:\n• कौन से सामान जल्दी एक्सपायर हो रहे हैं\n• रीस्टॉक के लिए क्या ऑर्डर करना है\n• बिक्री बढ़ाने के लिए कॉम्बो और WhatsApp प्लान`;
    }
    if (language === 'mr') {
      return `नमस्कार! मी **${profile.businessName}** चा SmartVyapaar AI सहाय्यक आहे.\n\nसध्या **${items.length} उत्पादने** ट्रॅक होत आहेत. तुम्ही विचारू शकता:\n• लवकर एक्सपायर होणारे माल\n• रीस्टॉक ऑर्डर यादी\n• विक्री वाढवण्यासाठी कॉम्बो व WhatsApp ऑफर्स`;
    }
    return `Namaste! I am your **SmartVyapaar AI Advisor** for **${profile.businessName}**.\n\nI have live access to all **${items.length} products** in your register. Ask me anything like:\n• *"Which items need urgent clearance today?"*\n• *"Give me a weekend plan to boost sales"*\n• *"How much Amul Milk is left and what discount fits?"*`;
  }

  if (/^(thanks|thank you|thx|ok|okay|great|cool|awesome|धन्यवाद|शुक्रिया)[!.\s]*$/i.test(q)) {
    return language === 'hi'
      ? 'आपका स्वागत है! जब भी स्टॉक, डिस्काउंट या कॉम्बो प्लानिंग में मदद चाहिए, बेझिझक पूछें।'
      : language === 'mr'
        ? 'स्वागत आहे! स्टॉक, सवलत किंवा कॉम्बो नियोजनासाठी कधीही विचारा.'
        : 'Happy to help! Let me know anytime you want to review shelf expiry, supplier reorders, or create a neighborhood offer.';
  }

  const metrics = calculateDashboardMetrics(items);
  const triage = runDeterministicTriage(items);
  const analytics = buildAnalyticsBreakdown(items);

  let matchedItems = findMatchedItems(q, items);
  if (
    matchedItems.length === 0 &&
    /\b(it|this|that|iska|ispar|uspar|uspe|they|them)\b/i.test(q) &&
    history.length > 0
  ) {
    const recentCombined = history
      .slice(-3)
      .map((h) => h.content.toLowerCase())
      .join(' ');
    matchedItems = findMatchedItems(recentCombined, items).slice(0, 2);
  }

  if (matchedItems.length > 0 && !/(all|summary|total|everything|sab|सगळे|सभी)/i.test(q)) {
    const sections = matchedItems.slice(0, 3).map((item) => {
      const value = formatINR(item.quantity * item.unitPrice);
      const clr = triage.urgentClearance.find((c) => c.itemId === item.id);
      const rst = triage.restockAlerts.find((r) => r.itemId === item.id);

      if (language === 'hi') {
        const actionLine = clr
          ? `**सुझाव:** तुरंत **${clr.suggestedDiscountPercent}% छूट** (${formatINR(clr.discountedPrice)}) के साथ काउंटर के सामने रखें। संभावित रिकवरी: ${formatINR(clr.estimatedRecoveryValue, true)}।`
          : rst
            ? `**सुझाव:** स्टॉक कम है — सप्लायर से **+${rst.recommendedReorderQty} यूनिट** (लगभग ${formatINR(rst.estimatedCost)}) मंगवाएं।`
            : `**स्थिति:** स्टॉक स्वस्थ है और मांग के अनुसार संतुलित है।`;
        return `**${item.name}** (${item.category})\n• मात्रा: **${item.quantity} यूनिट** (न्यूनतम सीमा: ${item.minThreshold})\n• दर: **${formatINR(item.unitPrice)}** | कुल मूल्य: **${value}**\n• तारीख: ${formatIndianDate(item.expiryOrRestockDate)}\n• ${actionLine}`;
      }
      if (language === 'mr') {
        const actionLine = clr
          ? `**शिफारस:** तात्काळ **${clr.suggestedDiscountPercent}% सूट** (${formatINR(clr.discountedPrice)}) देऊन विक्री वाढवा.`
          : rst
            ? `**शिफारस:** स्टॉक कमी आहे — **+${rst.recommendedReorderQty} युनिट्स** (अंदाजे ${formatINR(rst.estimatedCost)}) ऑर्डर करा.`
            : `**स्थिती:** स्टॉक सुरक्षित पातळीवर आहे.`;
        return `**${item.name}** (${item.category})\n• संख्या: **${item.quantity} युनिट्स** (किमान: ${item.minThreshold})\n• दर: **${formatINR(item.unitPrice)}** | एकूण: **${value}**\n• दिनांक: ${formatIndianDate(item.expiryOrRestockDate)}\n• ${actionLine}`;
      }

      const recommendation = clr
        ? `**Recommended Action:** Flagged for **Urgent Clearance** (${clr.reasons[0]}). Offer **${clr.suggestedDiscountPercent}% OFF** (${formatINR(clr.discountedPrice)}) via WhatsApp Broadcast & Counter Poster to recover ~**${formatINR(clr.estimatedRecoveryValue, true)}**.`
        : rst
          ? `**Recommended Action:** Flagged for **Restock Alert** (${rst.explanation}). Reorder **+${rst.recommendedReorderQty} units** (est. **${formatINR(rst.estimatedCost)}**).`
          : `**Status:** Healthy shelf level (${item.quantity} units vs min ${item.minThreshold}). Ideal to pair as a popular anchor item in a Smart Bundle.`;

      return `**${item.name}** (${item.category})\n• Stock on Hand: **${item.quantity} units** (Min threshold: ${item.minThreshold})\n• Unit Price: **${formatINR(item.unitPrice)}** | Total Value: **${value}**\n• ${item.dateType === 'expiry' ? 'Expiry Date' : 'Restock Date'}: **${formatIndianDate(item.expiryOrRestockDate)}**\n• ${recommendation}`;
    });

    const footer =
      language === 'hi'
        ? 'क्या मैं इस प्रोडक्ट के लिए कॉम्बो डील या डिस्काउंट रणनीति सुझाऊँ?'
        : language === 'mr'
          ? 'या उत्पादनासाठी कॉम्बो डील किंवा सवलत योजना सुचवू का?'
          : 'Want me to suggest a bundle deal or discount strategy for this item?';

    return `${sections.join('\n\n')}\n\n${footer}`;
  }

  if (
    /(boost|increase|strategy|plan|reduce|waste|weekend|grow|advice|tip|what should i do|प्लान|प्लॅन|विक्री|बिक्री)/i.test(
      q
    )
  ) {
    const topClr = triage.urgentClearance[0];
    const topRst = triage.restockAlerts[0];
    const topBundle = triage.smartBundling[0];

    if (language === 'hi') {
      return `**${profile.businessName} के लिए आज का 3-चरणीय बिज़नेस एक्शन प्लान:**\n\n1. **तुरंत कैश रिकवरी:** ${
        topClr
          ? `**${topClr.itemName}** पर **${topClr.suggestedDiscountPercent}% छूट** चलाकर लगभग **${formatINR(metrics.clearanceOpportunityValue, true)}** की फंसी हुई पूंजी निकालें।`
          : 'अभी कोई एक्सपायरी जोखिम नहीं है।'
      }\n2. **स्टॉकआउट रोकें:** ${
        topRst
          ? `**${topRst.itemName}** (सिर्फ ${topRst.currentQuantity} बचा) और ${Math.max(0, triage.restockAlerts.length - 1)} अन्य कम स्टॉक आइटम का सप्लायर ऑर्डर आज ही भेजें।`
          : 'सभी जरूरी सामान पर्याप्त मात्रा में हैं।'
      }\n3. **औसत बिल बढ़ाएं:** ${
        topBundle
          ? `**"${topBundle.title}"** को **${formatINR(topBundle.suggestedBundlePrice)}** में काउंटर पर प्रमोट करें और Promo Studio से Google Maps लिंक के साथ WhatsApp पर भेजें।`
          : '2+ प्रोडक्ट मिलाकर अपना कॉम्बो बनाएं।'
      }`;
    }

    if (language === 'mr') {
      return `**${profile.businessName} साठी आजचा 3-टप्प्यांचा बिझनेस अ‍ॅक्शन प्लॅन:**\n\n1. **तातडीची रोख वसुली (~${formatINR(metrics.clearanceOpportunityValue, true)}):** ${
        topClr
          ? `**${topClr.itemName}** वर **${topClr.suggestedDiscountPercent}% सूट** (${formatINR(topClr.discountedPrice)}) देऊन बिलिंग काउंटरवर ठेवा.`
          : 'सध्या कोणतीही तातडीची एक्सपायरी जोखीम नाही.'
      }\n2. **स्टॉकआउट टाळा:** ${
        topRst
          ? `**${topRst.itemName}** (फक्त ${topRst.currentQuantity} शिल्लक) साठी **+${topRst.recommendedReorderQty} युनिट्स** आजच मागवा.`
          : 'सर्व आवश्यक वस्तू सुरक्षित पातळीवर आहेत.'
      }\n3. **सरासरी बिल वाढवा:** ${
        topBundle
          ? `**"${topBundle.title}"** फक्त **${formatINR(topBundle.suggestedBundlePrice)}** मध्ये WhatsApp व काउंटर पोस्टरवरून प्रमोट करा.`
          : '2+ उत्पादनांचा स्वतःचा कॉम्बो तयार करा.'
      }`;
    }

    return `Here is a tailored **3-Step Action Plan** for **${profile.businessName}** right now:\n\n1. **Recover At-Risk Shelf Cash (~${formatINR(metrics.clearanceOpportunityValue, true)}):** ${
      topClr
        ? `Prioritize **${topClr.itemName}** (${topClr.quantity} units) with a **${topClr.suggestedDiscountPercent}% flash offer** (${formatINR(topClr.discountedPrice)}) placed right beside the billing counter.`
        : 'Your shelf expiry risk is currently low — focus on regular cross-selling.'
    }\n2. **Protect Daily Footfall (Stop Stockouts):** ${
      topRst
        ? `**${topRst.itemName}** is down to **${topRst.currentQuantity} units** (below min ${topRst.minThreshold}). Reorder **+${topRst.recommendedReorderQty} units** before peak evening hours.`
        : 'All fast-moving staples are safely above threshold.'
    }\n3. **Lift Average Customer Basket:** ${
      topBundle
        ? `Push **"${topBundle.title}"** at **${formatINR(topBundle.suggestedBundlePrice)}** (${topBundle.discountPercent}% OFF) using a Hindi/Marathi WhatsApp Broadcast with your Google Maps store link.`
        : 'Create a custom 2-item combo in Promo Studio to move slower SKUs alongside daily essentials.'
    }`;
  }

  const categories = Array.from(new Set(items.map((i) => i.category)));
  const matchedCats = categories.filter((c) => q.includes(c.toLowerCase().split('&')[0].trim()));
  if (matchedCats.length >= 2 || /(compare|top categor|breakdown|category wise)/i.test(q)) {
    const topCats = analytics.categoryDistribution
      .slice(0, 5)
      .map(
        (c, idx) =>
          `${idx + 1}. **${c.category}** — **${formatINR(c.valuation, true)}** (${c.count} SKU, ${c.totalUnits} units)`
      );
    const topName = analytics.categoryDistribution[0]?.category || 'Top category';
    const topVal = formatINR(analytics.categoryDistribution[0]?.valuation ?? 0, true);
    if (language === 'hi') {
      return `**${profile.businessName}** की श्रेणियों के अनुसार स्टॉक मूल्य:\n\n${topCats.join('\n')}\n\n**निष्कर्ष:** **${topName}** में सबसे ज़्यादा पूंजी (**${topVal}**) लगी है।`;
    }
    if (language === 'mr') {
      return `**${profile.businessName}** मधील वर्गवारीनुसार स्टॉक मूल्य:\n\n${topCats.join('\n')}\n\n**निरीक्षण:** **${topName}** मध्ये सर्वाधिक भांडवल (**${topVal}**) गुंतलेले आहे.`;
    }
    return `Here is how your inventory value is distributed across categories at **${profile.businessName}**:\n\n${topCats.join('\n')}\n\n**Insight:** **${topName}** holds your highest working capital (**${topVal}**).`;
  }

  if (matchedCats.length === 1) {
    const cat = matchedCats[0];
    const catItems = items.filter((i) => i.category === cat);
    const catVal = catItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    const list = catItems
      .map(
        (i) =>
          `• **${i.name}** — ${i.quantity} @ ${formatINR(i.unitPrice)} (${formatIndianDate(i.expiryOrRestockDate)})`
      )
      .join('\n');
    if (language === 'hi') {
      return `**${cat}** श्रेणी में **${catItems.length} आइटम** (कुल मूल्य **${formatINR(catVal)}**):\n\n${list}`;
    }
    if (language === 'mr') {
      return `**${cat}** विभागात **${catItems.length} उत्पादने** (एकूण मूल्य **${formatINR(catVal)}**):\n\n${list}`;
    }
    return `Your **${cat}** category holds **${catItems.length} SKU(s)** worth **${formatINR(catVal)}**:\n\n${list}`;
  }

  if (
    /(expensive|costliest|highest price|cheapest|lowest price|most stock|highest qty|sasta|mahanga)/i.test(
      q
    ) &&
    items.length > 0
  ) {
    const byPriceDesc = [...items].sort((a, b) => b.unitPrice - a.unitPrice);
    const byQtyDesc = [...items].sort((a, b) => b.quantity - a.quantity);
    if (/cheap|lowest price|sasta/i.test(q)) {
      const item = byPriceDesc[byPriceDesc.length - 1];
      return language === 'hi'
        ? `सबसे किफायती आइटम **${item.name}** (**${formatINR(item.unitPrice)}**) है — ${item.quantity} यूनिट स्टॉक में उपलब्ध।`
        : language === 'mr'
          ? `सर्वात स्वस्त उत्पादन **${item.name}** (**${formatINR(item.unitPrice)}**) आहे — ${item.quantity} युनिट्स शिल्लक.`
          : `Your most affordable SKU is **${item.name}** at **${formatINR(item.unitPrice)}/unit** (${item.quantity} units in stock) — great as a low-cost add-on at checkout.`;
    }
    if (/most stock|highest qty/i.test(q)) {
      const item = byQtyDesc[0];
      return language === 'hi'
        ? `सबसे अधिक स्टॉक **${item.name}** (**${item.quantity} यूनिट**, मूल्य **${formatINR(item.quantity * item.unitPrice)}**) का है।`
        : language === 'mr'
          ? `सर्वाधिक स्टॉक **${item.name}** (**${item.quantity} युनिट्स**, मूल्य **${formatINR(item.quantity * item.unitPrice)}**) आहे.`
          : `Your highest-volume SKU is **${item.name}** with **${item.quantity} units** (total shelf value **${formatINR(item.quantity * item.unitPrice)}**). Consider pairing it in a Smart Bundle to speed up turnover.`;
    }
    const top = byPriceDesc[0];
    return language === 'hi'
      ? `सबसे महंगा आइटम **${top.name}** (**${formatINR(top.unitPrice)}/यूनिट**) है — ${top.quantity} यूनिट उपलब्ध।`
      : language === 'mr'
        ? `सर्वात महाग उत्पादन **${top.name}** (**${formatINR(top.unitPrice)}/युनिट**) आहे — ${top.quantity} युनिट्स शिल्लक.`
        : `Your highest-priced SKU is **${top.name}** at **${formatINR(top.unitPrice)}/unit** (${top.quantity} units on hand, total **${formatINR(top.quantity * top.unitPrice)}**).`;
  }

  if (
    /(expir|clear|old|excess|overstock|discount|kharab|एक्सपायर|क्लीयर|एक्सपायरी|सूट|छूट)/i.test(
      q
    )
  ) {
    if (triage.urgentClearance.length === 0) {
      return language === 'hi'
        ? 'बढ़िया! अभी आपकी दुकान में कोई भी प्रोडक्ट एक्सपायरी या ओवरस्टॉक जोखिम में नहीं है।'
        : language === 'mr'
          ? 'छान! सध्या तुमच्या दुकानात कोणतेही उत्पादन एक्सपायरी किंवा जास्त स्टॉक धोक्यात नाही.'
          : 'Great news — none of your tracked items are currently at expiry or overstock risk!';
    }
    const top = triage.urgentClearance.slice(0, 5).map((c) => {
      const daysTxt =
        c.daysUntilExpiry !== null
          ? c.daysUntilExpiry <= 0
            ? 'expired/today'
            : `${c.daysUntilExpiry}d left`
          : 'overstocked';
      return `• **${c.itemName}** (${c.quantity} units, ${daysTxt}) → **${c.suggestedDiscountPercent}% OFF** (${formatINR(c.discountedPrice)}), est. recovery **${formatINR(c.estimatedRecoveryValue, true)}**`;
    });
    const lead =
      language === 'hi'
        ? `अभी **${triage.urgentClearance.length} आइटम** पर तुरंत क्लीयरेंस ध्यान देने की ज़रूरत है:`
        : language === 'mr'
          ? `सध्या **${triage.urgentClearance.length} उत्पादनांवर** तात्काळ क्लिअरन्स आवश्यक आहे:`
          : `You have **${triage.urgentClearance.length} item(s)** needing clearance attention right now:`;
    return `${lead}\n\n${top.join('\n')}`;
  }

  if (/(restock|low|short|empty|order|buy|reorder|supplier|khatam|kam|रीस्टॉक|कम|ऑर्डर|कमी|मागवा)/i.test(q)) {
    if (triage.restockAlerts.length === 0) {
      return language === 'hi'
        ? 'सभी प्रोडक्ट सुरक्षित न्यूनतम स्टॉक सीमा से ऊपर हैं।'
        : language === 'mr'
          ? 'सर्व उत्पादने किमान मर्यादेपेक्षा जास्त आहेत.'
          : 'All items are comfortably above their minimum safety thresholds right now.';
    }
    const totalCost = triage.restockAlerts.reduce((s, r) => s + r.estimatedCost, 0);
    const list = triage.restockAlerts.map(
      (r) =>
        `• **${r.itemName}**: **${r.currentQuantity} left** (min ${r.minThreshold}) → +${r.recommendedReorderQty} (~${formatINR(r.estimatedCost)})`
    );
    if (language === 'hi') {
      return `**${triage.restockAlerts.length} आइटम** कम बचे हैं (कुल अनुमानित बजट: **${formatINR(totalCost)}**):\n\n${list.join('\n')}`;
    }
    if (language === 'mr') {
      return `**${triage.restockAlerts.length} उत्पादने** कमी आहेत (अंदाजे खर्च: **${formatINR(totalCost)}**):\n\n${list.join('\n')}`;
    }
    return `**${triage.restockAlerts.length} SKU(s)** are running critically low (total estimated reorder budget: **${formatINR(totalCost)}**):\n\n${list.join('\n')}`;
  }

  if (/(bundle|combo|promo|whatsapp|sale|offer|marketing|poster|बंडल|कॉम्बो|प्रमोशन|व्हाट्सएप)/i.test(q)) {
    const allCombos = [
      ...customBundles.map(
        (b) =>
          `• **${b.title}** *(Custom)* — **${formatINR(b.bundlePrice)}** (${b.discountPercent}% OFF)`
      ),
      ...triage.smartBundling.map(
        (b) =>
          `• **${b.title}** — **${formatINR(b.suggestedBundlePrice)}** (${b.discountPercent}% OFF) — ${b.potentialBenefit}`
      ),
    ];
    const comboText =
      allCombos.length > 0
        ? allCombos.slice(0, 4).join('\n')
        : 'Add at least 2 products to unlock bundle ideas.';

    if (language === 'hi') {
      return `बिक्री बढ़ाने के लिए आज के सर्वश्रेष्ठ कॉम्बो सुझाव:\n\n${comboText}\n\n**"प्रमोशन स्टूडियो"** में जाकर आप WhatsApp मैसेज, Google Maps लिंक और प्रिंट पोस्टर बना सकते हैं।`;
    }
    if (language === 'mr') {
      return `विक्री वाढवण्यासाठी आजचे सर्वोत्तम कॉम्बो पर्याय:\n\n${comboText}\n\n**"प्रमोशन स्टुडिओ"** मधून WhatsApp मेसेज आणि पोस्टर तयार करा.`;
    }
    return `Here are your highest-converting bundle ideas at **${profile.businessName}**:\n\n${comboText}\n\nOpen **Promo Studio** to customize the discount, switch between English/हिन्दी/मराठी, attach your Google Maps store link, and download a Counter Poster PNG!`;
  }

  if (/(value|worth|total|how much|summary|health|overview|status|list|all|कितना|कुल|एकूण|स्थिति)/i.test(q)) {
    if (language === 'hi') {
      return `**${profile.businessName}** का लाइव बिज़नेस सारांश:\n• कुल प्रोडक्ट: **${metrics.totalProducts}** (${formatIndianNumber(metrics.totalQuantity)} यूनिट)\n• कुल स्टॉक मूल्य: **${formatINR(metrics.totalValuation)}**\n• क्लीयरेंस अवसर: **${triage.urgentClearance.length} आइटम** (~${formatINR(metrics.clearanceOpportunityValue, true)} रिकवरी)\n• रीस्टॉक अलर्ट: **${metrics.lowStockCount} आइटम**`;
    }
    if (language === 'mr') {
      return `**${profile.businessName}** चा थेट आढावा:\n• एकूण उत्पादने: **${metrics.totalProducts}** (${formatIndianNumber(metrics.totalQuantity)} युनिट्स)\n• एकूण स्टॉक मूल्य: **${formatINR(metrics.totalValuation)}**\n• क्लिअरन्स संधी: **${triage.urgentClearance.length} उत्पादने**\n• रीस्टॉक अलर्ट: **${metrics.lowStockCount} उत्पादने**`;
    }
    return `Here is the live store snapshot for **${profile.businessName}** (${profile.shopLocation}):\n\n• **Total SKUs:** ${metrics.totalProducts} (${formatIndianNumber(metrics.totalQuantity)} total units)\n• **Total Inventory Valuation:** ${formatINR(metrics.totalValuation)}\n• **Urgent Clearance:** ${triage.urgentClearance.length} item(s) (est. recovery **${formatINR(metrics.clearanceOpportunityValue, true)}**)\n• **Restock Alerts:** ${metrics.lowStockCount} item(s) below threshold`;
  }

  if (/(gst|gstin|pan|tax|verify|sheet|csv|export|import|scan)/i.test(q)) {
    const verified = profile.taxIdVerified
      ? profile.gstin
        ? `GSTIN ${profile.gstin}`
        : `PAN ${profile.pan}`
      : null;
    if (language === 'hi') {
      return `**स्टोर अनुपालन एवं टूल्स:**\n• **टैक्स आईडी:** ${verified ? `सत्यापित (${verified})` : 'अभी सत्यापित नहीं'}\n• **इन्वेंटरी टूल्स:** आइटम जोड़ें, बल्क पेस्ट करें, बिल स्कैन करें या सुरक्षित CSV / Google Sheets में एक्सपोर्ट करें।`;
    }
    if (language === 'mr') {
      return `**स्टोअर कर व साधने:**\n• **टॅक्स आयडी:** ${verified ? `सत्यापित (${verified})` : 'अद्याप सत्यापित नाही'}\n• **इन्व्हेंटरी साधने:** उत्पादने जोडा, बल्क पेस्ट करा, बिल स्कॅन करा किंवा सुरक्षित CSV / Google Sheets वर एक्सपोर्ट करा.`;
    }
    return `**Store Compliance & Tools:**\n• **Tax ID Status:** ${verified ? `Verified (${verified})` : 'Not yet verified'} (verify or update anytime in **Store & Services**)\n• **Inventory Tools:** Use **Inventory** to add items, paste bulk rows, scan bills/labels, download formula-safe CSVs, or export to Google Sheets.`;
  }

  if (!RETAIL_DOMAIN_KEYWORDS.test(q)) {
    return buildOutOfScopeReply(language);
  }

  return language === 'hi'
    ? `**${profile.businessName}** में अभी **${metrics.totalProducts} प्रोडक्ट** (${formatINR(metrics.totalValuation)}) ट्रैक हो रहे हैं — ${triage.urgentClearance.length} क्लीयरेंस और ${triage.restockAlerts.length} रीस्टॉक अलर्ट सक्रिय हैं। आप किस प्रोडक्ट या श्रेणी के बारे में जानना चाहेंगे?`
    : language === 'mr'
      ? `**${profile.businessName}** मध्ये सध्या **${metrics.totalProducts} उत्पादने** (${formatINR(metrics.totalValuation)}) ट्रॅक होत आहेत. कोणत्या उत्पादनाची माहिती हवी आहे?`
      : `I'm tracking **${metrics.totalProducts} SKUs** worth **${formatINR(metrics.totalValuation)}** for **${profile.businessName}** (${triage.urgentClearance.length} clearance alerts, ${triage.restockAlerts.length} restock alerts). Could you share which product, category, or sales goal you'd like me to analyze?`;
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
