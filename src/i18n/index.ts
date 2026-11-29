import type { Locale } from './locales';
import { en, type Messages } from './messages/en';
import { ptBR } from './messages/pt-BR';
import { zhHans } from './messages/zh-Hans';

export * from './locales';
export type { Messages } from './messages/en';

export type Plural = { one: string; other: string };

export type Params = Record<string, string | number>;

const MESSAGES: Record<Locale, Messages> = { en, 'pt-BR': ptBR, 'zh-Hans': zhHans };

export function messagesFor(locale: Locale): Messages {
  return MESSAGES[locale];
}

export function format(template: string, params: Params = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export function plural(locale: Locale, forms: Plural, count: number, params: Params = {}): string {
  const rule = new Intl.PluralRules(locale).select(count);
  return format(rule === 'one' ? forms.one : forms.other, { count, ...params });
}

const MAX_FRACTION_DIGITS = 3;

export function formatNumber(
  locale: Locale,
  value: number,
  maximumFractionDigits = MAX_FRACTION_DIGITS,
) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits, useGrouping: false }).format(value);
}

const DECIMAL = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/;

export function parseDecimal(text: string): number | undefined {
  const trimmed = text.trim();
  if (!DECIMAL.test(trimmed)) return undefined;
  return Number(trimmed.replace(',', '.'));
}
