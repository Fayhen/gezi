import { encodeConfig } from '../core/config/url';
import { resolvePreset } from '../core/presets';
import type { Locale } from './locales';
import { localePath } from './routes';

export function editorHrefFor(locale: Locale, presetId: string): string {
  return `${localePath(locale)}?${encodeConfig(resolvePreset(presetId), presetId)}`;
}
