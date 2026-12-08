import type { ComponentType } from 'preact';
import { useState } from 'preact/hooks';

import { PAGE_SIZES } from '@/core/config/schema';
import { isPinyinOnly } from '@/core/layout/grid';
import { pageSize } from '@/core/layout/page-size';
import { useEditor, useI18n } from '@/ui/context';
import { RadioList } from '@/ui/controls/ChoiceList';
import { FieldMessage } from '@/ui/controls/FieldMessage';
import { NumberField } from '@/ui/controls/NumberField';
import { Segmented } from '@/ui/controls/Segmented';
import { Stepper } from '@/ui/controls/Stepper';
import { Switch } from '@/ui/controls/Switch';
import { Icon } from '@/ui/icons/Icon';
import { PreviewRulerControls } from '@/ui/preview/PreviewRulerControls';
import { EVERY_100 } from '@/ui/state/editor-state';
import { warningsFor } from '@/ui/warning-text';

export const MARGIN_MAX = 50;
export const PAGES_MAX = 50;
const MARGIN_SIDES = ['top', 'bottom', 'left', 'right'] as const;
const COUNTER_CODES = new Set([
  'counter-needs-row-gap',
  'counter-every-not-multiple-of-cols',
  'counter-outside-page',
  'counter-overlaps-ruler',
]);

function MarginsControl() {
  const i18n = useI18n();
  const { m } = i18n;
  const { state } = useEditor();
  const [equal, setEqual] = useState(false);
  const { margins } = state.draft.value.page;
  const messageId = 'gz-margins-message';
  const marginWarning = warningsFor(i18n, state.warnings.value, state.config.value, (warning) =>
    Boolean(warning.path?.startsWith('page.margins.') && warning.code === 'margin-may-clip'),
  );
  const warnedSides = new Set(
    state.warnings.value
      .filter((warning) => warning.code === 'margin-may-clip')
      .map((warning) => warning.path?.split('.').at(-1)),
  );
  return (
    <fieldset class="gz-fieldset">
      <legend class="gz-label gz-legend-split">
        <span>{m.page.margins}</span>
        <button
          type="button"
          class="gz-chip gz-chip-small"
          aria-pressed={equal ? 'true' : 'false'}
          aria-describedby="gz-margins-equal-help"
          onClick={() => setEqual(!equal)}
        >
          {m.page.equalize}
        </button>
      </legend>
      <span id="gz-margins-equal-help" class="gz-visually-hidden">
        {m.page.equalizeHelp}
      </span>
      <div class="gz-field-row gz-field-row-2">
        {MARGIN_SIDES.map((side) => (
          <NumberField
            key={side}
            id={`gz-margin-${side}`}
            label={m.page.marginSides[side]}
            path={`page.margins.${side}`}
            value={margins[side]}
            onValue={(value) =>
              state.edit({
                page: {
                  margins: equal
                    ? { top: value, right: value, bottom: value, left: value }
                    : { [side]: value },
                },
              })
            }
            min={0}
            max={MARGIN_MAX}
            unit="mm"
            externalWarningId={warnedSides.has(side) ? messageId : undefined}
            class="gz-field-sublabel"
          />
        ))}
      </div>
      {marginWarning && <FieldMessage id={messageId} tone="warn" text={marginWarning} />}
    </fieldset>
  );
}

function CounterControl() {
  const i18n = useI18n();
  const { m, t, num } = i18n;
  const { state } = useEditor();
  const { counter } = state.draft.value;
  const cols = state.scene.value.summary.cols;
  const warning = warningsFor(i18n, state.warnings.value, state.config.value, (item) =>
    COUNTER_CODES.has(item.code),
  );
  return (
    <div class="gz-control">
      <Switch
        id="gz-counter"
        label={m.page.counter}
        help={m.page.counterHelp}
        checked={counter.enabled}
        warning={counter.enabled ? warning : undefined}
        onChange={(enabled) => state.edit({ counter: { enabled } })}
      />
      {counter.enabled && (
        <RadioList
          name="gz-counter-mode"
          legend={m.page.counter}
          legendHidden
          value={state.counterMode.value}
          onChange={(mode) =>
            state.edit({ counter: { every: mode === 'every-row' && cols > 0 ? cols : EVERY_100 } })
          }
          options={[
            { value: 'every-100', label: m.page.counterEvery100 },
            {
              value: 'every-row',
              label: t(m.page.counterEveryRow, {
                first: num(cols),
                second: num(cols * 2),
                third: num(cols * 3),
              }),
            },
          ]}
        />
      )}
    </div>
  );
}

type PageSectionProps = { computedPages?: ComponentType | undefined };

export function PageSection({ computedPages: ComputedPages }: PageSectionProps) {
  const i18n = useI18n();
  const { m, t, num } = i18n;
  const { state } = useEditor();
  const { page, pages, ruler, trace } = state.draft.value;
  const computed = trace !== undefined && !isPinyinOnly(state.draft.value) && ComputedPages;
  const rulerWarning = warningsFor(
    i18n,
    state.warnings.value,
    state.config.value,
    (item) => item.code === 'ruler-margin-too-small',
  );
  return (
    <>
      <Segmented
        name="gz-paper"
        legend={m.page.paper}
        value={page.size}
        columns={2}
        onChange={(size) => state.edit({ page: { size } })}
        options={PAGE_SIZES.map((size) => {
          const { width, height } = pageSize({
            size,
            orientation: 'portrait',
            margins: page.margins,
          });
          return {
            value: size,
            label: t(m.page.paperOption, { size, width: num(width, 0), height: num(height, 0) }),
          };
        })}
      />
      <Segmented
        name="gz-orientation"
        legend={m.page.orientation}
        value={page.orientation}
        onChange={(orientation) => state.edit({ page: { orientation } })}
        options={(['portrait', 'landscape'] as const).map((orientation) => ({
          value: orientation,
          label: (
            <span class="gz-segment-icon">
              <Icon name={orientation} size={18} />
              {m.page[orientation]}
            </span>
          ),
        }))}
      />
      <MarginsControl />
      {computed ? (
        <ComputedPages />
      ) : (
        <Stepper
          id="gz-pages"
          label={m.page.pages}
          fieldLabel={m.page.pagesField}
          decreaseLabel={m.page.fewerPages}
          increaseLabel={m.page.morePages}
          path="pages"
          value={pages}
          min={1}
          max={PAGES_MAX}
          onValue={(value) => state.edit({ pages: value })}
        />
      )}
      <CounterControl />
      <Switch
        id="gz-ruler"
        label={m.page.ruler}
        help={m.page.rulerHelp}
        checked={ruler}
        warning={ruler ? rulerWarning : undefined}
        onChange={(checked) => state.edit({ ruler: checked })}
      />
      <div class="gz-mobile-only">
        <PreviewRulerControls variant="panel" />
      </div>
    </>
  );
}
