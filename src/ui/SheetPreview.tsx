import { layout } from '../core/layout';
import { resolvePreset } from '../core/presets';
import { renderSvg } from '../render/svg';

type Props = { presetId: string; label: string };

export default function SheetPreview({ presetId, label }: Props) {
  const config = resolvePreset(presetId);
  const [page] = layout(config).pages;
  if (!page) return null;
  const svg = renderSvg(page, config.style, { label });
  return (
    <div
      class="sheet-preview"
      style={{ width: `min(100%, ${page.width}mm)`, aspectRatio: `${page.width} / ${page.height}` }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
