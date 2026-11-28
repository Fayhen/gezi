import type { Scene } from '../core/scene/types';

export type CodePointRange = [first: number, last: number];

export type FontFile = { file: string; ranges: CodePointRange[]; postscriptName: string };

export type EmbeddableFont = { bytes: Uint8Array; postscriptName: string };

export type FontCatalog = 'base' | 'slices';

export type FontSource = {
  catalog: (name: FontCatalog) => Promise<FontFile[]>;
  bytes: (file: string) => Promise<Uint8Array>;
};

export function sceneCodePoints(scene: Scene): Set<number> {
  const codePoints = new Set<number>();
  for (const page of scene.pages) {
    for (const item of page.items) {
      if (item.t !== 'text') continue;
      for (const char of item.text) codePoints.add(char.codePointAt(0) ?? 0);
    }
  }
  return codePoints;
}

function covers(font: FontFile, codePoint: number): boolean {
  return font.ranges.some(([first, last]) => codePoint >= first && codePoint <= last);
}

export async function fontFilesFor(scene: Scene, source: FontSource): Promise<FontFile[]> {
  const base = await source.catalog('base');
  const uncovered = [...sceneCodePoints(scene)].filter(
    (codePoint) => !base.some((font) => covers(font, codePoint)),
  );
  if (uncovered.length === 0) return base;
  const slices = await source.catalog('slices');
  const needed = slices.filter((slice) => uncovered.some((codePoint) => covers(slice, codePoint)));
  return [...base, ...needed];
}

export async function fontsFor(scene: Scene, source: FontSource): Promise<EmbeddableFont[]> {
  const files = await fontFilesFor(scene, source);
  return Promise.all(files.map((font) => embeddable(font, source)));
}

export async function embeddable(font: FontFile, source: FontSource): Promise<EmbeddableFont> {
  return { bytes: await source.bytes(font.file), postscriptName: font.postscriptName };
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
