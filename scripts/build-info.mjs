import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const SHORT_COMMIT_LENGTH = 7;
const UNKNOWN_COMMIT = 'dev';

function readPackageVersion() {
  const manifest = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
  return JSON.parse(manifest).version;
}

function readShortCommit() {
  try {
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    return head.slice(0, SHORT_COMMIT_LENGTH);
  } catch {
    return UNKNOWN_COMMIT;
  }
}

export function buildInfoDefines() {
  return {
    __GEZI_VERSION__: JSON.stringify(readPackageVersion()),
    __GEZI_COMMIT__: JSON.stringify(readShortCommit()),
  };
}
