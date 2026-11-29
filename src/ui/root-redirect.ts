import {
  isLocale,
  LOCALE_PATHS,
  LOCALE_STORAGE_KEY,
  type Locale,
  matchLocale,
} from '../i18n/locales';

function savedLocale(): Locale | undefined {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(saved) ? saved : undefined;
  } catch {
    return undefined;
  }
}

export function redirectToLocale(): void {
  const locale = savedLocale() ?? matchLocale(navigator.languages ?? [navigator.language]);
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  location.replace(`${base}/${LOCALE_PATHS[locale]}/${location.search}${location.hash}`);
}
