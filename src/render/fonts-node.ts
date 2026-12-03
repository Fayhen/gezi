import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { FontFile, FontSource } from './fonts';

export function fileFontSource(fontsDir: string): FontSource {
  return {
    async catalog(name) {
      return JSON.parse(await readFile(join(fontsDir, `${name}.json`), 'utf8')) as FontFile[];
    },
    async bytes(file) {
      return new Uint8Array(await readFile(join(fontsDir, file)));
    },
  };
}
