import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import fontkit from '@cantoo/fontkit';
import subsetFont from 'subset-font';

import { KAI_TEXT } from '@/i18n/kai-text.ts';

import { addLicenseNames, LICENSE_NAME_IDS, renameFont } from './font-names.mjs';

const SCRIPT = fileURLToPath(import.meta.url);
const FONT_NAMES_MODULE = fileURLToPath(new URL('./font-names.mjs', import.meta.url));
const root = join(dirname(SCRIPT), '..');
const outDir = join(root, 'public', 'fonts');
const stylesDir = join(root, 'src', 'styles', 'generated');
const require = createRequire(import.meta.url);

const HEADER_LABELS = '姓名日期班级';
const BASIC_LATIN = range(0x20, 0x7e);
const LATIN_1 = range(0xa0, 0xff);
const COMMON_PUNCTUATION = '–—‘’“”…';
const PINYIN_VOWELS = 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü';

const UI_SANS_FAMILY = 'Gezi Sans';
const UI_SANS_STYLES = { 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold' };

const FAMILIES = [
  // Os woff2 do Fontsource já são cortes do Google Fonts, e as conversões para sfnt também são
  // versões modificadas; a Adobe reserva o nome "Source" (OFL). Tudo sai como Gezi Sans.
  {
    id: 'source-sans-3',
    package: '@fontsource/source-sans-3',
    postscriptName: 'GeziSans-Regular',
    servedAs: {
      family: UI_SANS_FAMILY,
      fullName: UI_SANS_FAMILY,
      postscriptName: 'GeziSans-Regular',
    },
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

async function readSlices(family, weight = 400) {
  const packageDir = dirname(require.resolve(`${family.package}/package.json`));
  const css = await readFile(join(packageDir, `${weight}.css`), 'utf8');
  const faces = css.matchAll(/url\(\.\/files\/([^)]+\.woff2)\)[^;]*;\s*unicode-range:\s*([^;]+);/g);
  return [...faces].map(([, file, unicodeRange]) => ({
    family: family.id,
    postscriptName: family.postscriptName,
    servedAs: family.servedAs,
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

function servedFont(sfnt, slice) {
  return addLicenseNames(slice.servedAs ? renameFont(sfnt, slice.servedAs) : sfnt);
}

function toWoff2(sfnt) {
  return subsetFont(sfnt, null, {
    targetFormat: 'woff2',
    keepAllGlyphs: true,
    preserveNameIds: LICENSE_NAME_IDS,
  });
}

async function cutBaseFont(name, slice, codePoints) {
  const target = join(outDir, name);
  if (!(await isFresh(target, [slice.source, SCRIPT, FONT_NAMES_MODULE]))) {
    const text = String.fromCodePoint(...codePoints);
    const cut = await subsetFont(await readFile(slice.source), text, { targetFormat: 'sfnt' });
    await writeFile(target, servedFont(cut, slice));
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
      if (!(await isFresh(target, [slice.source, SCRIPT, FONT_NAMES_MODULE]))) {
        const sfnt = await subsetFont(await readFile(slice.source), null, {
          targetFormat: 'sfnt',
          keepAllGlyphs: true,
        });
        await writeFile(target, servedFont(sfnt, slice));
      }
      return { file, ranges: slice.ranges, postscriptName: POSTSCRIPT_NAMES[slice.family] };
    }),
  );
}

// A interface usa os quatro pesos com as fatias de unicode-range do Fontsource, renomeados.
async function cutUiSans() {
  const family = FAMILIES.find(({ id }) => id === 'source-sans-3');
  const css = join(stylesDir, 'gezi-sans.css');
  const dir = join(stylesDir, 'sans');
  const weights = Object.keys(UI_SANS_STYLES).map(Number);
  const faces = (
    await Promise.all(
      weights.map(async (weight) =>
        (await readSlices(family, weight)).map((slice) => ({ ...slice, weight })),
      ),
    )
  ).flat();
  const sources = [...faces.map(({ source }) => source), SCRIPT, FONT_NAMES_MODULE];
  const fresh = await Promise.all([css, dir].map((output) => isFresh(output, sources)));
  if (fresh.every(Boolean)) return;
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const rules = await Promise.all(
    faces.map(async ({ file, source, ranges, weight }) => {
      const style = UI_SANS_STYLES[weight];
      const sfnt = await subsetFont(await readFile(source), null, {
        targetFormat: 'sfnt',
        keepAllGlyphs: true,
      });
      const renamed = renameFont(sfnt, {
        family: UI_SANS_FAMILY,
        subfamily: style,
        fullName: `${UI_SANS_FAMILY} ${style}`,
        postscriptName: `GeziSans-${style}`,
      });
      const served = file.replace(/^source-sans-3/, 'gezi-sans');
      await writeFile(join(dir, served), await toWoff2(addLicenseNames(renamed)));
      return `@font-face {\n  font-family: '${UI_SANS_FAMILY}';\n  font-style: normal;\n  font-display: swap;\n  font-weight: ${weight};\n  src: url('./sans/${served}') format('woff2');\n  unicode-range: ${unicodeRange(ranges)};\n}\n`;
    }),
  );
  await writeFile(css, rules.join(''));
}

const MODEL_FAMILY = 'Gezi Model Kai';
const MODEL_NAMES = {
  family: MODEL_FAMILY,
  fullName: MODEL_FAMILY,
  postscriptName: 'GeziModelKai-Regular',
};
const HAN = /\p{Script=Han}/u;

function unicodeRange(ranges) {
  const hex = (codePoint) => codePoint.toString(16).toUpperCase();
  return ranges
    .map(([first, last]) => (first === last ? `U+${hex(first)}` : `U+${hex(first)}-${hex(last)}`))
    .join(', ');
}

// A LXGW WenKai GB segue o 通用规范汉字表, como o hanzi-writer-data (亠 com ponto em 六 文 市).
// O pacote só traz a fonte já fatiada por frequência (cn-font-split); as fatias dele viram as
// nossas, só com os Han.
async function modelFontSlices() {
  const packageDir = dirname(require.resolve('lxgw-wenkai-gb-web/package.json'));
  const dir = join(packageDir, 'lxgwwenkaigb-regular');
  const css = join(dir, 'result.css');
  const faces = (await readFile(css, 'utf8')).matchAll(
    /url\("\.\/(\d+)\.woff2"\)[^}]*?unicode-range:([^;}]+)/g,
  );
  const slices = [...faces]
    .map(([, number, unicodeRange]) => ({
      number: Number(number),
      source: join(dir, `${number}.woff2`),
      ranges: parseUnicodeRange(unicodeRange),
    }))
    .sort((a, b) => a.number - b.number);
  return { css, slices };
}

async function cutModelSlice(source) {
  const sfnt = await subsetFont(await readFile(source), null, {
    targetFormat: 'sfnt',
    keepAllGlyphs: true,
  });
  // Só os Han: uma fatia com U+0020 seria baixada em toda prévia, porque o navegador tira as
  // métricas da linha da face que cobre o espaço ("first available font" do CSS Fonts).
  const members = [...fontkit.create(sfnt).characterSet]
    .filter((codePoint) => HAN.test(String.fromCodePoint(codePoint)))
    .sort((a, b) => a - b);
  if (members.length === 0) return undefined;
  const text = String.fromCodePoint(...members);
  const cut = addLicenseNames(
    renameFont(await subsetFont(sfnt, text, { targetFormat: 'sfnt' }), MODEL_NAMES),
  );
  const woff2 = await toWoff2(cut);
  return { members, sfnt: cut, woff2 };
}

// A prévia baixa só as fatias woff2 dos caracteres digitados e o worker embute a partir das
// fatias sfnt (o fontkit não corta woff2).
async function cutModelFont() {
  const catalog = join(outDir, 'model.json');
  const coverageFile = join(outDir, 'model-coverage.json');
  const css = join(stylesDir, 'model-kai.css');
  const { css: sourceCss, slices: sourceSlices } = await modelFontSlices();
  const sources = [sourceCss, SCRIPT, FONT_NAMES_MODULE];
  // Apagar uma pasta model/ também obriga a refazer.
  const outputs = [catalog, coverageFile, css, join(outDir, 'model'), join(stylesDir, 'model')];
  const fresh = await Promise.all(outputs.map((output) => isFresh(output, sources)));
  if (fresh.every(Boolean)) return;
  const allCuts = await Promise.all(sourceSlices.map((slice) => cutModelSlice(slice.source)));
  const cuts = allCuts.filter(Boolean);
  await rm(join(outDir, 'model'), { recursive: true, force: true });
  await rm(join(stylesDir, 'model'), { recursive: true, force: true });
  await mkdir(join(outDir, 'model'), { recursive: true });
  await mkdir(join(stylesDir, 'model'), { recursive: true });
  const files = await Promise.all(
    cuts.map(async ({ members, sfnt, woff2 }, index) => {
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
    postscriptName: MODEL_NAMES.postscriptName,
  }));
  await writeFile(catalog, `${JSON.stringify(entries)}\n`);
  // A interface só precisa saber se a fonte tem o caractere: as faixas, sem as fatias.
  const codePoints = cuts.flatMap(({ members }) => members);
  await writeFile(coverageFile, `${JSON.stringify(toRanges(codePoints))}\n`);
}

const UI_KAI_FAMILY = 'Gezi Kai';
const SPACE = 0x20;
const UI_KAI_NAMES = {
  family: UI_KAI_FAMILY,
  fullName: UI_KAI_FAMILY,
  postscriptName: 'GeziKai-Regular',
};

// Os Hanzi da interface (KAI_TEXT) saem da mesma LXGW WenKai GB do modelo, para a interface e a
// folha mostrarem a mesma forma (文 方 音 com ponto). Um woff2 pequeno por fatia da GB que tem
// algum deles: baixar as fatias inteiras da fonte modelo custaria ~400 KB na primeira pintura.
async function cutKaiFont() {
  const css = join(stylesDir, 'gezi-kai.css');
  const dir = join(stylesDir, 'kai');
  const textFile = join(stylesDir, 'ui-kai.txt');
  const { css: sourceCss, slices } = await modelFontSlices();
  let builtText;
  try {
    builtText = await readFile(textFile, 'utf8');
  } catch {
    builtText = undefined;
  }
  const sources = [sourceCss, SCRIPT, FONT_NAMES_MODULE];
  const fresh = await Promise.all([css, dir].map((output) => isFresh(output, sources)));
  if (builtText === KAI_TEXT && fresh.every(Boolean)) return;
  // Corte da LXGW WenKai de antes da issue #68: se ficasse, o teste de nomes reservados o acharia.
  await rm(join(stylesDir, 'ui-kai.woff2'), { force: true });
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  // Com o espaço, a Gezi Kai dá as métricas da linha ("first available font" do CSS Fonts),
  // como o corte antigo sem unicode-range; sem ele, a linha usa a métrica de outra fonte.
  const groups = groupBySlice([SPACE, ...codePointsOf(KAI_TEXT)], slices);
  const rules = await Promise.all(
    [...groups].map(async ([slice, codePoints], index) => {
      const text = String.fromCodePoint(...codePoints);
      const cut = await subsetFont(await readFile(slice.source), text, { targetFormat: 'sfnt' });
      const font = fontkit.create(cut);
      const missing = [...text].filter((char) => !font.hasGlyphForCodePoint(char.codePointAt(0)));
      if (missing.length > 0)
        throw new Error(`LXGW WenKai GB has no glyph for ${missing.join('')}`);
      const file = `ui-kai-${index}.woff2`;
      await writeFile(
        join(dir, file),
        await toWoff2(addLicenseNames(renameFont(cut, UI_KAI_NAMES))),
      );
      return `@font-face {\n  font-family: '${UI_KAI_FAMILY}';\n  font-style: normal;\n  font-weight: 400 700;\n  font-display: swap;\n  src: url('./kai/${file}') format('woff2');\n  unicode-range: ${unicodeRange(toRanges(codePoints))};\n}\n`;
    }),
  );
  await writeFile(css, rules.join(''));
  await writeFile(textFile, KAI_TEXT);
}

// A OFL pede o aviso de copyright e a licença junto de cada cópia (condição 2). Os cortes só
// levam o aviso; os avisos saem das próprias fontes, porque o LICENSE do Fontsource da Source
// Sans 3 e da Noto Sans SC diz só "Google Inc.".
// OFL §4: o nome dos autores não pode endossar as versões modificadas.
const MODIFIED_VERSIONS = `Modified Versions

${UI_SANS_FAMILY} is Source Sans 3, and ${MODEL_FAMILY} and ${UI_KAI_FAMILY} are LXGW
WenKai GB, renamed because their authors reserve the original names. The Noto
Sans SC files keep their name: Noto Sans SC reserves only "Source", which its
name does not use. All of these files are cut down, to the characters the site
uses or to unicode-range slices, converted between WOFF2 and TrueType where
needed, and carry this license in their metadata. They remain under the SIL
Open Font License, Version 1.1. Neither Adobe, Google nor LXGW endorses these
Modified Versions.`;

async function writeFontLicense() {
  const licensed = [
    {
      name: `Source Sans 3, served as ${UI_SANS_FAMILY}`,
      file: join(outDir, 'ui-latin.ttf'),
    },
    { name: 'Noto Sans SC', file: join(outDir, 'ui-cjk-0.ttf') },
    {
      name: `LXGW WenKai GB, served as ${MODEL_FAMILY} and ${UI_KAI_FAMILY}`,
      file: join(outDir, 'model', 'model-0.ttf'),
    },
  ];
  const notices = await Promise.all(
    licensed.map(async ({ name, file }) => {
      const { copyright } = fontkit.create(await readFile(file));
      return `${name}\n${copyright.replace(/\r/g, '')}`;
    }),
  );
  const packageDir = dirname(require.resolve('@fontsource/noto-sans-sc/package.json'));
  const license = (await readFile(join(packageDir, 'LICENSE'), 'utf8')).replace(/\r/g, '');
  const licenseStart = license.indexOf('-----');
  if (licenseStart === -1)
    throw new Error('No OFL text after the copyright notice in the Noto Sans SC LICENSE');
  const header =
    'Gézi serves these fonts under the SIL Open Font License, Version 1.1.\n' +
    'This license is copied below, and is also available with a FAQ at:\n' +
    'https://openfontlicense.org';
  const text = [header, ...notices, MODIFIED_VERSIONS, license.slice(licenseStart)].join('\n\n');
  await writeFile(join(outDir, 'OFL.txt'), text);
}

await mkdir(outDir, { recursive: true });
await cutKaiFont();
await cutUiSans();
const slicesByFamily = Object.fromEntries(
  await Promise.all(FAMILIES.map(async (family) => [family.id, await readSlices(family)])),
);
await cutModelFont();
const base = await baseFonts(slicesByFamily);
const slices = await convertSlices(FAMILIES.flatMap((family) => slicesByFamily[family.id]));
await writeFile(join(outDir, 'base.json'), `${JSON.stringify(base)}\n`);
await writeFile(join(outDir, 'slices.json'), `${JSON.stringify(slices)}\n`);
await writeFontLicense();
