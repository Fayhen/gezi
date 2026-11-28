import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';
import { KAI_TEXT } from '../src/i18n/kai-text.ts';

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

await mkdir(outDir, { recursive: true });
await cutKaiFont();
const slicesByFamily = Object.fromEntries(
  await Promise.all(FAMILIES.map(async (family) => [family.id, await readSlices(family)])),
);
const base = await baseFonts(slicesByFamily);
const slices = await convertSlices(FAMILIES.flatMap((family) => slicesByFamily[family.id]));
await writeFile(join(outDir, 'base.json'), `${JSON.stringify(base)}\n`);
await writeFile(join(outDir, 'slices.json'), `${JSON.stringify(slices)}\n`);
