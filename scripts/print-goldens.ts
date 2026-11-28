import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { resolvePreset } from '../src/core/presets';
import { fileFontSource } from '../src/render/fonts-node';
import { generatePdf } from '../src/render/generate';

const root = join(import.meta.dirname, '..');
const outDir = join(root, 'out', 'print');
const fonts = fileFontSource(join(root, 'public', 'fonts'));

const GOLDENS = [
  { file: 'golden-1-composition-420-tian-a4.pdf', presetId: 'composition-420-tian' },
  { file: 'golden-2-tian-16-a4.pdf', presetId: 'tian-16' },
];

await mkdir(outDir, { recursive: true });
for (const { file, presetId } of GOLDENS) {
  const config = { ...resolvePreset(presetId), ruler: true };
  const { bytes, warnings } = await generatePdf(config, fonts);
  if (warnings.length > 0) throw new Error(`${presetId}: ${JSON.stringify(warnings)}`);
  await writeFile(join(outDir, file), bytes);
  console.log(`${join('out', 'print', file)} (${bytes.length} bytes)`);
}
