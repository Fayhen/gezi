// Limites que o layout e o worker usam sem carregar o schema (o zod fica fora do worker).
export const MAX_PAGES = 50;
export const MAX_TRACE_CHARACTERS = 100;

// O schema não conhece a grade: o limite real das cópias e das linhas sai dela no layout.
// Este é só o que nenhuma grade comporta: o lado maior do A4 (297 mm) com a célula mínima de 6 mm.
export const MAX_GRID_LINE_CELLS = 49;
