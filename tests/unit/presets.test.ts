import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config/defaults';
import { validateConfig } from '../../src/core/config/validate';
import { layout } from '../../src/core/layout';
import {
  applyOverrides,
  DEFAULT_PRESET_ID,
  findPresetBySlug,
  PRESETS,
  resolvePreset,
} from '../../src/core/presets';
import { LOCALES, messagesFor } from '../../src/i18n';
import { KAI_TEXT } from '../../src/i18n/kai-text';
import { nameWords, presetDisplayName } from '../../src/i18n/preset-names';

const ROOT = join(import.meta.dirname, '..', '..');
const PRESETS_DIR = join(ROOT, 'src', 'core', 'presets');
const NOT_PRESET_FILES = new Set(['index.ts', 'types.ts']);
const PAPERS = ['A4', 'Letter'] as const;

// O SPEC-06 fixa 20 linhas no 作文纸 400; no Letter só cabem 19 e o motor reduz.
const EXPECTED_WARNINGS: Record<string, string[]> = {
  'composition-400/Letter': ['rows-reduced'],
};

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

describe('presets', () => {
  const cases = PRESETS.flatMap((preset) => PAPERS.map((size) => [preset.id, size] as const));

  it.each(cases)('%s on %s passes the schema and lays out cells', (id, size) => {
    const config = applyOverrides(resolvePreset(id), { page: { size } });
    expect(validateConfig(config).ok).toBe(true);
    const scene = layout(config);
    expect(scene.summary.rows).toBeGreaterThan(0);
    expect(scene.warnings.map((warning) => warning.code)).toEqual(
      EXPECTED_WARNINGS[`${id}/${size}`] ?? [],
    );
  });

  it('ships the 15 presets of SPEC-06, in its order', () => {
    expect(PRESETS.map((preset) => preset.id)).toEqual([
      'tian-20',
      'tian-16',
      'tian-12',
      'mi-20',
      'mi-16',
      'fang-16',
      'fang-12',
      'jing-16',
      'huigong-16',
      'mihuigong-20',
      'pinyin-tian-20',
      'pinyin-tian-16',
      'pinyin-lines',
      'composition-400',
      'composition-420-tian',
    ]);
  });

  it('registers every preset file in the folder', () => {
    const files = readdirSync(PRESETS_DIR).filter((file) => !NOT_PRESET_FILES.has(file));
    expect(files.map((file) => file.replace(/\.ts$/, '')).sort()).toEqual(
      PRESETS.map((preset) => preset.id).sort(),
    );
  });

  it('gives every preset a unique, URL-safe slug', () => {
    const slugs = PRESETS.map((preset) => preset.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(findPresetBySlug(slug)?.slug).toBe(slug);
    }
  });

  it.each(LOCALES)('names every preset in %s', (locale) => {
    const names = messagesFor(locale).presets.names as Record<string, string>;
    for (const preset of PRESETS) {
      expect(names[preset.id], preset.id).toBeTruthy();
    }
  });

  it('has every Hanzi of the preset titles in the kai cut', () => {
    for (const preset of PRESETS) {
      const { hanzi, compact } = presetDisplayName(preset, resolvePreset(preset.id));
      for (const char of hanzi + compact) {
        expect(KAI_TEXT, `${preset.id}: ${char}`).toContain(char);
      }
    }
  });

  it('keeps preset ids out of the rest of the code, which reads PRESETS', () => {
    const ids = PRESETS.map((preset) => preset.id).filter((id) => id !== DEFAULT_PRESET_ID);
    const sources = filesUnder(join(ROOT, 'src')).filter(
      (file) =>
        /\.(ts|tsx|astro)$/.test(file) &&
        !file.startsWith(PRESETS_DIR) &&
        !file.includes(join('src', 'i18n', 'messages')),
    );
    for (const file of sources) {
      const text = readFileSync(file, 'utf8');
      for (const id of ids) {
        const selectsPreset = new RegExp(`(Preset\\(|m=|presetId: )'?${id}\\b`);
        expect(selectsPreset.test(text), `${relative(ROOT, file)} names ${id}`).toBe(false);
      }
    }
  });

  it('starts the editor on the reference composition sheet', () => {
    expect(DEFAULT_PRESET_ID).toBe('composition-420-tian');
  });

  it('keeps defaults for fields a preset does not set', () => {
    const config = resolvePreset('tian-16');
    expect(config.grid).toMatchObject({ cell: 16, rows: 15, vAlign: 'center', cols: 'auto' });
    expect(config.style).toEqual(DEFAULT_CONFIG.style);
  });

  it('never mutates the defaults', () => {
    const before = structuredClone(DEFAULT_CONFIG);
    resolvePreset('composition-420-tian').grid.cell = 30;
    expect(DEFAULT_CONFIG).toEqual(before);
  });

  it('rejects an unknown id', () => {
    expect(() => resolvePreset('nope')).toThrow('Unknown preset: nope');
  });
});

describe('nameWords', () => {
  it('splits a qualifier from the grid name it ends with', () => {
    expect(nameWords('拼音田字格')).toEqual(['拼音', '田字格']);
  });

  it.each(['田字格', '作文纸', '四线三格', '米回格'])('keeps %s whole', (name) => {
    expect(nameWords(name)).toEqual([name]);
  });
});
