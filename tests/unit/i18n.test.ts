import { describe, expect, it } from 'vitest';

import {
  format,
  formatNumber,
  LOCALES,
  matchLocale,
  messagesFor,
  parseDecimal,
  plural,
} from '@/i18n';
import { siteMessagesFor } from '@/i18n/site';

type Tree = { [key: string]: string | Tree };

function leafEntries(tree: Tree, prefix: string): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]): [string, string][] => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string' ? [[path, value]] : leafEntries(value, path);
  });
}

function leaves(tree: Tree): Map<string, string> {
  return new Map(leafEntries(tree, ''));
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe.each([
  ['editor messages', messagesFor],
  ['site messages', siteMessagesFor],
] as const)('%s', (_, messagesOf) => {
  const english = leaves(messagesOf('en') as unknown as Tree);

  it.each(LOCALES)('%s has every key of English, with the same placeholders', (locale) => {
    const translated = leaves(messagesOf(locale) as unknown as Tree);
    expect([...translated.keys()].sort()).toEqual([...english.keys()].sort());
    for (const [key, text] of english) {
      expect(placeholders(translated.get(key) ?? ''), key).toEqual(placeholders(text));
    }
  });

  it.each(LOCALES)('%s leaves no message empty', (locale) => {
    for (const [key, text] of leaves(messagesOf(locale) as unknown as Tree)) {
      expect(text.trim(), key).not.toBe('');
    }
  });
});

describe('formatting', () => {
  it('fills placeholders and keeps unknown ones', () => {
    expect(format('{a} × {b} = {c}', { a: 20, b: 21 })).toBe('20 × 21 = {c}');
  });

  it('picks the plural form by locale', () => {
    const forms = { one: '1 page', other: '{count} pages' };
    expect(plural('en', forms, 1)).toBe('1 page');
    expect(plural('en', forms, 3)).toBe('3 pages');
    expect(plural('zh-Hans', { one: '1 页', other: '{count} 页' }, 1)).toBe('1 页');
  });

  it('writes decimals the local way and reads both separators', () => {
    expect(formatNumber('pt-BR', 3.684)).toBe('3,684');
    expect(formatNumber('en', 14.2666)).toBe('14.267');
    expect(parseDecimal('3,7')).toBe(3.7);
    expect(parseDecimal(' 9 ')).toBe(9);
    expect(parseDecimal('.5')).toBe(0.5);
    expect(parseDecimal('9mm')).toBeUndefined();
    expect(parseDecimal('')).toBeUndefined();
  });
});

describe('language detection', () => {
  it('maps browser languages to the site locales', () => {
    expect(matchLocale(['pt-PT', 'en'])).toBe('pt-BR');
    expect(matchLocale(['zh-TW'])).toBe('zh-Hans');
    expect(matchLocale(['de-DE', 'zh-CN'])).toBe('zh-Hans');
    expect(matchLocale(['de-DE'])).toBe('en');
    expect(matchLocale([])).toBe('en');
    expect(matchLocale(['ptx'])).toBe('en');
  });
});
