import { describe, expect, it } from 'vitest';

import type { Page } from '@/core/scene/types';
import { MODEL_FONT_FAMILY } from '@/render/stroke';
import { renderSvg } from '@/render/svg';

const styles = {
  outline: { color: '#D23F31', width: 0.45 },
  guide: { color: '#E89A92', width: 0.2 },
} as const;

describe('renderSvg', () => {
  const tianCell: Page = {
    width: 20,
    height: 20,
    items: [
      { t: 'line', x1: 2, y1: 10, x2: 18, y2: 10, style: 'guide', dash: [1.067, 1.067] },
      { t: 'line', x1: 10, y1: 2, x2: 10, y2: 18, style: 'guide', dash: [1.067, 1.067] },
      { t: 'rect', x: 2, y: 2, w: 16, h: 16, style: 'outline' },
    ],
  };
  const svg = renderSvg(tianCell, styles, {
    label: '16 mm 田字格 cell',
  });

  it('uses a viewBox in millimetres', () => {
    expect(svg).toContain('viewBox="0 0 20 20"');
  });

  it('merges items of the same stroke into one path, guides first', () => {
    const paths = svg.match(/<path [^>]*\/>/g) ?? [];
    expect(paths).toHaveLength(2);
    expect(paths[0]).toContain('stroke="#E89A92"');
    expect(paths[0]).toContain('stroke-dasharray="1.067 1.067"');
    expect(paths[0]).toContain('d="M2 10L18 10M10 2L10 18"');
    expect(paths[1]).toContain('stroke="#D23F31"');
    expect(paths[1]).toContain('d="M2 2h16v16h-16Z"');
  });

  it('exposes an accessible label', () => {
    expect(svg).toContain('role="img" aria-label="16 mm 田字格 cell"');
  });

  it('rounds the caps of dotted guides only', () => {
    const dotted = { ...styles.guide, pattern: 'dotted' as const, dashTarget: 1.07 };
    const page: Page = {
      width: 20,
      height: 20,
      items: [
        { t: 'line', x1: 2, y1: 10, x2: 18, y2: 10, style: 'guide', dash: [0, 1] },
        { t: 'rect', x: 2, y: 2, w: 16, h: 16, style: 'outline' },
      ],
    };
    const paths = renderSvg(page, { ...styles, guide: dotted }, { label: 'dots' }).match(
      /<path [^>]*\/>/g,
    );
    expect(paths?.[0]).toContain('stroke-linecap="round"');
    expect(paths?.[1]).toContain('stroke-linecap="butt"');
    expect(svg).not.toContain('stroke-linecap="round"');
  });

  it('draws texts of the same look as tspans of one text element, after the paths', () => {
    const counter = (text: string, y: number) => ({
      t: 'text' as const,
      x: 18,
      y,
      text,
      size: 1.9,
      color: '#6B6B6B',
      anchor: 'end' as const,
      font: 'ui' as const,
    });
    const page: Page = {
      width: 20,
      height: 20,
      items: [
        { t: 'rect', x: 2, y: 2, w: 16, h: 16, style: 'outline' },
        counter('100', 5),
        counter('<&>', 9),
        { ...counter('姓名', 1), size: 3.5, anchor: 'start', x: 2 },
      ],
    };
    const output = renderSvg(page, styles, { label: 'texts' });
    const texts = output.match(/<text [^>]*>.*?<\/text>/g) ?? [];
    expect(texts).toHaveLength(2);
    expect(texts[0]).toContain('font-size="1.9" fill="#6B6B6B" text-anchor="end"');
    expect(texts[0]).toContain(
      '<tspan x="18" y="5">100</tspan><tspan x="18" y="9">&lt;&amp;&gt;</tspan>',
    );
    expect(texts[1]).toContain('text-anchor="start"><tspan x="2" y="1">姓名</tspan>');
    expect(output.indexOf('<path')).toBeLessThan(output.indexOf('<text'));
  });

  it('writes calligraphy characters in the model font, after the paper', () => {
    const page: Page = {
      width: 20,
      height: 20,
      items: [{ t: 'rect', x: 2, y: 2, w: 16, h: 16, style: 'outline' }],
      overlay: [
        {
          t: 'text',
          x: 10,
          y: 15,
          text: '口',
          size: 13.6,
          color: '#000000',
          anchor: 'middle',
          font: 'model',
        },
      ],
    };
    const rendered = renderSvg(page, styles, {});
    expect(rendered).toContain(`font-family="${MODEL_FONT_FAMILY}"`);
    expect(rendered.indexOf('<path')).toBeLessThan(rendered.indexOf('口'));
  });

  it('fills overlay paths grouped by colour, one path per stroke, before the text', () => {
    const page: Page = {
      width: 20,
      height: 20,
      items: [],
      overlay: [
        {
          t: 'path',
          d: [['M', 1, 1], ['L', 2, 1], ['C', 2, 2, 1, 2, 1, 1], ['Z']],
          fill: '#BFBFBF',
        },
        { t: 'path', d: [['M', 3, 3], ['L', 4, 3], ['Z']], fill: '#D23F31' },
        { t: 'path', d: [['M', 5, 5], ['L', 6, 5], ['Z']], fill: '#BFBFBF' },
        {
          t: 'text',
          x: 10,
          y: 15,
          text: '口',
          size: 8,
          color: '#000000',
          anchor: 'middle',
          font: 'model',
        },
      ],
    };
    const rendered = renderSvg(page, styles, {});
    expect(rendered).toContain(
      '<g fill="#BFBFBF"><path d="M1 1L2 1C2 2 1 2 1 1Z"/><path d="M5 5L6 5Z"/></g>',
    );
    expect(rendered).toContain('<g fill="#D23F31"><path d="M3 3L4 3Z"/></g>');
    expect(rendered.indexOf('<g fill')).toBeLessThan(rendered.indexOf('口'));
  });
});
