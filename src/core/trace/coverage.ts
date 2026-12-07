export type CodePointRange = [first: number, last: number];

export function coversCodePoint(ranges: readonly CodePointRange[], codePoint: number): boolean {
  return ranges.some(([first, last]) => codePoint >= first && codePoint <= last);
}
