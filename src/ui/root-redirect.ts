import { isLocale, LOCALE_STORAGE_KEY, type Locale, matchLocale } from '../i18n/locales';
import { localePath } from '../i18n/routes';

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
  location.replace(`${localePath(locale)}${location.search}${location.hash}`);
}
