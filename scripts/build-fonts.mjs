import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import fontkit from '@cantoo/fontkit';
import subsetFont from 'subset-font';

import { KAI_TEXT } from '@/i18n/kai-text.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'fonts');
const stylesDir = join(root, 'src', 'styles', 'generated');
const require = createRequire(import.meta.url);

const HEADER_LABELS = '姓名日期班级';
const BASIC_LATIN = range(0x20, 0x7e);
const LATIN_1 = range(0xa0, 0xff);
const COMMON_PUNCTUATION = '–—‘’“”…';
const PINYIN_VOWELS = 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü';

const FAMILIES = [
  {
    id: 'source-sans-3',
    package: '@fontsource/source-sans-3',
    postscriptName: 'SourceSans3-Regular',
  },
  { id: 'noto-sans-sc', package: '@fontsource/noto-sans-sc', postscriptName: 'NotoSansSC-Regular' },
];

// O Fontsource gera os pesos estáticos da fonte variável e mantém o nome do peso mais leve.
const POSTSCRIPT_NAMES = Object.fromEntries(
  FAMILIES.map((family) => [family.id, family.postscriptName]),
);

function codePointsOf(text) {
  return [...text].map((char) => char.codePointAt(0));
}

function range(first, last) {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

function parseUnicodeRange(value) {
  return value.split(',').map((part) => {
    const [first, last] = part.trim().replace(/^U\+/i, '').split('-');
    const start = Number.parseInt(first, 16);
    return [start, last ? Number.parseInt(last, 16) : start];
  });
}

async function readSlices(family) {
  const packageDir = dirname(require.resolve(`${family.package}/package.json`));
  const css = await readFile(join(packageDir, '400.css'), 'utf8');
  const faces = css.matchAll(/url\(\.\/files\/([^)]+\.woff2)\)[^;]*;\s*unicode-range:\s*([^;]+);/g);
  return [...faces].map(([, file, unicodeRange]) => ({
    family: family.id,
    postscriptName: family.postscriptName,
    file,
    source: join(packageDir, 'files', file),
    ranges: parseUnicodeRange(unicodeRange),
  }));
}

function covers(slice, codePoint) {
  return slice.ranges.some(([start, end]) => codePoint >= start && codePoint <= end);
}

async function isFresh(target, sources) {
  try {
    const built = (await stat(target)).mtimeMs;
    const times = await Promise.all(sources.map(async (source) => (await stat(source)).mtimeMs));
    return times.every((time) => time <= built);
  } catch {
    return false;
  }
}

function toRanges(codePoints) {
  const sorted = [...new Set(codePoints)].sort((a, b) => a - b);
  const ranges = [];
  for (const codePoint of sorted) {
    const last = ranges.at(-1);
    if (last && last[1] === codePoint - 1) last[1] = codePoint;
    else ranges.push([codePoint, codePoint]);
  }
  return ranges;
}

async function cutBaseFont(name, slice, codePoints) {
  const target = join(outDir, name);
  if (!(await isFresh(target, [slice.source, fileURLToPath(import.meta.url)]))) {
    const text = String.fromCodePoint(...codePoints);
    const cut = await subsetFont(await readFile(slice.source), text, { targetFormat: 'sfnt' });
    await writeFile(target, cut);
  }
  return { file: name, ranges: toRanges(codePoints), postscriptName: slice.postscriptName };
}

async function baseFonts(slicesByFamily) {
  const latinCodePoints = [
    ...BASIC_LATIN,
    ...LATIN_1,
    ...codePointsOf(COMMON_PUNCTUATION),
    ...codePointsOf(PINYIN_VOWELS),
    ...codePointsOf(PINYIN_VOWELS.toUpperCase()),
  ];
  const latinSlices = slicesByFamily['source-sans-3'].filter((slice) =>
    slice.file.includes('-400'),
  );
  const fonts = [];
  for (const [slice, codePoints] of groupBySlice(latinCodePoints, latinSlices)) {
    const suffix = slice.file.includes('-latin-ext-') ? '-ext' : '';
    fonts.push(await cutBaseFont(`ui-latin${suffix}.ttf`, slice, codePoints));
  }

  let index = 0;
  for (const [slice, codePoints] of groupBySlice(
    codePointsOf(HEADER_LABELS),
    slicesByFamily['noto-sans-sc'],
  )) {
    fonts.push(await cutBaseFont(`ui-cjk-${index++}.ttf`, slice, codePoints));
  }
  return fonts;
}

