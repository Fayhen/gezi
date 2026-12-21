import { type Signal, signal } from '@preact/signals';
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';

import {
  format,
  formatNumber,
  type Locale,
  type Messages,
  type Params,
  type Plural,
  plural,
} from '@/i18n';

import type { EditorState } from './state/editor-state';
import type { EditorStorage, PreviewPrefs } from './state/storage';

export type I18n = {
  locale: Locale;
  m: Messages;
  t: (template: string, params?: Params) => string;
  plural: (forms: Plural, count: number, params?: Params) => string;
  num: (value: number, maximumFractionDigits?: number) => string;
};

export function createI18n(locale: Locale, messages: Messages): I18n {
  return {
    locale,
    m: messages,
    t: format,
    plural: (forms, count, params) => plural(locale, forms, count, params),
    num: (value, digits) => formatNumber(locale, value, digits),
  };
}

export type Editor = {
  state: EditorState;
  storage: EditorStorage;
  preview: Signal<PreviewPrefs>;
  selectedPage: Signal<number>;
};

export function createPreviewPrefs(prefs: PreviewPrefs): Signal<PreviewPrefs> {
  return signal(prefs);
}

export const I18nContext = createContext<I18n | undefined>(undefined);
export const EditorContext = createContext<Editor | undefined>(undefined);

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n outside I18nContext');
  return value;
}

export function useEditor(): Editor {
  const value = useContext(EditorContext);
  if (!value) throw new Error('useEditor outside EditorContext');
  return value;
}
