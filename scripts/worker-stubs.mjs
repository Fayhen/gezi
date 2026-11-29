// O worker só cria PDFs vetoriais com fontes TrueType já em sfnt. Estes módulos
// entram no bundle pelo pdf-lib e pelo fontkit, mas só servem a recursos que o
// Gézi não usa: desenhar SVG, formulários XFA, cores por nome, WOFF2 e as 14
// fontes padrão do PDF. Cada stub falha alto se um dia for chamado.

const unused = (feature) =>
  `throw new Error('Gézi worker: ${feature} is stubbed out (scripts/worker-stubs.mjs)');`;

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

const STUBS = [
  {
    match: (id) => id === 'node-html-better-parser',
    code: `export const NodeType = {}; export function parse() { ${unused('HTML/SVG parsing')} }`,
  },
  {
    match: (id) => id === 'culori',
    code: `export function converter() { return () => { ${unused('CSS colour strings')} }; }`,
  },
  {
    match: (id) => id === 'brotli/decompress.js',
    code: `export default function decompress() { ${unused('WOFF2 decoding')} }`,
  },
  {
    // Usado só para escapar o XMP; a implementação mínima mantém o XML válido.
    match: (id) => id === 'html-entities',
    code: `const ESCAPES = ${JSON.stringify(ESCAPES)};
export function encode(text) { return String(text).replace(/[&<>"']/g, (char) => ESCAPES[char]); }`,
  },
  {
    match: (id, importer) =>
      /^\.\/[A-Za-z-]+\.compressed\.json$/.test(id) &&
      !id.includes('all-encodings') &&
      importer?.includes('standard-fonts'),
    code: `export default '';`,
  },
];

const PREFIX = '\0gezi-worker-stub:';

export function workerStubs() {
  return {
    name: 'gezi-worker-stubs',
    enforce: 'pre',
    resolveId(id, importer) {
      const index = STUBS.findIndex((stub) => stub.match(id, importer));
      return index === -1 ? null : `${PREFIX}${index}`;
    },
    load(id) {
      if (!id.startsWith(PREFIX)) return null;
      return STUBS[Number(id.slice(PREFIX.length))].code;
    },
  };
}