function groupBySlice(codePoints, slices) {
  const bySlice = new Map();
  for (const codePoint of new Set(codePoints)) {
    const slice = slices.find((candidate) => covers(candidate, codePoint));
    if (!slice) throw new Error(`No slice covers U+${codePoint.toString(16).toUpperCase()}`);
    bySlice.set(slice, [...(bySlice.get(slice) ?? []), codePoint]);
  }
  return bySlice;
}

// O fontkit não consegue cortar a partir de woff2; as fatias são servidas como sfnt.
async function convertSlices(slices) {
  await mkdir(join(outDir, 'slices'), { recursive: true });
  return Promise.all(
    slices.map(async (slice) => {
      const file = `slices/${slice.file.replace(/\.woff2$/, '.ttf')}`;
      const target = join(outDir, file);
      if (!(await isFresh(target, [slice.source]))) {
        const sfnt = await subsetFont(await readFile(slice.source), null, {
          targetFormat: 'sfnt',
          keepAllGlyphs: true,
        });
        await writeFile(target, sfnt);
      }
      return { file, ranges: slice.ranges, postscriptName: POSTSCRIPT_NAMES[slice.family] };
    }),
  );
}

// O pacote da LXGW WenKai traz a fonte inteira (7 MB) num arquivo só; a interface
// usa só os Hanzi de KAI_TEXT, cortados aqui num woff2 de poucos KB.
async function cutKaiFont() {
  const packageDir = dirname(require.resolve('@fontsource/lxgw-wenkai/package.json'));
  const source = join(packageDir, 'files', 'lxgw-wenkai-latin-500-normal.woff2');
  const target = join(stylesDir, 'ui-kai.woff2');
  const textFile = join(stylesDir, 'ui-kai.txt');
  let builtText;
  try {
    builtText = await readFile(textFile, 'utf8');
  } catch {
    builtText = undefined;
  }
  if (builtText === KAI_TEXT && (await isFresh(target, [source]))) return;
  await mkdir(stylesDir, { recursive: true });
  const cut = await subsetFont(await readFile(source), KAI_TEXT, { targetFormat: 'woff2' });
  await writeFile(target, cut);
  await writeFile(textFile, KAI_TEXT);
}

const MODEL_FAMILY = 'Gezi Model Kai';
const HAN = /\p{Script=Han}/u;
const MODEL_REMAINDER_SLICE = 250;

function unicodeRange(ranges) {
  const hex = (codePoint) => codePoint.toString(16).toUpperCase();
  return ranges
    .map(([first, last]) => (first === last ? `U+${hex(first)}` : `U+${hex(first)}-${hex(last)}`))
    .join(', ');
}

// Fatias da fonte modelo pela mesma partição por frequência da Noto Sans SC; o que ela não cobre
// vai em fatias de 250. A prévia baixa só as fatias woff2 dos caracteres digitados e o worker
// embute a partir das fatias sfnt (o fontkit não corta woff2).
function modelSliceMembers(codePoints, notoSlices) {
  const assigned = new Set();
  const slices = notoSlices.map((slice) => {
    const members = codePoints.filter(
      (codePoint) => !assigned.has(codePoint) && covers(slice, codePoint),
    );
    for (const codePoint of members) assigned.add(codePoint);
    return members;
  });
  const rest = codePoints.filter((codePoint) => !assigned.has(codePoint));
  for (let start = 0; start < rest.length; start += MODEL_REMAINDER_SLICE) {
    slices.push(rest.slice(start, start + MODEL_REMAINDER_SLICE));
  }
  return slices.filter((members) => members.length > 0);
}

