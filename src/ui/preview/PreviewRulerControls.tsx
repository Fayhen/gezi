import { useEditor, useI18n } from '@/ui/context';
import { Segmented } from '@/ui/controls/Segmented';
import { Switch } from '@/ui/controls/Switch';
import type { PreviewUnit } from '@/ui/state/storage';

type PreviewRulerControlsProps = { variant: 'toolbar' | 'panel' };

export function PreviewRulerControls({ variant }: PreviewRulerControlsProps) {
  const { m } = useI18n();
  const { preview, storage } = useEditor();
  const prefs = preview.value;
  const update = (change: Partial<typeof prefs>) => {
    preview.value = { ...prefs, ...change };
    storage.savePreviewPrefs(preview.value);
  };
  const unitOptions = (['mm', 'in'] as const).map((unit) => ({
    value: unit,
    label: unit === 'mm' ? m.units.mm : m.units.in,
  }));

  if (variant === 'panel') {
    return (
      <div class="gz-control">
        <Switch
          id="gz-preview-rulers-panel"
          label={m.page.previewRulers}
          help={m.page.previewRulersHelp}
          checked={prefs.rulers}
          onChange={(rulers) => update({ rulers })}
        />
        <Segmented<PreviewUnit>
          name="gz-preview-unit-panel"
          legend={m.preview.unit}
          value={prefs.unit}
          disabled={!prefs.rulers}
          onChange={(unit) => update({ unit })}
          options={unitOptions}
        />
      </div>
    );
  }

  return (
    <fieldset class="gz-toolbar-group" aria-label={m.preview.rulersGroup}>
      <button
        type="button"
        class="gz-toolbar-toggle"
        aria-pressed={prefs.rulers ? 'true' : 'false'}
        onClick={() => update({ rulers: !prefs.rulers })}
      >
        {m.preview.rulers}
      </button>
      <Segmented<PreviewUnit>
        name="gz-preview-unit"
        legend={m.preview.unit}
        legendHidden
        compact
        value={prefs.unit}
        disabled={!prefs.rulers}
        onChange={(unit) => update({ unit })}
        options={unitOptions}
      />
    </fieldset>
  );
}
