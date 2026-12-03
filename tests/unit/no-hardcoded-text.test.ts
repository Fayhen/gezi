import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..', '..');
const TEXT_ATTRIBUTES = new Set(['aria-label', 'title', 'placeholder', 'alt', 'aria-valuetext']);
const LETTERS = /\p{L}/u;

function filesUnder(dir: string, extension: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith(extension))
    .map((file) => join(dir, file));
}

function hardcodedTextInTsx(source: string, fileName = 'component.tsx'): string[] {
  const file = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) && LETTERS.test(node.text)) found.push(node.text.trim());
    if (
      ts.isJsxAttribute(node) &&
      TEXT_ATTRIBUTES.has(node.name.getText(file)) &&
      node.initializer &&
      ts.isStringLiteral(node.initializer) &&
      LETTERS.test(node.initializer.text)
    ) {
      found.push(`${node.name.getText(file)}="${node.initializer.text}"`);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

function stripExpressions(template: string): string {
  let depth = 0;
  let kept = '';
  for (const char of template) {
    if (char === '{') depth++;
    else if (char === '}') depth = Math.max(0, depth - 1);
    else if (depth === 0) kept += char;
  }
  return kept;
}

function hardcodedTextInAstro(source: string): string[] {
  const template = source
    .replace(/^---[\s\S]*?\n---/, '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  const withoutExpressions = stripExpressions(template);
  const attributes = [
    ...withoutExpressions.matchAll(/\s(aria-label|title|placeholder|alt)="([^"]*)"/g),
  ]
    .filter(([, , value]) => LETTERS.test(value ?? ''))
    .map(([, name, value]) => `${name}="${value}"`);
  const texts = withoutExpressions
    .replace(/<[^>]*>/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => LETTERS.test(line));
  return [...attributes, ...texts];
}

describe('no fixed interface text outside the message files', () => {
  it('catches text and labelled attributes in fixtures', () => {
    expect(hardcodedTextInTsx('const A = () => <button aria-label="Close">Save</button>;')).toEqual(
      ['aria-label="Close"', 'Save'],
    );
    expect(hardcodedTextInTsx('const A = () => <p>{m.title} · 9</p>;')).toEqual([]);
    expect(
      hardcodedTextInAstro('---\nconst a = 1;\n---\n<a title="Home">{m.home}</a><p>Hi</p>'),
    ).toEqual(['title="Home"', 'Hi']);
  });

  const components = [
    ...filesUnder(join(ROOT, 'src', 'ui'), '.tsx'),
    ...filesUnder(join(ROOT, 'src', 'components'), '.astro'),
    ...filesUnder(join(ROOT, 'src', 'layouts'), '.astro'),
    ...filesUnder(join(ROOT, 'src', 'pages'), '.astro'),
  ];

  it.each(components.map((file) => relative(ROOT, file)))('%s', (file) => {
    const source = readFileSync(join(ROOT, file), 'utf8');
    const found = file.endsWith('.tsx')
      ? hardcodedTextInTsx(source, file)
      : hardcodedTextInAstro(source);
    expect(found).toEqual([]);
  });
});
