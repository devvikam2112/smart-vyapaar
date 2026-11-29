import { formatINR } from '@/lib/format/indian';
import type {
  GeneratedPromoContent,
  PromoTone,
  SupportedLanguage,
} from '@/lib/types/domain';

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

type CanonicalTone = 'friendly' | 'urgent' | 'festive' | 'formal';

function toCanonicalTone(tone: PromoTone): CanonicalTone {
  switch (tone) {
    case 'urgent':
      return 'urgent';
    case 'festive':
      return 'festive';
    case 'formal':
    case 'professional':
      return 'formal';
    default:
      return 'friendly';
  }
}

/**
 * Generates deterministic, tone-distinct multilingual promotional broadcasts and counter posters
 * whenever live AI generation is unavailable or times out.
 */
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
  const canonicalTone = toCanonicalTone(tone);

  const mapsLineEn = includeMapsLink && shopMapsUrl ? `\n🗺️ Visit Shop: ${shopMapsUrl}` : '';
  const mapsLineHi =
    includeMapsLink && shopMapsUrl ? `\n🗺️ दुकान का पता (Google Maps): ${shopMapsUrl}` : '';
  const mapsLineMr =
    includeMapsLink && shopMapsUrl ? `\n🗺️ दुकानाचा पत्ता (Google Maps): ${shopMapsUrl}` : '';

  if (language === 'hi') {
    const toneMetaHi: Record<CanonicalTone, { tag: string; cta: string; adIntro: string }> = {
      friendly: {
        tag: 'आपके मोहल्ले के स्टोर की ओर से नमस्ते!',
        cta: 'आज ही मुस्कुराते हुए दुकान पर आएं या व्हाट्सएप पर ऑर्डर बुक करें।',
        adIntro: `${shopName} आपके परिवार की रोज़मर्रा की बचत के लिए लाया है`,
      },
      urgent: {
        tag: 'आज ही आख़िरी मौका • फ़्लैश क्लीयरेंस!',
        cta: 'स्टॉक तेज़ी से खत्म हो रहा है — आज शाम से पहले काउंटर पर आकर लाभ उठाएं!',
        adIntro: `केवल आज के लिए ${shopName} का तुरंत क्लीयरेंस ऑफर —`,
      },
      festive: {
        tag: 'त्योहार महा-बचत उत्सव!',
        cta: 'परिवार और दोस्तों के साथ त्योहार की खुशियां मनाएं — आज ही स्टोर पधारें!',
        adIntro: `शुभ त्योहार अवसर पर ${shopName} प्रस्तुत करता है`,
      },
      formal: {
        tag: 'आधिकारिक मूल्य एवं स्टॉक सूचना',
        cta: `अधिक जानकारी एवं बिलिंग हेतु ${shopLocation} स्थित शाखा पर संपर्क करें।`,
        adIntro: `${shopName} (${shopLocation}) द्वारा अधिकृत विशेष मूल्य अपडेट:`,
      },
    };
    const m = toneMetaHi[canonicalTone];
    return {
      whatsappMessage: `🛍️ *${shopName}* (${shopLocation})\n✨ *${m.tag}*\n\n*${productName}* पर पाएं *${discountPercent}% की छूट*!\n💰 पहले: ~${orig}~ ➡️ अब सिर्फ *${offer}*\n\n📍 ${m.cta}${mapsLineHi}`,
      advertisementCopy: `${m.adIntro} ${productName} पर ${discountPercent}% बचत (सिर्फ ${offer}, MRP ${orig}) — आज ही ${shopLocation} पधारें।`,
      clearanceAnnouncement: `⚡ क्लीयरेंस सूचना: ${productName} अब ${discountPercent}% छूट के साथ मात्र ${offer} में उपलब्ध है।`,
      bundlePromo: `🎁 स्मार्ट कॉम्बो ऑफर: ${bundleLabel} एक साथ लें और ${discountPercent}% बचाएं — सिर्फ ${offer} में!`,
      signboardHeadline: `${discountPercent}% छूट • ${productName}`,
      signboardSubtext: `विशेष मूल्य: ${offer} (MRP ${orig}) | ${shopName}`,
      shortCaption: `${productName} सिर्फ ${offer} में! ${discountPercent}% बचत — ${shopName}, ${shopLocation}।`,
      language,
      tone,
      aiPowered: false,
      generatedAt: new Date().toISOString(),
    };
  }

  if (language === 'mr') {
    const toneMetaMr: Record<CanonicalTone, { tag: string; cta: string; adIntro: string }> = {
      friendly: {
        tag: 'तुमच्या घरगुती दुकानातून सस्नेह नमस्कार!',
        cta: 'आजच दुकानात भेट द्या किंवा WhatsApp वर ऑर्डर नोंदवा.',
        adIntro: `${shopName} आपल्या रोजच्या बचतीसाठी खास घेऊन आले आहे`,
      },
      urgent: {
        tag: 'फक्त आजच संधी • तातडीची क्लिअरन्स!',
        cta: 'स्टॉक मर्यादित आहे — आज रात्रीपूर्वीच दुकानातून घ्या!',
        adIntro: `फक्त आजपुरती ${shopName} ची जलद क्लिअरन्स ऑफर —`,
      },
      festive: {
        tag: 'सणासुदीचा महा-बचत महोत्सव!',
        cta: 'सणाचा आनंद द्विगुणित करा — आजच सहकुटुंब दुकानात या!',
        adIntro: `सणानिमित्त ${shopName} सादर करत आहे खास सवलत —`,
      },
      formal: {
        tag: 'अधिकृत दर व सवलत सूचना',
        cta: `अधिक माहिती व खरेदीसाठी ${shopLocation} शाखेत संपर्क साधावा.`,
        adIntro: `${shopName} (${shopLocation}) तर्फे अधिकृत दरपत्रक अपडेट:`,
      },
    };
    const m = toneMetaMr[canonicalTone];
    return {
      whatsappMessage: `🛍️ *${shopName}* (${shopLocation})\n✨ *${m.tag}*\n\n*${productName}* वर मिळवा *${discountPercent}% सूट*!\n💰 पूर्वी: ~${orig}~ ➡️ आता फक्त *${offer}*\n\n📍 ${m.cta}${mapsLineMr}`,
      advertisementCopy: `${m.adIntro} ${productName} वर ${discountPercent}% सवलत! केवळ ${offer} मध्ये (MRP ${orig}) — आजच ${shopLocation} येथे या.`,
      clearanceAnnouncement: `⚡ क्लिअरन्स ऑफर: ${productName} आता ${discountPercent}% सवलतीत फक्त ${offer} मध्ये!`,
      bundlePromo: `🎁 स्मार्ट कॉम्बो डील: ${bundleLabel} एकत्र घ्या आणि ${discountPercent}% वाचवा — फक्त ${offer}!`,
      signboardHeadline: `${discountPercent}% सूट • ${productName}`,
      signboardSubtext: `विशेष किंमत: ${offer} (पूर्वी ${orig}) | ${shopName}`,
      shortCaption: `${productName} फक्त ${offer} मध्ये! ${discountPercent}% बचत — ${shopName}, ${shopLocation}.`,
      language,
      tone,
      aiPowered: false,
      generatedAt: new Date().toISOString(),
    };
  }

  const toneMetaEn: Record<CanonicalTone, { lead: string; cta: string; prefix: string }> = {
    friendly: {
      lead: 'Warm Greetings from Your Neighborhood Store',
      cta: `Stop by ${shopLocation} anytime today or reply here to reserve your pack!`,
      prefix: `Neighborhood Pick at ${shopName}:`,
    },
    urgent: {
      lead: 'Today-Only Flash Clearance — Final Counter Stock',
      cta: `Stock moves fast — walk in at ${shopLocation} before closing tonight!`,
      prefix: `Urgent Clearance Alert at ${shopName}:`,
    },
    festive: {
      lead: 'Festive Celebration Family Savings',
      cta: `Celebrate with extra savings at ${shopLocation} — bring the whole family!`,
      prefix: `Festive Special from ${shopName}:`,
    },
    formal: {
      lead: 'Official Store Price Revision Notice',
      cta: `Available at the ${shopLocation} counter during standard store hours.`,
      prefix: `Official Store Update (${shopName}):`,
    },
  };

  const en = toneMetaEn[canonicalTone];
  return {
    whatsappMessage: `🛍️ *${shopName}* (${shopLocation})\n✨ *${en.lead}*\n\nEnjoy *${discountPercent}% OFF* on *${productName}*!\n💰 Was: ~${orig}~ ➡️ Now Only *${offer}*\n\n📍 ${en.cta}${mapsLineEn}`,
    advertisementCopy: `${en.prefix} ${productName} is available at ${offer} (${discountPercent}% off MRP ${orig}) while current ${shopLocation} stock lasts.`,
    clearanceAnnouncement: `⚡ Clearance Alert: ${productName} is now ${discountPercent}% OFF at ${offer} (down from ${orig}). Hurry — limited counter stock!`,
    bundlePromo: `🎁 Smart Combo Deal: Grab ${bundleLabel} together for just ${offer} and save ${discountPercent}% on your basket!`,
    signboardHeadline: `${discountPercent}% OFF — ${productName}`,
    signboardSubtext: `Today Only: ${offer} (MRP ${orig}) • ${shopName}`,
    shortCaption: `${en.lead}: ${productName} at ${offer} (${discountPercent}% OFF) — ${shopName}!`,
    language,
    tone,
    aiPowered: false,
    generatedAt: new Date().toISOString(),
  };
}
