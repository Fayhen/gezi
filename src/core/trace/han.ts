const HAN = /\p{Script=Han}/u;

export const MAX_TRACE_CHARACTERS = 100;

export function isHan(char: string): boolean {
  return HAN.test(char);
}

export function hanCharacters(text: string): string[] {
  return [...text].filter(isHan);
}
