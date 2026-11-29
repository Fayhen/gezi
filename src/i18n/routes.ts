import { LOCALE_PATHS, type Locale } from './locales';

export const SITE_PAGES = ['templates', 'how-to-print', 'about', 'licenses'] as const;

export type SitePage = (typeof SITE_PAGES)[number];

export const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

export function localePath(locale: Locale, slug = ''): string {
  return `${BASE_PATH}/${LOCALE_PATHS[locale]}/${slug ? `${slug}/` : ''}`;
}

export function assetPath(path: string): string {
  return `${BASE_PATH}/${path.replace(/^\//, '')}`;
}

export function absoluteUrl(path: string): string {
  return new URL(path, import.meta.env.SITE).href;
}
