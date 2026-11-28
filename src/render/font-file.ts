import fontkit, { type Font } from '@cantoo/fontkit';

export function openFont(bytes: Uint8Array): Font {
  const font = fontkit.create(bytes);
  if (!('characterSet' in font)) throw new Error('Font collections are not supported');
  return font;
}
