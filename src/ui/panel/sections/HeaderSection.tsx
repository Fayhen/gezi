import { HEADER_FIELDS, type HeaderField, type SheetConfig } from '../../../core/config/schema';
import { CHINESE_HEADER_LABELS } from '../../../core/layout/header';
import type { PresetOverrides } from '../../../core/presets';
import { useEditor, useI18n } from '../../context';
import { CheckboxList } from '../../controls/ChoiceList';
import { Segmented } from '../../controls/Segmented';

function headerEdit(
  header: SheetConfig['header'],
  change: Partial<SheetConfig['header']>,
): PresetOverrides {
  const next = { ...header, ...change };
  return { header: { ...change, enabled: next.fields.length > 0 || next.title.trim() !== '' } };
}

export function HeaderSection() {
  const { m, locale } = useI18n();
  const uiLabelsAreChinese = locale === 'zh-Hans';
  const { state } = useEditor();
  const { header } = state.draft.value;
  return (
    <>
      <CheckboxList<HeaderField>
        name="gz-header-fields"
        legend={m.header.fields}
        values={header.enabled ? header.fields : []}
        onChange={(fields) => state.edit(headerEdit(header, { fields }))}
        options={HEADER_FIELDS.map((field) => ({
          value: field,
          label: (
            <>
              <span class="gz-kai">{CHINESE_HEADER_LABELS[field]}</span>{' '}
              {m.header.fieldNames[field]}
            </>
          ),
        }))}
      />
      <div class="gz-field">
        <label class="gz-label" for="gz-header-title">
          {m.header.title}
        </label>
        <div class="gz-input">
          <input
            id="gz-header-title"
            type="text"
            class="gz-text-input"
            value={header.title}
            placeholder={m.header.titlePlaceholder}
            onInput={(event) =>
              state.edit(headerEdit(header, { title: event.currentTarget.value }))
            }
          />
        </div>
      </div>
      {!uiLabelsAreChinese && (
        <Segmented
          name="gz-header-labels"
          legend={m.header.labels}
          value={header.labels}
          onChange={(labels) => state.edit({ header: { labels } })}
          options={(['zh', 'ui', 'both'] as const).map((labels) => ({
            value: labels,
            label: m.header.labelOptions[labels],
          }))}
        />
      )}
    </>
  );
}
