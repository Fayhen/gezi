import { describe, expect, it } from 'vitest';

import { layout } from '@/core/layout';

import { contextReadings, NIHAO, nihaoSheet } from '../support/trace';

describe('scene golden of calligraphy mode', () => {
  it('"你好世界" on 拼音田字格 16 mm with 1 gray copy matches its snapshot', async () => {
    const scene = layout(nihaoSheet(), { trace: { readings: contextReadings(NIHAO) } });
    await expect(JSON.stringify(scene, null, 2)).toMatchFileSnapshot('./scene/trace-nihao.json');
  });
});