async function cutModelFont(notoSlices) {
  const packageDir = dirname(require.resolve('@fontsource/lxgw-wenkai/package.json'));
  const source = join(packageDir, 'files', 'lxgw-wenkai-latin-500-normal.woff2');
  const catalog = join(outDir, 'model.json');
  const coverageFile = join(outDir, 'model-coverage.json');
  const css = join(stylesDir, 'model-kai.css');
  // A partição vem do CSS da Noto Sans SC; apagar uma pasta model/ também obriga a refazer.
  const notoCss = join(dirname(dirname(notoSlices[0].source)), '400.css');
  const sources = [source, notoCss, fileURLToPath(import.meta.url)];
  const outputs = [catalog, coverageFile, css, join(outDir, 'model'), join(stylesDir, 'model')];
  const fresh = await Promise.all(outputs.map((output) => isFresh(output, sources)));
  if (fresh.every(Boolean)) return;
  const full = await subsetFont(await readFile(source), null, {
    targetFormat: 'sfnt',
    keepAllGlyphs: true,
  });
  const font = fontkit.create(full);
  // Só os Han: uma fatia com U+0020 seria baixada em toda prévia, porque o navegador tira as
  // métricas da linha da face que cobre o espaço ("first available font" do CSS Fonts).
  const codePoints = [...font.characterSet]
    .filter((codePoint) => HAN.test(String.fromCodePoint(codePoint)))
    .sort((a, b) => a - b);
  const slices = modelSliceMembers(codePoints, notoSlices);
  await rm(join(outDir, 'model'), { recursive: true, force: true });
  await rm(join(stylesDir, 'model'), { recursive: true, force: true });
  await mkdir(join(outDir, 'model'), { recursive: true });
  await mkdir(join(stylesDir, 'model'), { recursive: true });
  const files = await Promise.all(
    slices.map(async (members, index) => {
      const text = String.fromCodePoint(...members);
      const [woff2, sfnt] = await Promise.all([
        subsetFont(full, text, { targetFormat: 'woff2' }),
        subsetFont(full, text, { targetFormat: 'sfnt' }),
      ]);
      await writeFile(join(stylesDir, 'model', `model-${index}.woff2`), woff2);
      await writeFile(join(outDir, 'model', `model-${index}.ttf`), sfnt);
      return { index, ranges: toRanges(members) };
    }),
  );
  const faces = files.map(
    ({ index, ranges }) =>
      `@font-face {\n  font-family: '${MODEL_FAMILY}';\n  src: url('./model/model-${index}.woff2') format('woff2');\n  font-display: block;\n  unicode-range: ${unicodeRange(ranges)};\n}\n`,
  );
  await writeFile(css, faces.join(''));
  const entries = files.map(({ index, ranges }) => ({
    file: `model/model-${index}.ttf`,
    ranges,
    postscriptName: font.postscriptName,
  }));
  await writeFile(catalog, `${JSON.stringify(entries)}\n`);
  // A interface só precisa saber se a fonte tem o caractere: as faixas, sem as fatias.
  await writeFile(coverageFile, `${JSON.stringify(toRanges(codePoints))}\n`);
}

await mkdir(outDir, { recursive: true });
await cutKaiFont();
const slicesByFamily = Object.fromEntries(
  await Promise.all(FAMILIES.map(async (family) => [family.id, await readSlices(family)])),
);
await cutModelFont(slicesByFamily['noto-sans-sc']);
const base = await baseFonts(slicesByFamily);
const slices = await convertSlices(FAMILIES.flatMap((family) => slicesByFamily[family.id]));
await writeFile(join(outDir, 'base.json'), `${JSON.stringify(base)}\n`);
await writeFile(join(outDir, 'slices.json'), `${JSON.stringify(slices)}\n`);
