import { layoutTianCellPage } from '../core/layout/tian-cell';
import { renderSvg, type SvgStyles } from '../render/svg';

const RED_STYLE: SvgStyles = {
  outline: { color: '#D23F31', width: 0.45 },
  guide: { color: '#E89A92', width: 0.2 },
};

const PAGE_MARGIN = 2;

type Props = { cell: number; label: string };

export default function TianCellPreview({ cell, label }: Props) {
  const page = layoutTianCellPage({ cell, margin: PAGE_MARGIN });
  const svg = renderSvg(page, RED_STYLE, { label });
  return (
    <div
      class="tian-cell-preview"
      style={{ width: `${page.width}mm`, height: `${page.height}mm` }}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: markup comes from our own renderer, never from user input
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
