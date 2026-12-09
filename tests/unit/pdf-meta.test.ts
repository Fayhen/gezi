import { PDFDocument } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';

import { DEFAULT_CONFIG } from '@/core/config/defaults';
import { layout } from '@/core/layout';
import { applyOverrides, resolvePreset } from '@/core/presets';
import { pdfFileName, pdfTitle } from '@/render/pdf-meta';

import { renderConfig } from '../support/render';
import { withTrace } from '../support/trace';

describe('PDF metadata', () => {
  const golden = resolvePreset('composition-420-tian');
  const { summary } = layout(golden);

  it('names the file after the grid, cell, paper and rows × columns', () => {
    expect(pdfFileName(golden, summary)).toBe('gezi-tian-9mm-a4-21x20.pdf');
    const tian16 = resolvePreset('tian-16');
    expect(pdfFileName(tian16, layout(tian16).summary)).toBe('gezi-tian-16mm-a4-15x11.pdf');
  });

  it('names a calligraphy sheet after its characters', () => {
    const config = withTrace(resolvePreset('tian-16'), { text: '你好世界' });
    const { summary: traced } = layout(config);
    expect(pdfFileName(config, traced)).toBe('gezi-practice-tian-16mm-a4-4chars.pdf');
    expect(pdfTitle(config, traced)).toBe('田字格 16 mm · 你好世界 · A4');
  });

  it('names a calligraphy sheet without characters like its paper', () => {
    const config = withTrace(resolvePreset('tian-16'), { text: '' });
    expect(pdfFileName(config, layout(config).summary)).toBe('gezi-tian-16mm-a4-15x11.pdf');
  });

  it('shortens a long calligraphy text in the title', () => {
    const config = withTrace(resolvePreset('tian-16'), { text: '一二三四五六七八九十百千' });
    expect(pdfTitle(config, layout(config).summary)).toBe(
      '田字格 16 mm · 一二三四五六七八九十… · A4',
    );
  });

  it('names a pinyin-only sheet by its rows', () => {
    const config = applyOverrides(DEFAULT_CONFIG, {
      grid: { kind: 'none' },
      page: { size: 'Letter' },
    });
    const { rows } = layout(config).summary;
    expect(pdfFileName(config, layout(config).summary)).toBe(
      `gezi-pinyin-lines-letter-${rows}lines.pdf`,
    );
    expect(pdfTitle(config, layout(config).summary)).toBe('四线三格 · Letter');
  });

  it('adds the orientation only for landscape', () => {
    const landscape = applyOverrides(golden, {
      page: { orientation: 'landscape' },
      grid: { rows: 'auto', cols: 'auto' },
    });
    const { rows, cols } = layout(landscape).summary;
    expect(pdfFileName(landscape, layout(landscape).summary)).toBe(
      `gezi-tian-9mm-a4-landscape-${rows}x${cols}.pdf`,
    );
    const pinyin = applyOverrides(landscape, { grid: { kind: 'none' } });
    expect(pdfFileName(pinyin, layout(pinyin).summary)).toMatch(
      /^gezi-pinyin-lines-a4-landscape-\d+lines\.pdf$/,
    );
  });

  it('titles the document descriptively', () => {
    expect(pdfTitle(golden, summary)).toBe('田字格 9 mm · A4');
  });

  it('carries the title and Gézi as creator and producer, nothing else', async () => {
    const { bytes } = await renderConfig(golden);
    const document = await PDFDocument.load(bytes, { updateMetadata: false });
    expect(document.getTitle()).toBe('田字格 9 mm · A4');
    expect(document.getCreator()).toBe('Gézi');
    expect(document.getProducer()).toBe('Gézi');
    expect(document.getAuthor()).toBeUndefined();
    expect(document.getKeywords()).toBeUndefined();
    expect(document.getCreationDate()).toBeUndefined();
  });

  it('is byte-for-byte deterministic', async () => {
    const [first, second] = await Promise.all([renderConfig(golden), renderConfig(golden)]);
    expect(Buffer.from(first.bytes).equals(Buffer.from(second.bytes))).toBe(true);
  });
});
