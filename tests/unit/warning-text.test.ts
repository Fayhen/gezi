import { describe, expect, it } from 'vitest';

import { resolvePreset } from '@/core/presets';
import { messagesFor } from '@/i18n';
import { createI18n } from '@/ui/context';
import { warningText } from '@/ui/warning-text';

const config = resolvePreset('tian-16');
const pt = createI18n('pt-BR', messagesFor('pt-BR'));
const zh = createI18n('zh-Hans', messagesFor('zh-Hans'));

describe('calligraphy warning text', () => {
  it('counts the ignored characters and lists them with the locale separator', () => {
    const warning = {
      code: 'trace-ignored-chars',
      path: 'trace.text',
      params: { chars: 'A1?', count: 3 },
    } as const;
    expect(warningText(pt, warning, config)).toBe('3 caracteres ignorados: A, 1, ?');
    expect(warningText(zh, warning, config)).toBe('已忽略 3 个字符：A、1、?');
  });

  it('uses the singular for one ignored character', () => {
    const warning = {
      code: 'trace-ignored-chars',
      path: 'trace.text',
      params: { chars: 'A', count: 1 },
    } as const;
    expect(warningText(pt, warning, config)).toBe('1 caractere ignorado: A');
  });

  it('says how many characters fit within 50 pages and how many were left out', () => {
    const warning = {
      code: 'trace-text-truncated',
      path: 'trace.text',
      params: { kept: 90, total: 100, omitted: 10, rowsPerChar: 5 },
    } as const;
    expect(warningText(pt, warning, config)).toBe(
      'A folha tem no máximo 50 páginas. Com 5 linhas por caractere, cabem 90 dos 100 caracteres; os 10 últimos ficaram de fora.',
    );
  });

  it('gives the model size for a small cell with a decimal comma', () => {
    const warning = {
      code: 'trace-small-cell',
      path: 'grid.cell',
      params: { min: 10, cell: 9, model: 7.7 },
    } as const;
    expect(warningText(pt, warning, config)).toBe(
      'Com 9 mm, o modelo fica com 7,7 mm. Para traçar com conforto, use 10 mm ou mais.',
    );
  });
});
