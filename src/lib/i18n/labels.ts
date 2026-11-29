import { EN_STRINGS } from '@/lib/i18n/en';
import { HI_STRINGS } from '@/lib/i18n/hi';
import { LANGUAGE_META, TONE_META } from '@/lib/i18n/meta';
import { MR_STRINGS } from '@/lib/i18n/mr';
import type { UIStrings } from '@/lib/i18n/types';
import type { SupportedLanguage } from '@/lib/types/domain';

export { EN_STRINGS, LANGUAGE_META, TONE_META, type UIStrings };

export const UI_STRINGS: Record<SupportedLanguage, UIStrings> = {
  en: EN_STRINGS,
  hi: HI_STRINGS,
  mr: MR_STRINGS,
};

/**
 * Dynamically code-splits Hindi and Marathi locale bundles on demand in the browser
 * so initial English renders avoid eager parsing of non-active translation packs.
 */
export async function loadLocaleStrings(lang: SupportedLanguage): Promise<UIStrings> {
  if (lang === 'hi') {
    const mod = await import('@/lib/i18n/hi');
    return mod.HI_STRINGS;
  }
  if (lang === 'mr') {
    const mod = await import('@/lib/i18n/mr');
    return mod.MR_STRINGS;
  }
  return EN_STRINGS;
}
