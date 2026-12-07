const HAN = /\p{Script=Han}/u;

export function isHan(char: string): boolean {
  return HAN.test(char);
}

export function hanCharacters(text: string): string[] {
  return [...text].filter(isHan);
}
