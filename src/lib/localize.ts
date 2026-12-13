import type { Language } from '@/i18n/strings';

/**
 * Tekst in meerdere talen. Engels is verplicht (fallback), de rest optioneel —
 * zo kan nieuwe content eerst in NL/EN aangeleverd worden en later aangevuld.
 */
export type Localized = { en: string } & Partial<Record<Language, string>>;

export function tr(text: Localized | string | null | undefined, language: Language): string {
  if (!text) return '';
  if (typeof text === 'string') return text;
  return text[language] ?? text.en ?? text.nl ?? '';
}
