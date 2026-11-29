import { GRID_NAMES } from '../../../i18n/grid-names';
import { useEditor, useI18n } from '../../context';
import { NumberField } from '../../controls/NumberField';
import { Switch } from '../../controls/Switch';

export const PINYIN_MIN = 3;
export const PINYIN_MAX = 15;

export function PinyinSection() {
  const { m } = useI18n();
  const { state } = useEditor();
  const { pinyin, grid } = state.draft.value;
  const pinyinOnly = grid.kind === 'none';
  return (
    <>
      {!pinyinOnly && (
        <Switch
          id="gz-pinyin"
          label={m.pinyin.band}
          tag={GRID_NAMES.none.name}
          help={m.pinyin.bandHelp}
          checked={pinyin.enabled}
          onChange={(enabled) => state.edit({ pinyin: { enabled } })}
        />
      )}
      {(pinyin.enabled || pinyinOnly) && (
        <NumberField
          id="gz-pinyin-height"
          label={m.pinyin.height}
          path="pinyin.height"
          value={pinyin.height}
          onValue={(height) => state.edit({ pinyin: { height } })}
          min={PINYIN_MIN}
          max={PINYIN_MAX}
          unit="mm"
          class="gz-field-narrow"
        />
      )}
    </>
  );
}
