import { roundMm } from '@/core/scene/round';
import type { Mm } from '@/core/scene/types';

// Os dados do hanzi-writer-data ficam numa caixa de 1024 unidades com o eixo Y para cima e a
// linha de base em 900: o Hanzi Writer desenha com translate(0, 900) scale(1, -1).
export const STROKE_BOX = 1024;
const STROKE_BASELINE = 900;

export type StrokeBox = { x: Mm; y: Mm; size: Mm };

type Point = [x: number, y: number];

const TOKEN = /[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g;

const ARITY: Record<string, number> = { M: 2, L: 2, Q: 4, C: 6, Z: 0 };

type RawSegment = { op: string; values: number[] };

// Os dados só usam comandos absolutos com um par de coordenadas por comando. Qualquer outra
// coisa (relativos, pares repetidos) quer dizer que os dados mudaram: melhor falhar no teste que
// percorre todos os arquivos do que desenhar um traço errado em silêncio.
function tokenize(path: string): RawSegment[] {
  const segments: RawSegment[] = [];
  for (const token of path.match(TOKEN) ?? []) {
    const isCommand = /[A-Za-z]/.test(token);
    if (isCommand && !(token in ARITY)) throw new Error(`Unexpected path command: ${token}`);
    if (isCommand) segments.push({ op: token, values: [] });
    else segments.at(-1)?.values.push(Number(token));
  }
  for (const segment of segments) {
    if (segment.values.length !== ARITY[segment.op]) {
      throw new Error(`Unexpected arguments for ${segment.op}: ${segment.values.join(' ')}`);
    }
  }
  return segments;
}

// Elevação de grau: a quadrática P0, Q, P vira a cúbica com controles P0 + 2/3 (Q − P0) e
// P + 2/3 (Q − P), porque o PDF só tem curvas cúbicas.
function quadraticToCubic(from: Point, [qx = 0, qy = 0, x = 0, y = 0]: number[]): number[] {
  const third = 2 / 3;
  return [
    from[0] + third * (qx - from[0]),
    from[1] + third * (qy - from[1]),
    x + third * (qx - x),
    y + third * (qy - y),
    x,
    y,
  ];
}

function toMm(box: StrokeBox) {
  const scale = box.size / STROKE_BOX;
  return (values: number[]): number[] =>
    values.map((value, index) =>
      roundMm(index % 2 === 0 ? box.x + value * scale : box.y + (STROKE_BASELINE - value) * scale),
    );
}

// Um traço do hanzi-writer-data (path SVG absoluto, só M L Q C Z) em milímetros, dentro da caixa,
// como path SVG só com M, L, C e Z.
export function strokeToMm(path: string, box: StrokeBox): string {
  const place = toMm(box);
  const segments: string[] = [];
  let current: Point = [0, 0];
  let start: Point = [0, 0];
  for (const segment of tokenize(path)) {
    const { op, values } = segment;
    if (op === 'Z') {
      segments.push('Z');
      current = start;
      continue;
    }
    const cubic = op === 'Q' ? quadraticToCubic(current, values) : values;
    const end: Point = [values.at(-2) ?? 0, values.at(-1) ?? 0];
    const placed = place(cubic);
    if (op === 'M') start = end;
    segments.push(`${op === 'Q' ? 'C' : op}${placed.join(' ')}`);
    current = end;
  }
  return segments.join('');
}
