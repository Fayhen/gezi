const HAN = /\p{Script=Han}/u;

// 々 e 〻 são Script=Han, mas repetem o caractere anterior: sozinhos numa linha não têm traçado
// nem leitura própria (o pinyin-pro lê 々 como "líng").
const ITERATION_MARKS = new Set(['々', '〻']);

export function isHan(char: string): boolean {
  return HAN.test(char) && !ITERATION_MARKS.has(char);
}

export function hanCharacters(text: string): string[] {
  return [...text].filter(isHan);
}
