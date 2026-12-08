import type { SheetConfig } from '@/core/config/schema';
import type { Warning } from '@/core/scene/types';
import type { Plural } from '@/i18n';

import type { I18n } from './context';

const MARGIN_SIDES = ['top', 'right', 'bottom', 'left'] as const;

export function warningText(i18n: I18n, warning: Warning, config: SheetConfig): string {
  const { m, t, plural, num } = i18n;
  const params = warning.params ?? {};
  if (warning.code === 'margin-may-clip') {
    const side = MARGIN_SIDES.find((candidate) => warning.path === `page.margins.${candidate}`);
    if (!side) return '';
    return t(m.warnings['margin-may-clip'], {
      side: m.page.marginSides[side],
      value: num(config.page.margins[side]),
      min: num(Number(params.min)),
    });
  }
  const template: string | Plural = m.warnings[warning.code];
  const formatted: Record<string, string> = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [
      key,
      typeof value === 'number' ? num(value) : value,
    ]),
  );
  if (typeof params.chars === 'string') {
    formatted.chars = [...params.chars].join(m.calligraphy.listSeparator);
  }
  if (typeof params.rowsPerChar === 'number') {
    formatted.rows = plural(m.calligraphy.rows, params.rowsPerChar);
  }
  if (typeof template === 'string') return t(template, formatted);
  return plural(template, Number(params.count ?? params.omitted ?? 0), formatted);
}

export function warningsFor(
  i18n: I18n,
  warnings: readonly Warning[],
  config: SheetConfig,
  match: (warning: Warning) => boolean,
): string | undefined {
  const texts = warnings.filter(match).map((warning) => warningText(i18n, warning, config));
  return texts.length > 0 ? texts.join(' ') : undefined;
}
