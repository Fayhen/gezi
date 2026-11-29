import type { Locale } from '../i18n';
import { BRAND_NAME } from '../i18n/brand';
import { absoluteUrl } from '../i18n/routes';

const CONTEXT = 'https://schema.org';

export type Question = { q: string; a: string };

export type BreadcrumbEntry = { label: string; path: string };

export function faqPage(questions: Question[], locale: Locale) {
  return {
    '@context': CONTEXT,
    '@type': 'FAQPage',
    inLanguage: locale,
    mainEntity: questions.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

export function breadcrumbList(entries: BreadcrumbEntry[]) {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: entries.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: entry.label,
      item: absoluteUrl(entry.path),
    })),
  };
}

export function webApplication(options: {
  name: string;
  description: string;
  path: string;
  locale: Locale;
}) {
  return {
    '@context': CONTEXT,
    '@type': 'WebApplication',
    name: options.name,
    alternateName: BRAND_NAME,
    description: options.description,
    url: absoluteUrl(options.path),
    inLanguage: options.locale,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
}
