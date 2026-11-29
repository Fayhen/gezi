// PDFs prontos, imagens Open Graph e ícones do PWA (SPEC-09). Roda antes do `astro build`
// e escreve em public/, que o Astro copia para dist/.
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import sharp from 'sharp';
import { layout } from '../src/core/layout';
import { PRESETS } from '../src/core/presets';
import { fileFontSource } from '../src/render/fonts-node';
import { generatePdf } from '../src/render/generate';
import { allReadyPdfs, ogImagePath, readyConfig } from '../src/render/ready-pdfs';
import { renderSvg } from '../src/render/svg';
import { THEME_COLORS } from '../src/styles/theme-colors';

const root = join(import.meta.dirname, '..');
const publicDir = join(root, 'public');
const outputs = ['pdf', 'og', 'icons'].map((dir) => join(publicDir, dir));
const stampFile = join(root, 'node_modules', '.cache', 'gezi-build-pdfs.hash');
const INPUTS = [
  'src/core',
  'src/render',
  'src/styles/theme-colors.ts',
  'public/fonts/base.json',
  'public/favicon.svg',
  'scripts/build-pdfs.ts',
];

const OG = { width: 1200, height: 630, sheetHeight: 560, background: '#EFE9DF', paper: '#FFFFFF' };
const ICON_SIZES = [192, 512];

async function filesUnder(path: string): Promise<string[]> {
  const entries = await readdir(path, { withFileTypes: true }).catch(() => null);
  if (!entries) return [path];
  const nested = await Promise.all(entries.map((entry) => filesUnder(join(path, entry.name))));
  return nested.flat();
}

async function inputsHash(): Promise<string> {
  const hash = createHash('sha256');
  const files = (await Promise.all(INPUTS.map((input) => filesUnder(join(root, input))))).flat();
  for (const file of files.sort()) {
    hash.update(relative(root, file));
    hash.update(await readFile(file));
  }
  return hash.digest('hex');
}

async function upToDate(hash: string): Promise<boolean> {
  const stamp = await readFile(stampFile, 'utf8').catch(() => '');
  const outputsExist = await Promise.all(
    outputs.map((dir) =>
      readdir(dir)
        .then((entries) => entries.length > 0)
        .catch(() => false),
    ),
  );
  return stamp === hash && outputsExist.every(Boolean);
}

async function write(path: string, bytes: Uint8Array | Buffer): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes);
}

async function buildPdfs(): Promise<number> {
  const fonts = fileFontSource(join(publicDir, 'fonts'));
  const pdfs = allReadyPdfs();
  for (const pdf of pdfs) {
    const { bytes, warnings } = await generatePdf(pdf.config, fonts);
    if (warnings.length > 0) throw new Error(`${pdf.path}: ${JSON.stringify(warnings)}`);
    await write(join(publicDir, pdf.path), bytes);
  }
  return pdfs.length;
}

function ogSvg(sheetSvg: string, pageWidth: number, pageHeight: number): string {
  const height = OG.sheetHeight;
  const width = (height * pageWidth) / pageHeight;
  const x = (OG.width - width) / 2;
  const y = (OG.height - height) / 2;
  const sheet = sheetSvg.replace(
    '<svg ',
    `<svg x="${x}" y="${y}" width="${width}" height="${height}" `,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG.width}" height="${OG.height}"><rect width="100%" height="100%" fill="${OG.background}"/><rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${OG.paper}"/>${sheet}</svg>`;
}

async function buildOgImages(): Promise<number> {
  for (const preset of PRESETS) {
    const config = readyConfig(preset.id, 'A4', 'red');
    const page = layout(config).pages[0];
    if (!page) throw new Error(`${preset.id}: no page`);
    const svg = ogSvg(renderSvg(page, config.style, {}), page.width, page.height);
    await write(
      join(publicDir, ogImagePath(preset)),
      await sharp(Buffer.from(svg)).png().toBuffer(),
    );
  }
  return PRESETS.length;
}

async function buildIcons(): Promise<number> {
  const favicon = await readFile(join(publicDir, 'favicon.svg'));
  for (const size of ICON_SIZES) {
    const png = await sharp(favicon, { density: (72 * size) / 32 })
      .resize(size, size)
      .flatten({ background: THEME_COLORS.light })
      .png()
      .toBuffer();
    await write(join(publicDir, 'icons', `icon-${size}.png`), png);
  }
  return ICON_SIZES.length;
}

const hash = await inputsHash();
if (await upToDate(hash)) {
  console.log('build-pdfs: up to date');
} else {
  const started = performance.now();
  await Promise.all(outputs.map((dir) => rm(dir, { recursive: true, force: true })));
  const [pdfs, ogImages, icons] = [await buildPdfs(), await buildOgImages(), await buildIcons()];
  await write(stampFile, Buffer.from(hash));
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  console.log(`build-pdfs: ${pdfs} PDFs, ${ogImages} OG images, ${icons} icons in ${seconds} s`);
}
