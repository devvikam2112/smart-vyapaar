import type { PromoTone, SupportedLanguage } from '@/lib/types/domain';

export const LANGUAGE_META: Record<
  SupportedLanguage,
  { label: string; nativeLabel: string; short: string }
> = {
  en: { label: 'English', nativeLabel: 'English', short: 'EN' },
  hi: { label: 'Hindi', nativeLabel: 'हिन्दी', short: 'HI' },
  mr: { label: 'Marathi', nativeLabel: 'मराठी', short: 'MR' },
};

export const TONE_META: Record<
  PromoTone,
  {
    label: string;
    description: string;
    hiLabel: string;
    mrLabel: string;
  }
> = {
  friendly: {
    label: 'Friendly',
    hiLabel: 'दोस्ताना (Friendly)',
    mrLabel: 'मैत्रीपूर्ण (Friendly)',
    description: 'Warm neighborhood greeting',
  },
  urgent: {
    label: 'Urgent',
    hiLabel: 'तुरंत क्लीयरेंस (Urgent)',
    mrLabel: 'तातडीचे क्लिअरन्स (Urgent)',
    description: 'Limited-stock / today-only push',
  },
  festive: {
    label: 'Festive',
    hiLabel: 'त्योहार स्पेशल (Festive)',
    mrLabel: 'सण विशेष (Festive)',
    description: 'Celebration & family combo vibe',
  },
  formal: {
    label: 'Formal',
    hiLabel: 'आधिकारिक (Formal)',
    mrLabel: 'अधिकृत (Formal)',
    description: 'Clear, structured store notice',
  },
  professional: {
    label: 'Professional',
    hiLabel: 'व्यावसायिक (Professional)',
    mrLabel: 'व्यावसायिक (Professional)',
    description: 'Crisp, trustworthy store update',
  },
  attractive: {
    label: 'Attractive',
    hiLabel: 'आकर्षक ऑफर (Attractive)',
    mrLabel: 'आकर्षक ऑफर (Attractive)',
    description: 'Offer-led value highlight',
  },
  local: {
    label: 'Local & Conversational',
    hiLabel: 'देसी दुकान अंदाज़ (Local)',
    mrLabel: 'स्थानिक दुकान शैली (Local)',
    description: 'Desi dukaan-style personal connect',
  },
};
