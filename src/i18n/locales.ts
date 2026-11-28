export const LOCALES = ['en', 'pt-BR', 'zh-Hans'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_PATHS: Record<Locale, string> = { en: 'en', 'pt-BR': 'pt-br', 'zh-Hans': 'zh' };

export const LOCALE_STORAGE_KEY = 'gezi.lang';

export function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale);
}

export function localeFromPath(path: string): Locale | undefined {
  return LOCALES.find((locale) => LOCALE_PATHS[locale] === path);
}

const PREFIX_RULES: Array<[prefix: string, locale: Locale]> = [
  ['pt', 'pt-BR'],
  ['zh', 'zh-Hans'],
  ['en', 'en'],
];

export function matchLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const lower = language.toLowerCase();
    const rule = PREFIX_RULES.find(
      ([prefix]) => lower === prefix || lower.startsWith(`${prefix}-`),
    );
    if (rule) return rule[1];
  }
  return DEFAULT_LOCALE;
}
