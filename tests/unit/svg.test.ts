import { describe, expect, it } from 'vitest';
import { layoutTianCellPage } from '../../src/core/layout/tian-cell';
import { renderSvg } from '../../src/render/svg';

const styles = {
  outline: { color: '#D23F31', width: 0.45 },
  guide: { color: '#E89A92', width: 0.2 },
} as const;

describe('renderSvg', () => {
  const svg = renderSvg(layoutTianCellPage({ cell: 16, margin: 2 }), styles, {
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

  it('leaves text items to a later renderer', () => {
    const page = {
      width: 10,
      height: 10,
      items: [
        {
          t: 'text' as const,
          x: 5,
          y: 5,
          text: '100',
          size: 1.9,
          color: '#6B6B6B',
          anchor: 'end' as const,
          font: 'ui' as const,
        },
      ],
    };
    expect(renderSvg(page, styles, { label: 'empty' })).not.toContain('<path');
  });
});
