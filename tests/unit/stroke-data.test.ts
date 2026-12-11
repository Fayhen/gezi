import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { type CodePointRange, coversCodePoint } from '@/core/trace/coverage';

const STROKES = join(import.meta.dirname, '..', '..', 'public', 'data', 'strokes');
const PACKAGE = dirname(createRequire(import.meta.url).resolve('hanzi-writer-data/package.json'));
const LICENSE = 'ARPHICPL.TXT';
const INDEX = 'index.json';

function sha256(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function characterFiles(dir: string): string[] {
  return readdirSync(dir).filter((file) => file.endsWith('.json') && file !== 'package.json');
}

describe('stroke data in public/data/strokes (Arphic Public License)', () => {
  const published = characterFiles(STROKES).filter((file) => file !== INDEX);

  it('publishes every character of the package and nothing else', () => {
    expect(published.sort()).toEqual(characterFiles(PACKAGE).sort());
    expect(published.length).toBe(9574);
  });

  it('copies each file byte for byte, as the license allows without a modification notice', () => {
    for (const file of [...published, LICENSE]) {
      expect(sha256(join(STROKES, file)), file).toBe(sha256(join(PACKAGE, file)));
    }
  });

  it('indexes exactly the published characters', () => {
    const index = JSON.parse(readFileSync(join(STROKES, INDEX), 'utf8')) as CodePointRange[];
    const indexed = index.reduce((total, [first, last]) => total + last - first + 1, 0);
    expect(indexed).toBe(published.length);
    for (const char of '你好世界鹰的') {
      expect(coversCodePoint(index, char.codePointAt(0) ?? 0), char).toBe(true);
    }
    expect(coversCodePoint(index, '齉'.codePointAt(0) ?? 0)).toBe(false);
  });
});
