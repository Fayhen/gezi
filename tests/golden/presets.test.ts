import { describe, expect, it } from 'vitest';
import { layout } from '../../src/core/layout';
import { PRESETS, resolvePreset } from '../../src/core/presets';

// Os goldens nº 1 e nº 2 têm testes próprios, com as medidas do SPEC-08.
const WITH_OWN_GOLDEN = new Set(['composition-420-tian', 'tian-16']);

describe('scene goldens of the catalogue (A4)', () => {
  const ids = PRESETS.map((preset) => preset.id).filter((id) => !WITH_OWN_GOLDEN.has(id));

  it.each(ids)('%s matches its scene snapshot', async (id) => {
    const scene = layout(resolvePreset(id));
    await expect(JSON.stringify(scene, null, 2)).toMatchFileSnapshot(`./scene/${id}.json`);
  });
});
