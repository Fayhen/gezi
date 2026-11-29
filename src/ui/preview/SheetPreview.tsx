import type { Page } from '../../core/scene/types';
import { renderSvg, type SvgStyles } from '../../render/svg';

type SheetPreviewProps = {
  page: Page;
  styles: SvgStyles;
  label?: string | undefined;
  class?: string;
};

export function SheetPreview({ page, styles, label, class: className }: SheetPreviewProps) {
  return (
    <div
      class={`gz-sheet ${className ?? ''}`}
      style={{ aspectRatio: `${page.width} / ${page.height}` }}
      dangerouslySetInnerHTML={{ __html: renderSvg(page, styles, { label }) }}
    />
  );
}
