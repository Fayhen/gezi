import type { Scene, TextItem } from '@/core/scene/types';
import { type CodePointRange, coversCodePoint } from '@/core/trace/coverage';

export type { CodePointRange };

export type FontFile = { file: string; ranges: CodePointRange[]; postscriptName: string };

// 'model' só desenha os caracteres do modo caligrafia; 'ui' é o resto (pinyin, cabeçalho, contador).
export type FontRole = 'ui' | 'model';

export type SceneFont = FontFile & { role: FontRole };

export type EmbeddableFont = { bytes: Uint8Array; postscriptName: string; role?: FontRole };

export type FontCatalog = 'base' | 'slices' | 'model';

export type FontSource = {
  catalog: (name: FontCatalog) => Promise<FontFile[]>;
  bytes: (file: string) => Promise<Uint8Array>;
};

export function fontRoleOf(item: TextItem): FontRole {
  return item.font === 'model' ? 'model' : 'ui';
}

function sceneTexts(scene: Scene): TextItem[] {
  return scene.pages
    .flatMap((page) => [...page.items, ...(page.overlay ?? [])])
    .filter((item): item is TextItem => item.t === 'text');
}

function codePointsOf(texts: TextItem[]): Set<number> {
  return new Set(texts.flatMap((item) => [...item.text].map((char) => char.codePointAt(0) ?? 0)));
}

export function sceneCodePoints(scene: Scene, role: FontRole = 'ui'): Set<number> {
  return codePointsOf(sceneTexts(scene).filter((item) => fontRoleOf(item) === role));
}

function covering(fonts: FontFile[], codePoints: number[]): FontFile[] {
  return fonts.filter((font) =>
    codePoints.some((codePoint) => coversCodePoint(font.ranges, codePoint)),
  );
}

async function uiFontFiles(scene: Scene, source: FontSource): Promise<FontFile[]> {
  const base = await source.catalog('base');
  const uncovered = [...sceneCodePoints(scene, 'ui')].filter(
    (codePoint) => !base.some((font) => coversCodePoint(font.ranges, codePoint)),
  );
  if (uncovered.length === 0) return base;
  return [...base, ...covering(await source.catalog('slices'), uncovered)];
}

async function modelFontFiles(scene: Scene, source: FontSource): Promise<FontFile[]> {
  const codePoints = [...sceneCodePoints(scene, 'model')];
  if (codePoints.length === 0) return [];
  return covering(await source.catalog('model'), codePoints);
}

export async function fontFilesFor(scene: Scene, source: FontSource): Promise<SceneFont[]> {
  const [ui, model] = await Promise.all([
    uiFontFiles(scene, source),
    modelFontFiles(scene, source),
  ]);
  return [
    ...ui.map((font) => ({ ...font, role: 'ui' as const })),
    ...model.map((font) => ({ ...font, role: 'model' as const })),
  ];
}

export async function fontsFor(scene: Scene, source: FontSource): Promise<EmbeddableFont[]> {
  const files = await fontFilesFor(scene, source);
  return Promise.all(files.map((font) => embeddable(font, source)));
}

export async function embeddable(
  font: FontFile & { role?: FontRole },
  source: FontSource,
): Promise<EmbeddableFont> {
  const bytes = await source.bytes(font.file);
  const embeddableFont = { bytes, postscriptName: font.postscriptName };
  return font.role ? { ...embeddableFont, role: font.role } : embeddableFont;
}

export function fetchFontSource(baseUrl: string): FontSource {
  const catalogs = new Map<FontCatalog, Promise<FontFile[]>>();
  const files = new Map<string, Promise<Uint8Array>>();
  const fetchOk = async (path: string) => {
    const response = await fetch(`${baseUrl}fonts/${path}`);
    if (!response.ok) throw new Error(`Font request failed: ${path} (${response.status})`);
    return response;
  };
  return {
    catalog(name) {
      const cached =
        catalogs.get(name) ??
        fetchOk(`${name}.json`).then((response) => response.json() as Promise<FontFile[]>);
      catalogs.set(name, cached);
      return cached;
    },
    bytes(file) {
      const cached =
        files.get(file) ??
        fetchOk(file).then(async (response) => new Uint8Array(await response.arrayBuffer()));
      files.set(file, cached);
      return cached;
    },
  };
}
