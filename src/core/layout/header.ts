import type { HeaderField, SheetConfig } from '@/core/config/schema';
import type { LineItem, Mm, TextItem } from '@/core/scene/types';

import type { Box } from './grid';
import { line } from './line';
import { estimateTextWidth, uiText } from './text';

export type HeaderLabels = Record<HeaderField, string>;

export const CHINESE_HEADER_LABELS: HeaderLabels = { name: '姓名', date: '日期', class: '班级' };
export const FALLBACK_UI_HEADER_LABELS: HeaderLabels = {
  name: 'Name',
  date: 'Date',
  class: 'Class',
};

const BASELINE_FROM_TOP: Mm = 8;
const TITLE_SIZE: Mm = 5;
const TITLE_SHARE = 1 / 3;
const LABEL_SIZE: Mm = 3.5;
const LABEL_TO_UNDERLINE: Mm = 1;
const FIELD_GAP: Mm = 3;

export type Header = { texts: TextItem[]; lines: LineItem[] };

function fieldLabel(
  field: HeaderField,
  mode: SheetConfig['header']['labels'],
  uiLabels: HeaderLabels,
): string {
  const chinese = CHINESE_HEADER_LABELS[field];
  if (mode === 'zh') return chinese;
  if (mode === 'ui') return uiLabels[field];
  const ui = uiLabels[field];
  return ui === chinese ? chinese : `${chinese} ${ui}`;
}

export function headerItems(
  config: SheetConfig,
  band: Box | undefined,
  uiLabels: HeaderLabels,
): Header {
  const header: Header = { texts: [], lines: [] };
  if (!band) return header;
  const { title, fields, labels } = config.header;
  const baseline = band.y + BASELINE_FROM_TOP;
  const right = band.x + band.w;
  let fieldsLeft = band.x;

  if (title !== '') {
    header.texts.push(uiText(band.x, baseline, title, TITLE_SIZE, 'start'));
    fieldsLeft += band.w * TITLE_SHARE;
  }
  if (fields.length === 0) return header;

  const slot = (right - fieldsLeft - FIELD_GAP * (fields.length - 1)) / fields.length;
  fields.forEach((field, index) => {
    const left = fieldsLeft + index * (slot + FIELD_GAP);
    const text = fieldLabel(field, labels, uiLabels);
    header.texts.push(uiText(left, baseline, text, LABEL_SIZE, 'start'));
    const underlineStart = left + estimateTextWidth(text, LABEL_SIZE) + LABEL_TO_UNDERLINE;
    const underlineEnd = left + slot;
    if (underlineEnd > underlineStart) {
      header.lines.push(line(underlineStart, baseline, underlineEnd, baseline, 'divider'));
    }
  });
  return header;
}
