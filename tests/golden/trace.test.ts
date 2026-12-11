import { describe, expect, it } from 'vitest';

import { layout } from '@/core/layout';

import { strokeData, strokeIndex } from '../support/strokes';
import { contextReadings, NIHAO, nihaoSheet, withTrace } from '../support/trace';

describe('scene golden of calligraphy mode', () => {
  it('"你好世界" on 拼音田字格 16 mm with 1 gray copy matches its snapshot', async () => {
    const scene = layout(nihaoSheet(), { trace: { readings: contextReadings(NIHAO) } });
    await expect(JSON.stringify(scene, null, 2)).toMatchFileSnapshot('./scene/trace-nihao.json');
  });

  it('"你好" with stroke order on 拼音田字格 16 mm matches its snapshot (M6)', async () => {
    const config = withTrace(nihaoSheet(), { text: '你好', traceCopies: 1, strokeOrder: true });
    const scene = layout(config, {
      trace: {
        readings: contextReadings('你好'),
        strokes: strokeData('你好'),
        strokeIndex: strokeIndex(),
      },
    });
    await expect(JSON.stringify(scene, null, 2)).toMatchFileSnapshot(
      './scene/trace-stroke-order.json',
    );
  });
});
