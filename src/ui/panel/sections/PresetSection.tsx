import { encodeConfig } from '../../../core/config/url';
import { layout } from '../../../core/layout';
import { PRESETS, resolvePreset } from '../../../core/presets';
import { useEditor, useI18n } from '../../context';
import { SheetPreview } from '../../preview/SheetPreview';

const THUMBNAILS = PRESETS.map((preset) => {
  const config = resolvePreset(preset.id);
  return {
    id: preset.id,
    config,
    page: layout(config).pages[0],
    pristineQuery: encodeConfig(config, preset.id),
  };
});

export function PresetSection() {
  const { m, t, num } = useI18n();
  const { state } = useEditor();
  const names = m.presets.names as Record<string, string>;
  return (
    <ul class="gz-presets" aria-label={m.presets.label}>
      {THUMBNAILS.map(({ id, config, page, pristineQuery }) => {
        const name = names[id] ?? id;
        const selected = state.query.value === pristineQuery;
        const label = t(m.presets.item, { name, cell: num(config.grid.cell) });
        return (
          <li key={id}>
            <button
              type="button"
              class="gz-preset"
              aria-pressed={selected ? 'true' : 'false'}
              aria-label={selected ? t(m.presets.selected, { label }) : label}
              onClick={() => state.loadPreset(id)}
            >
              {page && <SheetPreview page={page} styles={config.style} class="gz-preset-sheet" />}
              <span class="gz-preset-name" aria-hidden="true">
                {name}
              </span>
              <span class="gz-preset-size" aria-hidden="true">
                {t(m.grid.quickSize, { size: num(config.grid.cell) })}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
