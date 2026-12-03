# Gézi
Gerador estático de papel para escrita chinesa. Specs: docs/specs/gezi-specs.md.

## Regras
- Trabalhe um marco por vez (ver "Plano de execução"). Leia o SPEC antes de codar.
- src/core não importa DOM, Preact, Astro nem pdf-lib.
- Imports de outra pasta de src usam o alias `@/`. O Biome barra `../` e as violações da regra acima.
- Unidades em mm no núcleo; conversão para pt só em src/render/pdf.ts.
- Mudou geometria? Adicione ou atualize teste. Golden só muda com motivo no commit.
- Dependência nova: registre no SPEC-01 com a licença.
- PR de UI: rode /impeccable audit antes de abrir.

## Design
- A referência visual fica em docs/design/. Leia docs/design/README.md antes de mexer em UI.
- Use só as variáveis de docs/design/tokens.css, copiado para src/styles/. Não invente cores ou medidas.
- Implemente as telas de docs/design/screens/ com componentes Preact próprios, sem copiar o HTML.
- Ícones das grades: docs/design/icons/.
- Não edite docs/design/: ela é exportada do Claude Design.
- Divergências conhecidas entre design e spec: ver "Divergências conhecidas do design" no spec. O spec prevalece.

## Comandos
pnpm dev | pnpm test | pnpm test:e2e | pnpm lint | pnpm build
