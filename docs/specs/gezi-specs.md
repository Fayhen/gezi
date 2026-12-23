# Gézi 格子 — specs do gerador gratuito de papel para Hanzi

Nov 27, 2026 · @Diego

## Como usar este documento

São 10 specs (SPEC-00 a SPEC-09) em ordem de execução. Cada marco do Claude Code implementa um ou dois specs e só termina quando os critérios de aceitação deles passam.

- **Nome:** Gézi (格子, "quadriculado"); `gezi` no repositório, no pacote e na URL.
- **Onde guardar:** exporte este doc em Markdown para `docs/specs/gezi-specs.md` no repositório. O `CLAUDE.md` aponta para lá (SPEC-01).
- **Unidades:** tudo em milímetros. Pontos tipográficos (pt) aparecem só dentro do renderizador de PDF, com 1 mm = 72/25,4 pt.
- **Palavras-chave:** DEVE = obrigatório para o marco fechar; PODE = opcional; FASE 2/3 = fora da v1.
- **Idioma:** código, nomes de arquivos e commits em inglês; textos da interface traduzidos (SPEC-05).
- **Ponto de partida real:** a folha de referência (composição 9 mm + guias 田 tracejadas, 21 linhas) vira o teste golden nº 1 do motor (SPEC-08).

## SPEC-00 — Visão, princípios e não-objetivos

Gézi é um gerador gratuito e open source de papel para escrita chinesa. Roda inteiro no navegador, hospedado no GitHub Pages, e entrega PDFs vetoriais com medidas exatas, sem cadastro, sem marca d'água e sem rodapé de marca.

### Problema

Buscar "tian zi ge pdf" leva primeiro a sites com paywall, cadastro por e-mail ou marca d'água. As opções gratuitas costumam ter ao menos uma destas limitações, que o Gézi resolve:

- marca ou QR code impresso em toda folha;
- limite de páginas por download;
- tamanhos de célula e cores fixos;
- impressão pelo HTML do navegador, que exige ligar "gráficos de fundo" e pode alterar a escala.

### Princípios (DEVE)

1. **Sem fricção:** sem conta, sem e-mail, sem limite de páginas, sem marca d'água. O crédito no rodapé começa desligado.
2. **Medida física exata:** 9 mm na configuração = 9 mm no papel impresso a 100%.
3. **Vetorial:** PDF com linhas vetoriais e fontes embutidas em subconjunto, nunca imagem rasterizada.
4. **Tudo no cliente:** nenhum dado sai do navegador; funciona offline depois da primeira visita.
5. **Compartilhável:** qualquer folha cabe num link.
6. **Privacidade:** sem cookies e sem rastreadores de terceiros.
7. **Acessível e multilíngue:** WCAG 2.2 AA; inglês, português (pt-BR) e chinês simplificado na v1.

### Não-objetivos da v1

- Contas, sincronização ou armazenamento em servidor.
- Desenho livre na tela ou reconhecimento de escrita.
- Geração de exercícios com IA.
- Apps nativos (o site vira PWA instalável).

### Como saber que deu certo

- PDF de 10 páginas gerado em menos de 1 s num notebook comum.
- Lighthouse ≥ 95 em desempenho, acessibilidade e SEO nas páginas de modelo.
- Uma folha impressa a 100% mede o que diz: 10 células de 9 mm = 90 mm ± 0,5 mm.

## SPEC-01 — Arquitetura, stack e repositório

Um núcleo em TypeScript puro transforma a configuração numa cena em milímetros. Dois renderizadores finos desenham essa cena: SVG para a pré-visualização e PDF para o download. Astro gera o site estático em volta, e o mesmo núcleo roda no build para gerar os PDFs prontos.

![Arquitetura: núcleo, renderizadores e build](img/architecture.png)

O mesmo `src/core` roda no navegador e no build. Por isso o PDF pronto de cada página de modelo é idêntico ao que o editor gera.

### Stack

| Camada | Escolha | Por quê |
| --- | --- | --- |
| Site e páginas | Astro (saída estática) | Páginas por modelo pré-renderizadas para SEO, rotas por idioma e [ação oficial de deploy no GitHub Pages](https://docs.astro.build/en/guides/deploy/github) |
| Editor interativo | Uma ilha Preact + `@preact/signals` (MIT) | Poucos KB, estado reativo simples, padrões de React que o Claude Code domina |
| Linguagem | TypeScript em modo `strict` | Tipos da configuração e da cena são o contrato entre módulos |
| Checagem de tipos | `@astrojs/check` (MIT) + `@types/node` (MIT) | `astro check` cobre `.astro` e `.ts`; fixa o TypeScript em 6.x enquanto não suportar o 7 |
| Validação | Zod (MIT), pela API `zod/mini` | Um schema só para URL, UI, presets e testes. A API `zod/mini` (tree-shakable) tirou 36% da ilha do editor no M4 (issue #12) |
| PDF | [`@cantoo/pdf-lib`](https://unpkg.com/@cantoo/pdf-lib@2.7.1/README.md) (MIT) + `@cantoo/fontkit` (MIT) | O pdf-lib original está parado; o fork da Cantoo é mantido. Fontkit embute só os glifos usados (essencial para fontes chinesas). O fork 2.x chama a API síncrona do fontkit 2; com o `@pdf-lib/fontkit` (1.x) o corte quebra, então vale o fontkit da própria Cantoo |
| Pinyin (fase 2) | [`pinyin-pro`](https://unpkg.com/pinyin-pro@3.29.5/README.md) (MIT), 3.29.5 | Converte Hanzi em pinyin com tons e trata palavras com mais de uma leitura. Tem 326 KB (142 KB gzip): carrega só por `import()` quando o modo caligrafia é aberto e fica fora de `src/core` e do worker; as leituras chegam ao layout por parâmetro (M5) |
| Fonte modelo (fase 2) | [LXGW WenKai GB](https://github.com/lxgw/LxgwWenKaiGB) (OFL 1.1, com nome reservado) via [`lxgw-wenkai-gb-web`](https://github.com/CMBill/lxgw-wenkai-gb-web) (MIT), peso Regular | Estilo 楷体 (kai), bom como modelo de escrita à mão; licença permite embutir. Segue o 通用规范汉字表, como o `hanzi-writer-data` e o pinyin: a LXGW WenKai desenhava o ponto de 亠 (六 交 文 市 立) como um traço vertical curto, herdado da base japonesa (issue #62). Também cobre raros como 齉. "LXGW" e "霞鹜" são nomes reservados pela OFL: os cortes servidos levam a família `Gezi Model Kai` na tabela `name`, e o corte da interface, `Gezi Kai` (só o copyright fica com o nome original). Desde 2026-06-24 a LXGW permite manter o nome em cortes "só para entrega web" que não sejam fontes instaláveis; os `.ttf` do worker são arquivos instaláveis numa URL pública, e a permissão cita plataformas reconhecidas pelo autor, então o nome trocado continua |
| Ordem dos traços (fase 3) | [`hanzi-writer-data`](https://hanziwriter.org/license.html) (Arphic Public License), 2.0.1 | 9.574 caracteres, um JSON por caractere (32 MB no total, 3,4 KB em média). Derivado do Make Me a Hanzi, a partir das fontes AR PL KaitiM. Copiado literalmente no build (`scripts/build-strokes.mjs`) para `public/data/strokes/`, com o `ARPHICPL.TXT`, e baixado um caractere por vez. Fica fora de `src/` e do bundle. Cópia literal porque a APL trata conversão de formato como modificação (aviso em cada arquivo e redistribuição sob a APL) |
| Testes | Vitest, fast-check (MIT), Playwright, `axe-core` + `@axe-core/playwright` (MPL-2.0, só em dev), `pdfjs-dist` (Apache-2.0) | Unidade, propriedades, ponta a ponta, acessibilidade e leitura dos PDFs gerados |
| Fonte da interface | Source Sans 3 via `@fontsource/source-sans-3` (OFL 1.1, com o nome reservado "Source") | Cobre as vogais com tom do pinyin; servida pelo próprio site, sem Google Fonts. Também é a fonte de interface do PDF. Os woff2 do Fontsource já são cortes do Google Fonts, e as fatias convertidas para sfnt também contam como versões modificadas (OFL-FAQ 2.2 e 2.6): tudo sai renomeado `Gezi Sans` pelo build, os quatro pesos da interface (`src/styles/generated/gezi-sans.css`) e os cortes do PDF (`GeziSans-Regular`) |
| Hanzi da interface | LXGW WenKai GB, a mesma fonte modelo, cortada no build e renomeada `Gezi Kai` | Só os Hanzi dos arquivos de mensagens (botões 方 田 米…, nomes das grades), em `--gz-font-kai`, na mesma forma que a folha ensina (文 方 音 字 宫 com ponto, issue #68). O pacote só traz a fonte fatiada, então sai um woff2 por fatia da GB que tem algum desses Hanzi, com `unicode-range` em `src/styles/generated/gezi-kai.css`: 6 arquivos, 10 KB no total. As fatias da fonte modelo do SPEC-07 continuam sob demanda; servi-las na interface custaria ~400 KB na primeira pintura |
| Fonte CJK da interface do PDF | Noto Sans SC via `@fontsource/noto-sans-sc` (OFL 1.1) | Rótulos 姓名日期班级 e títulos com Hanzi; a Source Sans 3 não tem Hanzi. Fatias servidas pelo site como sfnt (o fontkit não corta a partir de woff2), carregadas sob demanda |
| Corte de fontes no build | `subset-font` (BSD-3-Clause, sobre `harfbuzzjs`, MIT) | Gera em `public/fonts/` os cortes base da fonte de interface (`scripts/build-fonts.mjs`) e, desde o M5, as fatias da fonte modelo (162 desde a issue #62), só com os Han e renomeadas por `scripts/font-names.mjs`: woff2 para a prévia (`'Gezi Model Kai'` com `unicode-range`) e sfnt para o worker, com o catálogo `model.json` e a tabela de cobertura `model-coverage.json` (~32 s a frio, cache por data depois). Também gera `public/fonts/OFL.txt`, com o aviso de copyright tirado de cada fonte servida e a licença inteira (OFL, condição 2), ligado da página de licenças. Todo arquivo de fonte gerado leva a licença nos próprios metadados (nomes 13 e 14 da tabela `name`), para valer também baixado sozinho |
| Lint e formatação | Biome | Uma ferramenta só, rápida. Também barra imports que quebram a regra 1 abaixo e imports com `../` entre pastas de `src` (use o alias `@/`). Hook de pre-commit em `.githooks/`, ligado pelo `prepare` do `pnpm install`, sem dependência |
| Sitemap | `@astrojs/sitemap` (MIT) | `sitemap.xml` com `hreflang` entre os três idiomas (SPEC-09) |
| Imagens no build | `sharp` (Apache-2.0; binários da libvips sob LGPL-3.0), só em `devDependencies` | Converte o SVG do renderizador em PNG (imagens Open Graph e ícones do PWA) em `scripts/build-pdfs.ts`. Nada dele vai para o bundle nem para o site. O `@resvg/resvg-js` é MPL-2.0 e ficou de fora pela regra 5 |
| Scripts em TypeScript | `tsx` (MIT) | Roda `scripts/*.ts` que importam `src/` sem passo de build (PDFs dos goldens; depois `build-pdfs.ts`) |
| Versões e notas | [`release-please-action`](https://github.com/googleapis/release-please-action) (Apache-2.0), em `.github/workflows/release.yml` | Lê os Conventional Commits da `main`, mantém aberto um PR de versão com o `CHANGELOG.md` e, no merge dele, cria a tag `vX.Y.Z` e a Release no GitHub. Roda só na CI, fora do `package.json` (issue #51) |
| Runtime | Node 24 LTS + pnpm, fixados em `.tool-versions` (asdf) | Mesmo Node que a ação do Astro usa por padrão |
| Revisão de UI | [Impeccable](https://impeccable.style) (Apache-2.0), skill 4.13.7 versionada em `.claude/skills/impeccable/` e `.claude/agents/`, instalada por `npx impeccable install --providers=claude --scope=project` | Comandos de auditoria e polimento de interface antes de cada PR de UI. Fica no repositório, e não como plugin, porque o Claude Code guarda a instalação de plugins por diretório de configuração: com dois perfis, o plugin não carregava em um deles. A versão é a do commit. Os hooks do detector ficam em `.claude/settings.json`, e o motor nativo é baixado para `~/.impeccable/` na primeira execução. Atualizar em commit próprio, com `npx impeccable update --providers=claude --scope=project --no-hooks` |

### Regras de arquitetura (DEVE)

1. `src/core` não importa DOM, Preact, Astro nem a biblioteca de PDF. Roda igual no navegador, no Node e nos testes.
2. Geometria só existe no núcleo. Renderizadores convertem unidades e desenham; não decidem posições.
3. A cena é determinística: mesma configuração, mesma cena, com coordenadas arredondadas a 0,001 mm.
4. Geração de PDF roda num Web Worker para não travar a interface.
5. Toda dependência nova entra nesta tabela com sua licença. Aceitas: MIT, Apache-2.0, BSD, ISC, OFL (fontes). Arphic só para os dados de traços. MPL-2.0 só em `devDependencies` de teste que nunca entram no bundle (axe-core).

### Estrutura do repositório

```text
gezi/
├─ .tool-versions            # nodejs 24.x, pnpm
├─ CLAUDE.md
├─ docs/specs/gezi-specs.md  # este documento
├─ docs/design/              # export do Claude Design: tokens, telas, ícones (só referência)
├─ src/
│  ├─ core/                   # TS puro, sem DOM
│  │  ├─ config/              # schema, padrões, migrações, codec de URL
│  │  ├─ layout/              # paginação, grades, guias, tracejado
│  │  ├─ scene/               # tipos da cena (mm)
│  │  └─ presets/             # catálogo (SPEC-06)
│  ├─ render/
│  │  ├─ svg.ts
│  │  └─ pdf.ts               # + pdf.worker.ts
│  ├─ ui/                     # ilha Preact do editor
│  ├─ i18n/                   # en, pt-BR, zh-Hans
│  └─ pages/                  # rotas Astro
├─ scripts/build-pdfs.ts      # PDFs prontos e imagens OG no build
├─ tests/{unit,golden,e2e}/
└─ public/{fonts,data}/
```

### Conteúdo mínimo do CLAUDE.md

```markdown
# Gézi
Gerador estático de papel para escrita chinesa. Specs: docs/specs/gezi-specs.md.

## Regras
- Trabalhe um marco por vez (ver "Plano de execução"). Leia o SPEC antes de codar.
- src/core não importa DOM, Preact, Astro nem pdf-lib.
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
```

## SPEC-02 — Modelo de configuração

Uma única estrutura, `SheetConfig`, descreve a folha inteira em milímetros. Interface, URL, presets e testes leem e escrevem só ela, validada por um schema Zod.

### Schema (v1)

```ts
type Mm = number;                       // milímetros
type Stroke = { color: `#${string}`; width: Mm };
type GridKind = 'fang' | 'tian' | 'mi' | 'jing' | 'huigong' | 'mihuigong' | 'none';

type SheetConfig = {
  v: 1;                                 // versão do schema (migrações)
  page: {
    size: 'A4' | 'Letter' | 'A5' | 'B5';
    orientation: 'portrait' | 'landscape';
    margins: { top: Mm; right: Mm; bottom: Mm; left: Mm };
  };
  grid: {
    kind: GridKind;                     // 'none' = só linhas de pinyin
    cell: Mm;                           // lado da célula, 6–30
    cols: number | 'auto';
    rows: number | 'auto';
    colGap: Mm;                         // 0 = células coladas
    rowGap: Mm;                         // 0 = grade contínua; > 0 = linhas soltas (composição)
    fit: 'exact' | 'fill-width';        // fill-width recalcula cell para ocupar a largura
    vAlign: 'top' | 'center';
    innerRatio: number;                 // 回宫格: lado do quadrado interno / lado da célula (padrão 0,5)
  };
  pinyin: { enabled: boolean; height: Mm; gapToGrid: Mm };   // faixa 四线三格 acima de cada linha
  style: {
    outline: Stroke;                    // contorno da linha ou da grade
    divider: Stroke;                    // divisórias entre células
    guide: Stroke & { pattern: 'dashed' | 'dotted' | 'solid'; dashTarget: Mm };
    pinyinLine: Stroke;
  };
  header: { enabled: boolean; fields: Array<'name' | 'date' | 'class'>; title: string; labels: 'zh' | 'ui' | 'both' };
  counter: { enabled: boolean; every: number };   // a cada 100 caracteres, ou every = cols ("a cada linha")
  ruler: boolean;                       // régua de 50 mm na margem para conferir a escala
  pages: number;                        // 1–50
  trace?: TraceConfig;                  // FASE 2 (SPEC-07)
};
```

### Validação

| Campo | Faixa aceita | Fora da faixa |
| --- | --- | --- |
| `grid.cell` | 6–30 mm | Erro: bloqueia o download |
| Espessuras | 0,05–1,0 mm | Erro |
| Margens | 0–50 mm | Abaixo de 5 mm: aviso "pode cortar na impressão" |
| `cols` / `rows` fixos | Precisam caber na área útil | Aviso + reduz ao máximo que cabe |
| `innerRatio` | 0,3–0,8 | Erro |
| `pinyin.height` | 3–15 mm (0,5 × célula, para células de 6 a 30 mm) | Erro |
| `style.guide.dashTarget` | 0,3–5 mm | Erro |
| `pages` | 1–50 | Erro |
| Cores | `#RRGGBB` | Erro |

Avisos não bloqueiam o download; erros bloqueiam e apontam o campo.

### URL e armazenamento

- A URL guarda só a diferença em relação ao preset, com chaves curtas e legíveis: `?m=composition-400&g=tian&rows=21`.
- Chaves curtas, na ordem do codec (`src/core/config/url.ts`):

  | Chave | Campo | Chave | Campo |
  | --- | --- | --- | --- |
  | `m` | preset de base | `oc` / `ow` | `style.outline` (cor sem `#` / espessura) |
  | `size` / `orient` | `page.size` / `page.orientation` | `dc` / `dw` | `style.divider` |
  | `mt` `mr` `mb` `ml` | `page.margins` | `gc` / `gw` | `style.guide` |
  | `g` | `grid.kind` | `gp` / `gd` | `style.guide.pattern` / `dashTarget` |
  | `cell` | `grid.cell` | `pc` / `pw` | `style.pinyinLine` |
  | `cols` / `rows` | `grid.cols` / `grid.rows` (número ou `auto`) | `hd` / `hf` | `header.enabled` (`1`/`0`) / `header.fields` (lista com vírgula) |
  | `cgap` / `rgap` | `grid.colGap` / `grid.rowGap` | `ht` / `hl` | `header.title` / `header.labels` |
  | `fit` / `valign` / `inner` | `grid.fit` / `vAlign` / `innerRatio` | `ct` / `ce` | `counter.enabled` / `counter.every` |
  | `py` / `pyh` / `pyg` | `pinyin.enabled` / `height` / `gapToGrid` | `ruler` / `pages` | `ruler` / `pages` |

- `v=1` entra na URL. Uma função `migrate()` converte versões antigas, para links compartilhados nunca quebrarem.
- Decodificar uma URL inválida nunca quebra a página: os campos ruins voltam ao padrão e aparece um aviso.
- `localStorage` guarda a última folha e os "Meus modelos" do usuário. Todo acesso fica em `try/catch`, porque pode falhar em modo privado.
- Exportar e importar a configuração como JSON (opção avançada).

### Critérios de aceitação

- [ ] Ida e volta `config → URL → config` idêntica para todos os presets e para 1.000 configs aleatórias (fast-check).
- [ ] URL de preset sem alterações tem no máximo 40 caracteres de query.
- [ ] Config inválida gera erros com o caminho do campo, prontos para a UI exibir.

## SPEC-03 — Motor de layout e tipos de grade

`layout(config): Scene` é uma função pura que transforma a configuração em páginas de primitivas em milímetros, com origem no canto superior esquerdo. É o único lugar do código que decide geometria.

### Cena

```ts
type Scene = { pages: Page[]; summary: Summary; warnings: Warning[] };
type Page  = { width: Mm; height: Mm; items: Item[] };
type Item =
  | { t: 'line'; x1: Mm; y1: Mm; x2: Mm; y2: Mm; style: StyleKey; dash?: [on: Mm, off: Mm] }
  | { t: 'rect'; x: Mm; y: Mm; w: Mm; h: Mm; style: StyleKey }
  | { t: 'text'; x: Mm; y: Mm; text: string; size: Mm; color: string; anchor: 'start' | 'middle' | 'end'; font: 'ui' | 'kai' };
type StyleKey = 'outline' | 'divider' | 'guide' | 'pinyinLine';
type Summary = { cols: number; rows: number; cellsPerPage: number; cell: Mm; pages: number };
```

Ordem de desenho, de baixo para cima: guias → linhas de pinyin → divisórias → contornos → textos. Assim as linhas sólidas ficam por cima do tracejado, como na folha de referência.

### Algoritmo da página

1. **Área útil** = página − margens − cabeçalho (12 mm, se ligado).
2. **Colunas:** com `cols: 'auto'`, `cols = floor((W + colGap) / (cell + colGap))`. Com `fit: 'fill-width'`, a célula é recalculada para as colunas ocuparem a largura toda.
3. **Altura de cada linha** = `cell` + (pinyin ligado ? `pinyin.height + pinyin.gapToGrid` : 0).
4. **Linhas:** com `rows: 'auto'`, `rows = floor((H + rowGap) / (alturaDaLinha + rowGap))`.
5. **Posição:** o bloco fica centrado na horizontal. Na vertical, fica no topo da área útil ou centrado (`vAlign`).
6. **Bordas:**
   - `rowGap = 0`: grade contínua. Um contorno em volta do bloco todo; divisórias horizontais e verticais por dentro.
   - `rowGap > 0`: cada linha tem seu próprio contorno, como no papel de composição.
   - `colGap > 0`: cada célula tem seu próprio contorno.
7. **Páginas:** a mesma página se repete `pages` vezes. O modo caligrafia (SPEC-07) preenche as páginas em sequência.

### Tipos de grade

| `kind` | Nome | Guias dentro de cada célula |
| --- | --- | --- |
| `fang` | 方格 fānggé, quadrado simples | Nenhuma |
| `tian` | 田字格 tiánzìgé, "campo" | Uma horizontal e uma vertical pelo centro |
| `mi` | 米字格 mǐzìgé, "arroz" | As de 田 mais as duas diagonais |
| `jing` | 井字格 jǐngzìgé / 九宫格 | Duas horizontais e duas verticais, em 1/3 e 2/3 |
| `huigong` | 回宫格 huígōnggé | Quadrado interno centrado, lado = `innerRatio × cell` |
| `mihuigong` | 米字回宫格 mǐzì huígōnggé (na UI compacta, 米回格 mǐhuígé) | As de 米 mais o quadrado interno |
| `none` | 四线三格 sì xiàn sān gé (só pinyin) | Sem células; só as faixas de quatro linhas |

FASE 2 PODE trazer grades com guia oval e com marca só no centro.

### Tracejado simétrico

Cada guia é desenhada célula por célula, nunca como uma linha corrida pela fileira inteira. O traço é ajustado para caber um número ímpar de segmentos. Assim há um traço encostando em cada borda e um cruzando o centro da célula:

```latex
k = \text{ímpar mais próximo de } \frac{L}{d_0}\ (k \ge 3), \qquad \text{traço} = \text{espaço} = \frac{L}{k}
```

Na fórmula, L é o comprimento da guia e d₀ = `dashTarget`. O padrão de 1,07 mm foi medido num 田字格 de 16 mm de referência. Exemplos: célula de 9 mm → k = 9, traço de 1,000 mm; 16 mm → k = 15, 1,067 mm; 20 mm → k = 19, 1,053 mm. As diagonais do 米 usam L = cell × √2. O pontilhado usa traço zero (`dash = [0, espaço]`) com ponta redonda e um número **par** de intervalos (mínimo 2), para haver um ponto em cada borda e um no centro: célula de 9 mm → 8 intervalos de 1,125 mm, 9 pontos. O renderizador escolhe a ponta pelo `style.guide.pattern`: redonda no pontilhado, reta no tracejado e no sólido.

### Pinyin, cabeçalho e contador

- **Faixa de pinyin (四线三格):** quatro linhas igualmente espaçadas, com altura padrão de 0,5 × `cell`, acima de cada linha de células. A 1ª e a 4ª são tracejadas no estilo `guide`, com o tracejado simétrico (célula a célula; na grade `none`, pela largura toda). A 2ª e a 3ª, que limitam a zona do meio, onde fica a maior parte das letras, são sólidas no estilo `pinyinLine` (padrão: cor do contorno, 0,25 mm). A folha só de pinyin (`none`) e a faixa acima do 拼音田字格 seguem o mesmo estilo.
- **Cabeçalho:** faixa de 12 mm com campos sublinhados (姓名 Nome, 日期 Data, 班级 Turma) e título opcional. `labels` escolhe rótulos em chinês, no idioma da interface ou nos dois. Linha de base a 8 mm do topo da faixa; título de 5 mm à esquerda, ocupando 1/3 da largura; rótulos de 3,5 mm, cada campo com o sublinhado no estilo `divider` sobre a linha de base, 1 mm depois do rótulo, e 3 mm entre campos. Os rótulos no idioma da interface entram por parâmetro (`layout(config, { headerLabels })`), para o núcleo não depender de i18n.
- **Contador:** texto cinza #6B6B6B de 1,9 mm, alinhado à direita da linha, com a linha de base 1,94 mm abaixo dela, nas linhas em que o total acumulado de células é múltiplo de `every`. Só aparece com `rowGap` ≥ 2,5 mm. A interface oferece dois modos: "a cada 100 quadrados" e "a cada linha" (`every = cols`, total acumulado no fim de cada linha: 20, 40, 60…). Com "a cada 100", só valem valores de `every` múltiplos de `cols`. O contador pode ocupar a margem inferior (é o caso do "420" na 21ª linha no modo "a cada linha"); só é omitido se sair da página (aviso `counter-outside-page`) ou cruzar a régua de conferência (aviso `counter-overlaps-ruler`; a régua tem prioridade). O total recomeça a cada página, porque as páginas repetidas são idênticas.
- **Régua:** com `ruler` ligado, uma linha de 50 mm com marcas a cada 10 mm na margem inferior, para o usuário conferir a escala da impressão. Começa na margem esquerda, na metade da altura da margem inferior; marcas de 2 mm no estilo `divider`; rótulo "50 mm" de 1,9 mm, 1,5 mm à direita da linha. Margem inferior abaixo de 4 mm gera aviso.

### Critérios de aceitação

- [ ] Nenhum item fica fora da área útil (exceto a régua e o contador, que podem ocupar a margem inferior sem sair da página) e nenhuma célula se sobrepõe, para qualquer config válida (teste de propriedades).
- [ ] O preset da folha de referência reproduz a geometria do golden nº 1 (SPEC-08) com tolerância de 0,01 mm.
- [ ] Toda guia tracejada tem número ímpar de segmentos e é simétrica em relação ao centro da célula.
- [ ] `layout()` de uma página A4 com células de 9 mm roda em menos de 5 ms.

## SPEC-04 — Renderização: pré-visualização SVG e PDF vetorial

Dois renderizadores consomem a mesma `Scene`: SVG para a pré-visualização ao vivo e PDF vetorial para baixar e imprimir. Nenhum dos dois calcula geometria, então o que aparece na tela é o que sai no papel.

### SVG (pré-visualização)

- `viewBox` em milímetros (`0 0 210 297` no A4 retrato). O zoom é só CSS.
- Primitivas do mesmo estilo viram um único `<path>`. Uma página de células de 9 mm fica com menos de 10 elementos no DOM, em vez de milhares.
- Mostra a página 1 em tamanho grande e as demais como miniaturas sob demanda.
- Re-renderização depois de mudar um controle: menos de 16 ms numa página A4.
- O preview tem texto alternativo com o resumo, por exemplo "A4, 田字格 9 mm, 20 × 21 = 420 células".

### PDF (download)

- **Tamanho exato:** A4 = 595,276 × 841,890 pt; Letter = 612 × 792 pt. PDFs gerados pelo Chromium costumam sair com 595,92 × 842,88 pt; os nossos não podem ter esse desvio.
- **Conversão:** mm × 72/25,4 e inversão do eixo Y, só aqui.
- **Tracejado nativo:** usa o operador de tracejado do PDF, com pontas retas e cantos em esquina. Nunca desenhar o tracejado como retângulos preenchidos, que multiplicam o tamanho do arquivo (um 田字格 de 16 mm chega a 2.640 deles).
- **Fontes:**
  - Uma fonte de interface pequena (OFL), pré-cortada no build com latim básico, Latin-1, a pontuação comum (– — ‘ ’ “ ” …), as vogais com tom do pinyin (ā á ǎ à, ē é ě è, ī í ǐ ì, ō ó ǒ ò, ū ú ǔ ù, ǖ ǘ ǚ ǜ ü, maiúsculas e minúsculas) e os rótulos fixos 姓名日期班级. Carrega com o app.
  - O nome PostScript embutido é o da família no peso usado (`GeziSans-Regular`, o corte renomeado da Source Sans 3, e `NotoSansSC-Regular`), com o prefixo de subconjunto.
  - Títulos com outros caracteres chineses carregam a fonte completa sob demanda e embutem só os glifos usados.
- **Arquivo pequeno:** páginas iguais PODEM reutilizar o mesmo conteúdo (Form XObject). Meta: 1 página ≤ 80 KB; 50 páginas ≤ 400 KB.
- **Metadados:** título descritivo ("田字格 9 mm — A4"), `Creator: Gézi`. Nada de propaganda dentro do arquivo.
- **Nome do arquivo:** `gezi-{grade}-{célula}mm-{formato}-{linhas}x{colunas}.pdf`, como `gezi-tian-9mm-a4-21x20.pdf`. A orientação só entra em paisagem, depois do formato: `gezi-tian-9mm-a4-landscape-14x29.pdf`. A folha só de pinyin: `gezi-pinyin-lines-a4-24lines.pdf`.
- **Worker:** a geração roda num Web Worker. Acima de 300 ms, o botão mostra progresso.
- **Tamanho do worker:** até 660 KB (215 KB gzip), conferido por `pnpm check:bundle` na CI. Medido no M3 em 626 KB (204 KB gzip), depois de trocar por stubs os recursos do pdf-lib e do fontkit que o Gézi não usa (SVG, XFA, cores por nome, WOFF2, as 14 fontes padrão). Subir o limite só com motivo no commit.

### Imprimir

- O botão Imprimir abre o PDF no visualizador do navegador, nunca imprime o HTML. Isso evita o problema de escala e a necessidade de ligar "gráficos de fundo".
- Ao lado do download aparece uma dica curta: imprimir em "Tamanho real" ou "100%", nunca "Ajustar à página".

### Critérios de aceitação

- [ ] Todo PDF gerado tem o tamanho de página exato do formato escolhido.
- [ ] As coordenadas lidas do PDF com `pdfjs-dist` batem com a cena com tolerância de 0,01 mm.
- [ ] O PDF só tem vetores e fontes em subconjunto; nenhuma imagem raster.
- [ ] Preview e PDF da mesma config dão a mesma contagem de linhas e células.
- [ ] Impresso a 100% numa impressora comum, 10 células medem o esperado ± 0,5 mm (teste manual, SPEC-08).

## SPEC-05 — Interface do editor

O editor é uma tela só: controles de um lado, a folha em proporção real do outro e o botão "Baixar PDF" sempre visível. Quem chega pela busca baixa o modelo pronto com um clique; quem quer ajustar encontra tudo sem trocar de página.

### Estrutura

- **Desktop (≥ 1024 px):** cabeçalho fino (nome, idioma, tema, link do GitHub); painel de controles de 360 px à esquerda; pré-visualização ocupando o resto; barra de ações fixa embaixo do preview com Baixar PDF, Imprimir, Copiar link e o resumo.
- **Celular (< 1024 px):** preview no topo; controles numa gaveta inferior com abas; Baixar PDF fixo no rodapé.
- **Réguas da prévia:** réguas em mm ou polegadas nas bordas da pré-visualização, com a faixa das margens destacada. Só na tela, nunca no PDF; são estado da interface e não entram na `SheetConfig` nem na URL. Não confundir com a régua de conferência (`ruler`), que é impressa. A densidade de marcas e números segue a escala da prévia (px por mm), para os números nunca se sobreporem; o tamanho do texto não muda. Começam desligadas no layout de gaveta (< 1024 px) e ligadas no desktop, até o usuário escolher.
- **Resumo vivo:** uma linha sempre visível, por exemplo "A4 · 田字格 9 mm · 20 × 21 = 420 quadrados · 1 página".

### Grupos de controles, em ordem

1. **Modelo:** galeria de miniaturas dos presets (SPEC-06), desenhadas pelo próprio renderizador SVG.
2. **Grade:** tipo (sete botões com ícone de cada grade e o Hanzi 方 田 米 井 / 回 米回 四线); tamanho da célula (controle deslizante + campo em mm + atalhos 9/12/16/20); colunas e linhas (auto ou número); espaço entre linhas e entre colunas; ajuste à largura; alinhamento vertical; quadrado interno (só 回 e 米回).
3. **Linhas e cores:** paleta pronta (Vermelho, Verde, Preto, Azul) + cor livre; espessura de contorno, divisória e guia; estilo da guia (tracejada, pontilhada, sólida).
4. **Pinyin:** ligar/desligar e altura da faixa.
5. **Cabeçalho:** campos, título e idioma dos rótulos (chinês, idioma da interface ou os dois).
6. **Página:** formato (A4, Letter, A5, B5), orientação, margens, número de páginas, contador, régua de conferência.
7. **Avançado** (recolhido): restaurar padrão, salvar em "Meus modelos", exportar e importar JSON.

### Comportamento

- Cada mudança atualiza o preview na hora e a URL via `history.replaceState`.
- Avisos aparecem ao lado do controle que os causou, nunca em modal.
- Copiar link mostra uma confirmação discreta de 2 s.
- Escolher um modelo substitui a folha inteira. Se a folha anterior tinha ajustes, a seção Modelo mostra um aviso com "Desfazer" até a próxima edição, sem prazo para sumir (WCAG 2.2.1). Um link com query que substitui a última folha salva oferece, do mesmo jeito, recuperá-la; no celular, a aba Modelo abre para mostrar o aviso. "Restaurar padrão" não oferece desfazer.
- Cada tipo de grade tem uma dica com Hanzi, pinyin e uma frase sobre para que serve. Na UI compacta (botão, cartão da galeria) o 米字回宫格 aparece como 米回格; o nome completo fica na dica, no rótulo acessível, no título do PDF e na página de modelo.
- `localStorage` guarda a última folha: a query da URL tem prioridade; sem query, abre a última folha; "Restaurar padrão" apaga essa memória.
- Sem anúncios, sem pop-ups, sem pedido de e-mail. Um link "Apoie" discreto no rodapé é aceitável.

### Idiomas

- v1 com inglês, português (pt-BR) e chinês simplificado, em rotas próprias (`/en/`, `/pt-br/`, `/zh/`). O editor é a página inicial de cada idioma.
- A raiz detecta o idioma do navegador uma única vez e redireciona (escolha salva > `navigator.languages` > inglês; sem JavaScript, inglês); a escolha manual fica salva.
- Textos em arquivos de mensagens; nenhum texto fixo em componente.

### Acessibilidade (DEVE)

- WCAG 2.2 AA: contraste, foco visível, alvos de toque ≥ 44 px, tudo operável por teclado. No celular, a barra de ações nunca esconde o controle em foco na gaveta (2.4.11): o que cabe acima dela aparece inteiro.
- Todo controle tem rótulo; campos numéricos dizem a unidade ("milímetros").
- Respeita `prefers-reduced-motion` e `prefers-color-scheme` (tema escuro na interface; a folha continua branca).

### Critérios de aceitação

- [ ] Da página inicial ao PDF baixado: 1 clique com o modelo padrão.
- [ ] Trocar tipo, célula ou cor reflete no preview em menos de 100 ms.
- [ ] Zero violações sérias ou críticas do axe-core nas três línguas.
- [ ] Fluxo completo funciona só com teclado.
- [ ] `/impeccable audit` sem pendências de prioridade alta antes do merge.

## SPEC-06 — Catálogo de modelos prontos

A v1 sai com 15 presets, cada um em A4 e Letter e em quatro estilos de cor. Cada preset é só uma `SheetConfig` parcial em `src/core/presets/`; também vira uma página própria e um PDF pronto (SPEC-09).

### Presets da v1

| id | Nome | Grade | Célula | Espaço entre linhas | Pinyin | Observação |
| --- | --- | --- | --- | --- | --- | --- |
| `tian-20` | 田字格 20 mm | tian | 20 mm | 0 | Não | Iniciantes e crianças |
| `tian-16` | 田字格 16 mm | tian | 16 mm | 0 | Não | Golden nº 2: `rows: 15`, `vAlign: center`; 11 × 15 células, bloco de 176 × 240 mm centrado |
| `tian-12` | 田字格 12 mm | tian | 12 mm | 0 | Não |  |
| `mi-20` | 米字格 20 mm | mi | 20 mm | 0 | Não |  |
| `mi-16` | 米字格 16 mm | mi | 16 mm | 0 | Não |  |
| `fang-16` | 方格 16 mm | fang | 16 mm | 0 | Não |  |
| `fang-12` | 方格 12 mm | fang | 12 mm | 0 | Não |  |
| `jing-16` | 井字格 16 mm | jing | 16 mm | 0 | Não |  |
| `huigong-16` | 回宫格 16 mm | huigong | 16 mm | 0 | Não | `innerRatio` 0,5 |
| `mihuigong-20` | 米字回宫格 20 mm | mihuigong | 20 mm | 0 | Não |  |
| `pinyin-tian-20` | 拼音田字格 20 mm | tian | 20 mm | 4 mm | Sim |  |
| `pinyin-tian-16` | 拼音田字格 16 mm | tian | 16 mm | 3 mm | Sim |  |
| `pinyin-lines` | 四线三格 | none | — | 6 mm | Sim | Só treino de pinyin |
| `composition-400` | 作文纸 400 | fang | 9 mm | 3,684 mm | Não | 20 × 20, contador a cada 100 |
| `composition-420-tian` | 作文纸 420 com 田 | tian | 9 mm | 3,684 mm | Não | A folha de referência: 20 × 21, golden nº 1 |

Nos dois presets de composição em A4, as margens são 15 mm nas laterais, 14,266 mm no topo e 20,053 mm na base, iguais à folha de referência. No Letter, as linhas e colunas são calculadas pelo motor; as 20 linhas fixas do `composition-400` não cabem e o motor reduz para 19, com o aviso `rows-reduced`.

### Estilos de cor

Espessuras iguais em todos os estilos, medidas nos PDFs de referência: contorno 0,45 mm, divisória 0,25 mm, guia 0,20 mm.

| Estilo | Contorno e divisórias | Guias |
| --- | --- | --- |
| Vermelho (padrão) | #D23F31 | #E89A92 |
| Verde | #2E7D4F | #9CC7AC |
| Preto (economiza tinta) | #2B2B2B | #A6A6A6 |
| Azul | #2F5FA7 | #9DB5DC |

Os valores vêm de `docs/design/tokens.css` (`--gz-style-*`). Conferir Verde, Preto e Azul impressos antes do lançamento.

### Critérios de aceitação

- [ ] Todos os presets passam na validação do schema nos dois formatos de papel.
- [ ] Cada preset tem miniatura gerada pelo renderizador, nunca imagem desenhada à mão.
- [ ] Adicionar um preset novo exige só um arquivo em `src/core/presets/` (mais a linha que o registra em `index.ts`) e as traduções do nome. Galeria, páginas, PDFs, sitemap e miniaturas saem da lista de presets; um teste falha se um arquivo não estiver registrado ou traduzido.

## SPEC-07 — Folhas de caligrafia com caracteres e pinyin (FASE 2)

Na fase 2, a pessoa digita caracteres e recebe linhas prontas para treinar: o modelo em preto, cópias em cinza claro para traçar por cima e células vazias para escrever sozinha. O pinyin vem automático e pode ser editado.

### Configuração

```ts
type TraceConfig = {
  text: string;                    // caracteres digitados, simplificados ou tradicionais
  rowsPerChar: number;             // 1 até as linhas da página
  traceCopies: number;             // cópias cinza depois do modelo, 0 até colunas − 1; 0 = linha toda cinza
  traceOpacity: number;            // 0,15–0,40 (padrão 0,25)
  pinyin: 'auto' | 'off';
  pinyinOverrides: Record<number, string>;  // índice do caractere → pinyin corrigido
  dedupe: boolean;                 // ignora repetidos
  strokeOrder?: boolean;           // FASE 3; ausente = false (M6)
};
```

### Regras

- **Linha:** `[modelo] [cópias cinza × traceCopies] [vazias até o fim]`. Caracteres não chineses são ignorados, com aviso.
- **Fonte modelo:** LXGW WenKai GB (OFL 1.1), na forma padrão continental do 通用规范汉字表, a mesma dos dados da ordem dos traços e do pinyin. Servida como `Gezi Model Kai`, para nunca ser confundida com a fonte original (ver SPEC-01: a permissão da LXGW para cortes web não cobre os `.ttf` instaláveis do worker). O arquivo é grande, então só carrega quando o modo caligrafia é aberto. O service worker guarda em cache e o PDF embute só os glifos usados.
- **Tamanho do glifo:** 85% da célula, centrado pelo corpo da fonte. Conferir visualmente com 一, 口, 鹰 e 的.
- **Pinyin automático:** `pinyin-pro` com marcas de tom, desenhado na faixa 四线三格 sobre o modelo. Palavras com mais de uma leitura (着, 行, 了) mostram a opção escolhida e deixam trocar com um clique.
- **Fonte do pinyin:** precisa ter ǖ ǘ ǚ ǜ; teste automático verifica esses glifos.
- **Paginação:** os caracteres preenchem as linhas em ordem; um caractere nunca é partido entre páginas.
- **Limites de cópias e linhas:** saem da grade, não de um teto fixo. As cópias vão até `colunas − 1` (a primeira célula é do modelo) e as linhas por caractere até as linhas da página. Os controles acompanham a grade. O valor salvo não muda quando a grade encolhe: o layout reduz o que não cabe e avisa (`trace-copies-reduced`, `trace-rows-per-char-reduced`; numa grade de uma coluna, `trace-no-room-for-copies`), e o valor volta a valer se a grade crescer. Acima do limite, o botão de diminuir leva direto ao máximo e diz isso no nome acessível. O schema só barra o que nenhuma grade comporta: 49 células, o lado maior do A4 com a célula mínima de 6 mm e margens zero.
- **Preencher a página:** o botão, depois de "Cópias em cinza", põe `traceCopies` em `colunas − 1` e `rowsPerChar` nas linhas da página. Um caractere ocupa a página inteira; N caracteres dão N páginas, porque um caractere nunca é partido (até o limite de 50 páginas, com o aviso `trace-text-truncated`). É uma ação, não um modo: se a grade mudar depois, os valores ficam como estão e valem os limites acima. Numa grade de uma coluna, `colunas − 1` é 0, que vale "linha toda": se a grade ganhar colunas, as linhas continuam cheias. Com a página já cheia, o botão fica com `aria-disabled` e mantém o foco; com um campo fora do limite ele continua disponível, porque a prévia ainda mostra a última folha válida.
- **Listas prontas** (PODE): atalhos como "números 1–10" e "20 caracteres para começar", com a fonte de cada lista citada.

### Ordem dos traços (FASE 3)

- Dados de `hanzi-writer-data`, empacotados no site em vez de buscados num CDN, para funcionar offline e não vazar o que a pessoa está estudando.
- Os dados têm licença Arphic Public License, diferente do código. Ficam em `public/data/strokes/` com o `ARPHICPL.TXT` e o crédito na página de licenças.
- Todo arquivo do repositório que embute contornos desses dados leva o `ARPHICPL.TXT` inalterado na mesma pasta (APL §1). Vale para os exports do Claude Design: as folhas de exemplo em `docs/design/assets/sheets/` têm o `ARPHICPL.TXT` ao lado, e cada export novo que traga traços precisa dele antes do commit. É uma das duas exceções à regra de não editar `docs/design/`; a outra é deixar de fora fontes com nome reservado pela OFL (como a `lxgw-wenkai-gb-qi.woff2` do M6).
- Desenho: sequência de mini-quadros na faixa 四线三格 acima de cada linha de um caractere, cada um acrescentando um traço. Os traços anteriores ficam no cinza das cópias (`traceGray`) e o traço novo na cor do contorno do estilo, para funcionar nos quatro estilos sem cor nova. É o padrão observado em geradores existentes: faixa acima da fileira, à direita do modelo, quadros de cerca de meia célula.
- Geometria: lado do quadro = altura da faixa; o primeiro começa na borda esquerda da célula 1 (a faixa da célula 0 fica com o pinyin, ligado ou não), com espaço de 0,1 × lado entre quadros, até o fim da linha. A caixa de 1024 unidades dos dados ocupa 0,9 × o quadro, centrada (design do M6: o caractere fica legível em quadros de 8 mm). As cópias e as células vazias não mudam.
- Quadro: contorno fino na cor e na espessura da divisória do estilo, sem cruz interna. Sob os quadros, da célula 1 ao fim da linha, as linhas do 四线三格 não aparecem: o overlay pinta o papel por cima, porque o papel é o mesmo em todas as páginas. Linhas sem caractere ficam com a faixa inteira.
- Número do traço acima de cada quadro, fora da faixa: 2,2 mm, na cor do contorno do estilo, com a linha de base 0,8 mm acima da faixa. Só sai se o espaço acima da faixa comportar 3 mm (espaço entre linhas, ou a margem na 1ª linha); sem espaço, os quadros saem sem número e sem aviso.
- Muitos traços: a sequência continua na faixa das outras linhas do mesmo caractere (`rowsPerChar` > 1), com a numeração seguindo. Se ainda não couber, os primeiros quadros continuam com um traço novo cada e só os últimos juntam um traço a mais, com o intervalo no número ("19–20"). Se nem dois por quadro bastarem, todos os quadros juntam traços, os maiores no fim. O aviso `trace-stroke-order-sampled` fala do caractere com mais traços e oferece as linhas por caractere que mostram um traço por quadro, quando a grade tem essas linhas.
- Faixa baixa: o quadro segue a altura da faixa, não a célula, então o `trace-small-cell` não fala dele. Com a faixa abaixo de 6 mm (caractere do quadro abaixo de 5,4 mm, cerca de 15 pt, onde os traços de caracteres longos se misturam), os quadros saem mesmo assim, com o aviso `trace-stroke-order-small-frame` e a ação "Usar faixa de 6 mm".
- Sem faixa de pinyin, nada é desenhado (aviso `trace-stroke-order-needs-band`, com a ação "Ligar a faixa de pinyin"); numa grade de uma coluna também não (aviso `trace-stroke-order-no-room`, com "Ajustar colunas"; o switch fica desabilitado enquanto desligado).
- Painel: switch "Ordem dos traços" na seção Caracteres, depois de "Pinyin automático", com a ajuda "Um quadro por traço na faixa de pinyin" e uma amostra decorativa. Mostra um aviso por vez, nesta ordem: sem faixa, sem colunas, offline (erro, com "Tentar de novo"), faixa baixa, sequência resumida, caracteres sem dados. Com o pinyin automático também ligado, a faixa desligada gera uma mensagem só, sob "Pinyin automático", que fala do pinyin e da ordem dos traços e descreve os dois switches.
- Caractere sem dados: o modelo sai igual, sem a sequência, com o aviso `trace-missing-strokes`, que lista os caracteres. O índice `public/data/strokes/index.json`, gerado no build, separa "sem dados" de "não baixou" (offline antes do primeiro uso: aviso `trace-strokes-unavailable`, e a próxima edição tenta de novo).
- Os dados seguem a ordem dos traços continental e cobrem simplificados e boa parte dos tradicionais. O traçado vem de uma Kaiti da Arphic e difere um pouco do modelo em LXGW WenKai GB, mas a forma dos componentes é a mesma (亠 com ponto, issue #62).
- `strokeOrder` vai no fragmento como `so=1`, só quando ligado. Links e JSON anteriores ao M6 não mudam: não há migração, e o `v` continua 1.

#### Critérios de aceitação da ordem dos traços (M6)

- [ ] Com `strokeOrder`, cada modelo ganha um mini-quadro por traço na faixa, com as cores acima; "你好" em `pinyin-tian-16` dá 7 + 6 quadros (teste de unidade e golden de cena).
- [ ] Os quadros ficam dentro da faixa e da linha e não se sobrepõem, para qualquer config válida (teste de propriedades).
- [ ] O PDF desenha os traços como caminhos vetoriais preenchidos, sem imagem raster, batendo com a cena a ± 0,01 mm.
- [ ] Funciona offline sem baixar o conjunto inteiro: só os JSON dos caracteres da folha são pedidos e, depois do primeiro uso, a folha abre e gera o PDF sem rede (Playwright).
- [ ] Nada é buscado fora da origem do site; nenhuma URL de CDN no `dist/`.
- [ ] `public/data/strokes/` é cópia byte a byte do pacote, com o `ARPHICPL.TXT` inalterado; nenhum dado entra no bundle.
- [ ] Caractere sem dados mantém o modelo e gera o aviso que o lista; sem faixa, nada é desenhado e há aviso.
- [ ] Com a faixa abaixo de 6 mm, os quadros saem com o aviso `trace-stroke-order-small-frame`, e a ação leva a faixa a 6 mm; célula pequena com a faixa padrão não gera esse aviso.
- [ ] A página de licenças credita os dados Arphic, linka o `ARPHICPL.TXT` servido e faz a ressalva do CC0, nas três línguas.
- [ ] A ilha do editor fica dentro do orçamento (121 KB / 42 KB gzip) sem subir o limite; o código da ordem dos traços vai no chunk do modo caligrafia, carregado sob demanda.
- [ ] Links e JSON anteriores ao M6 abrem iguais; os goldens existentes não mudam.

### Critérios de aceitação

- [ ] "你好世界" com 1 cópia gera 4 linhas no padrão modelo / cinza / vazias, com pinyin nǐ hǎo shì jiè.
- [ ] "Preencher a página" com um caractere ocupa todas as células de uma página; com N caracteres, gera N páginas (teste de unidade e de propriedades).
- [ ] O PDF embute só os glifos usados: 10 caracteres somam menos de 150 KB de fonte.
- [ ] Sem o modo caligrafia aberto, a fonte modelo completa nunca é baixada; só o corte da interface (SPEC-01) carrega (verificado no Playwright).

## SPEC-08 — Testes, golden files e critérios de aceitação

A precisão física é o produto. Por isso cada regra de geometria tem teste numérico, cada preset tem um PDF de referência (golden) e a impressão real tem um protocolo manual.

### Níveis de teste

| Nível | Ferramenta | O que verifica | Quando roda |
| --- | --- | --- | --- |
| Unidade | Vitest | Schema, padrões, codec de URL, contagem de células, algoritmo do tracejado | Todo commit |
| Propriedades | fast-check | Para qualquer config válida: nada fora da área útil, sem sobreposição, cena determinística, URL ida e volta | Todo commit |
| Golden de cena | Vitest + snapshots JSON | A cena de cada preset, coordenadas a 0,001 mm | Todo commit |
| Golden de PDF | Vitest + `pdfjs-dist` | Lê o PDF gerado: tamanho de página, caminhos e cores batem com a cena a ± 0,01 mm | Todo commit |
| Visual | Playwright (screenshots) | Preview SVG de cada preset contra a imagem de base | PR |
| Ponta a ponta | Playwright | Abrir → mudar célula → baixar → abrir o link copiado reproduz a mesma folha | PR |
| Acessibilidade | axe-core no Playwright | Zero violações sérias nas três línguas | PR |
| Impressão | Manual | Protocolo abaixo | Antes de cada release |

### Golden nº 1 — a folha de referência (`composition-420-tian`, A4)

| Medida | Valor esperado |
| --- | --- |
| Página | 210 × 297 mm (595,276 × 841,890 pt) |
| Grade | 20 colunas × 21 linhas = 420 células à 田 |
| Célula | 9,000 mm |
| Borda esquerda / direita | 15,000 mm / 195,000 mm |
| Topo da 1ª linha | 14,266 mm |
| Passo entre linhas | 12,684 mm (espaço de 3,684 mm) |
| Base da 21ª linha | 276,946 mm (14,266 + 20 × 12,684 + 9). O PDF de referência mede 276,947 mm, que é 297 − 20,053; a diferença de 0,001 mm cabe na tolerância |
| Contorno de cada linha | 0,45 mm, #D23F31 |
| Divisórias | 0,25 mm, #D23F31 |
| Guias | 0,20 mm, #E89A92, traço e espaço de 1,000 mm, 9 segmentos por guia |
| Contador | "100", "200", "300", "400" ao fim das linhas 5, 10, 15 e 20, linha de base 1,94 mm abaixo da linha; nada na linha 21 |

O PDF de referência (`hanzi-tianzige-composition-420-a4.pdf`) fica em `tests/golden/reference/` como comparação visual inicial.

### Golden nº 2 — `tian-16` (A4)

- 11 colunas × 15 linhas de 16 mm, bloco de 176 × 240 mm, centrado nos dois eixos (17 mm de cada lado, 28,5 mm em cima e embaixo).
- Guias com 15 segmentos de 1,067 mm.

### Protocolo de impressão (manual)

1. Imprimir os goldens nº 1 e nº 2 em "Tamanho real" ou "100%", com a régua ligada.
2. Medir a régua de 50 mm e uma fileira de 10 células.
3. Aceitar com erro de até ± 0,5 mm. Registrar impressora, sistema e visualizador de PDF no PR de release.

### Definição de pronto (todo marco)

- [ ] Critérios de aceitação dos SPECs do marco marcados.
- [ ] `pnpm lint`, `pnpm test` e `pnpm test:e2e` passam na CI.
- [ ] Golden alterado só com explicação no commit.
- [ ] Preview publicado no GitHub Pages e conferido no celular.

## SPEC-09 — Deploy no GitHub Pages, SEO e páginas por modelo

O site publica no GitHub Pages a cada push na `main`. Para competir na busca com sites que cobram ou pedem cadastro, cada preset vira uma página estática com texto próprio e links diretos para PDFs gerados no build.

### Deploy

- Workflow `.github/workflows/deploy.yml` com a ação oficial `withastro/action` e `actions/deploy-pages`, como no [guia do Astro](https://docs.astro.build/en/guides/deploy/github). Em Settings → Pages, a fonte é "GitHub Actions".
- `site` e `base` no `astro.config.mjs`: `https://<usuário>.github.io` e `/gezi` até existir domínio próprio.
- A CI roda lint e testes antes do build; falhou, não publica.
- `scripts/build-pdfs.ts` roda antes do `astro build` e gera, para cada preset × formato × estilo, o PDF em `dist/pdf/{preset}/{estilo}/`, com o mesmo nome de arquivo do editor, e uma imagem de compartilhamento por preset (Vermelho, A4, PNG 1200 × 630 via `sharp`, sem texto) em `dist/og/`.

### Versões

- SemVer, a partir da 1.1.0. A v1.0 (M0 a M4) e a v1.1 (M5) saíram antes de haver número; o `CHANGELOG.md` as resume na entrada 1.1.0. A tag `v1.1.0` foi criada depois, no merge do PR #39 (`06c6e9b`, entrega do modo caligrafia), e o que veio depois dele entra na próxima versão.
- O contrato público é o link compartilhado e o PDF que ele gera. **Patch:** correção que não muda as escolhas nem o PDF de uma configuração existente. **Minor:** recurso novo. **Major:** o mesmo link passa a gerar outro PDF, ou uma migração de URL perde informação; deve ser raro, porque o `migrate()` (SPEC-02) existe para evitar isso.
- A versão do app não tem relação com o `v` do schema da URL.
- O release-please decide o número pelo tipo dos commits (`fix` → patch, `feat` → minor, `!` ou `BREAKING CHANGE` → major). O `package.json`, o `.release-please-manifest.json` e o `CHANGELOG.md` só mudam pelo PR de versão, nunca à mão.
- Cada deploy mostra a versão do `package.json`, então o que entra na `main` entre duas versões aparece com o número da última. O build id (`1.1.0+abc1234`, com o commit curto) identifica o deploy exato.
- Onde aparece: no rodapé, "Versão 1.1.0" com link para as notas da versão e o build id no `title`; na página Sobre, uma seção "Versão" com o build e um link para todas as Releases. O editor não mostra a versão.

### Páginas por modelo

- Rota: `/<idioma>/<slug>/`, por exemplo `/pt-br/tian-zi-ge-16mm/` e `/en/tian-zi-ge-16mm/`. O slug fica no arquivo do preset e é igual nos três idiomas.
- Outras páginas, com slug em inglês igual nos três idiomas: galeria `/<idioma>/templates/`, `/<idioma>/how-to-print/`, `/<idioma>/about/` e `/<idioma>/licenses/`.
- Conteúdo:
  - H1 com Hanzi, pinyin e tradução, como "田字格 (tiánzìgé) 16 mm — PDF grátis".
  - Imagem da folha.
  - Botões "Baixar A4" e "Baixar Letter" apontando para os PDFs prontos no estilo Vermelho, e uma linha "Outras cores" com links A4 e Letter para Verde, Preto e Azul.
  - Botão "Personalizar" que abre o editor com o preset.
  - Texto original: para que serve, como usar, dicas de escrita e FAQ curta. Nada copiado das referências.
- Sem JavaScript na página de modelo além do necessário para o idioma; o editor carrega só em `/<idioma>/`. O único script é o do cabeçalho (idioma e tema, sem Preact). O seletor de idioma funciona sem JavaScript (`<details>`); o script só salva a escolha.
- Galeria: funciona sem JavaScript (todos os cartões, download em A4). Um script pequeno, sem Preact, liga os filtros por grade e o seletor A4/Letter.

### SEO técnico

- `sitemap.xml` (`@astrojs/sitemap`), `robots.txt`, `canonical` e `hreflang` entre os três idiomas.
- Título e descrição únicos por página, com o termo que as pessoas buscam: "tian zi ge", "田字格", "papel quadriculado chinês".
- Dados estruturados JSON-LD `WebApplication` no editor e `FAQPage` + `BreadcrumbList` nas páginas de modelo (o Google deixou de exibir `HowTo`).
- Imagens Open Graph geradas pelo renderizador.

### PWA e privacidade

- Manifest e service worker: o editor funciona offline depois da primeira visita. O service worker é escrito à mão (sem dependência) e registrado só no editor.
- Sem cookies e sem rastreadores. Métricas, se houver, só agregadas e sem cookie (decisão em aberto).

### Licenças

- Código: MIT.
- Folhas geradas: CC0. As folhas são de quem as gerou, inclusive para uso comercial em sala de aula ou apostilas. Ressalva (M6): os desenhos da ordem dos traços vêm dos dados Arphic e seguem a Arphic Public License, que não tem exceção para documentos.
- Página `/<idioma>/licenses/` com os créditos de fontes (OFL) e, na fase 3, dos dados de traços (Arphic Technology, via Make Me a Hanzi e Hanzi Writer), com link para o `ARPHICPL.TXT` servido em `public/data/strokes/`.

### Critérios de aceitação

- [ ] Push na `main` publica em menos de 5 minutos sem passo manual.
- [ ] Cada preset tem página nos três idiomas, com PDFs A4 e Letter baixáveis sem JavaScript.
- [ ] Lighthouse ≥ 95 em desempenho, acessibilidade, boas práticas e SEO numa página de modelo.
- [ ] Validador de dados estruturados do Google sem erros.

## Plano de execução no Claude Code

A v1.0 sai em cinco marcos (M0 a M4), cada um com branch e PR próprios. O design no Claude Design roda em paralelo com M1 e M2 e precisa estar aprovado antes do M3 (editor). M5 e M6 vêm depois do lançamento.

![Marcos: v1.0 em cinco PRs, depois v1.1 e v1.2](img/milestones.png)

A linha cinza de cada caixa é a condição para fechar o marco. O editor (M3) só começa com o design aprovado.

### Antes do M0

1. Crie o repositório vazio `gezi` no GitHub e clone no Ubuntu.
2. Exporte este doc em Markdown para `docs/specs/gezi-specs.md` e faça o primeiro commit.
3. Abra o projeto no Claude Code: o Impeccable vem versionado em `.claude/skills/impeccable/`, sem instalação.

### Ciclo de cada marco

1. Sessão nova no Claude Code, em plan mode.
2. Colar o prompt do marco (modelo abaixo).
3. Revisar o plano antes de liberar a implementação.
4. Implementação em commits pequenos, com testes; CI verde.
5. Marcos de UI: `/impeccable audit` e `/impeccable polish`.
6. PR → sua revisão → merge → deploy automático → conferir no celular.

### Prompt de arranque do M0

```text
Leia docs/specs/gezi-specs.md e implemente o marco M0 (SPEC-01).

- Astro com saída estática, TypeScript strict, uma ilha Preact, Biome, Vitest e Playwright.
- .tool-versions com Node 24 e pnpm (uso asdf no Ubuntu).
- CLAUDE.md com o conteúdo mínimo do SPEC-01.
- CI (lint + testes) e deploy no GitHub Pages com withastro/action.
- Página /en/ com uma única célula 田 de 16 mm desenhada em SVG a partir de src/core,
  para provar o caminho core → render.

Comece em plan mode: liste arquivos, ordem das tarefas e o teste que prova cada critério.
Pronto quando: push na main publica a página e pnpm test passa com ao menos um teste do core.
```

### Prompt modelo para M1 a M6

```text
Leia CLAUDE.md e docs/specs/gezi-specs.md.
Marco: {M1 — Núcleo}. Specs: {SPEC-02 e SPEC-03}.

1. Em plan mode, mostre: arquivos a criar ou alterar, ordem das tarefas, o teste que prova
   cada critério de aceitação e as dúvidas sobre o spec. Espere minha aprovação.
2. Implemente em commits pequenos no branch milestone/{m1-core}.
3. Não adiante nada de marcos futuros. Spec ambíguo: pergunte antes de decidir.
4. Termine com: critérios marcados com a evidência (teste ou comando), pendências e
   sugestões de correção no spec.
```

Para o M3, aponte o prompt para `docs/design/` (tokens, telas e ícones exportados do Claude Design) e acrescente a instrução: "implemente fiel ao design; divergências só por acessibilidade ou pelo SPEC-05, e liste cada uma".

## Prompt para o Claude Design

Cole o prompt abaixo no Claude Design e anexe o PDF de referência (`hanzi-tianzige-composition-420-a4.pdf`) como referência de precisão da folha. Ele pede três direções visuais antes de desenvolver todas as telas.

```text
Projete a interface do Gézi (格子), um gerador gratuito e open source de papel para escrita
chinesa: 田字格, 米字格, 方格, 井字格, 回宫格, papel de composição e linhas de pinyin (四线三格).
Roda no navegador e gera PDFs vetoriais com medidas exatas em milímetros. Sem cadastro, sem
anúncios, sem marca d'água.

Público: adultos começando a estudar mandarim, professores e pais que imprimem folhas para
crianças. A maioria chega pela busca e quer baixar rápido; uma parte quer ajustar tamanho,
cor e linhas.

Primeiro, proponha 3 direções visuais bem diferentes só para a tela principal do editor
(desktop 1440 × 900). Depois que eu escolher uma, desenvolva todas as telas nessa direção.

TELAS
1. Editor, desktop 1440 × 900: painel de controles à esquerda (360 px); folha A4 em
   proporção real à direita; barra fixa com "Baixar PDF" (ação principal), "Imprimir",
   "Copiar link" e o resumo "A4 · 田字格 9 mm · 20 × 21 = 420 quadrados · 1 página".
   Estado inicial: a folha do PDF anexo (composição com 田 tracejado).
2. Editor, celular 390 × 844: preview no topo, controles numa gaveta inferior com abas,
   "Baixar PDF" fixo no rodapé.
3. Galeria de modelos: cartões com miniatura da folha, nome em Hanzi + pinyin + tradução
   e tamanho da célula.
4. Página de um modelo, para quem chega pela busca: "田字格 (tiánzìgé) 16 mm — PDF grátis",
   imagem da folha, botões Baixar A4 / Baixar Letter / Personalizar, texto curto e FAQ.
5. Estados: aviso ao lado do campo (margem menor que 5 mm), gerando PDF com progresso,
   link copiado, erro num campo numérico, tema escuro do editor (a folha continua branca).

CONTROLES DO PAINEL, NESTA ORDEM
- Modelo: miniaturas dos presets.
- Grade: tipo (botões com ícone de cada grade + Hanzi 方 田 米 井 回); tamanho da célula
  (slider + campo em mm + atalhos 9/12/16/20); colunas e linhas (auto ou número);
  espaço entre linhas.
- Linhas e cores: 4 estilos prontos (Vermelho #D23F31 com guias #E89A92, Verde, Preto,
  Azul) + cor livre; espessuras; estilo da guia (tracejada, pontilhada, sólida).
- Pinyin: liga/desliga e altura da faixa.
- Cabeçalho: campos 姓名 Nome, 日期 Data, 班级 Turma e título.
- Página: A4/Letter, orientação, margens, número de páginas, contador de caracteres,
  régua de conferência.
- Avançado (recolhido): restaurar, salvar em "Meus modelos", exportar/importar.

DIREÇÃO VISUAL
- A folha é a protagonista: branca, sombra sutil, desenhada com precisão (células quadradas,
  guias tracejadas simétricas, linhas finas como no PDF anexo). Nada de grade decorativa.
- Clima de papelaria e tinta: fundo levemente quente, um acento vermelho 朱红 coerente com
  as linhas da folha, tipografia limpa na interface e uma fonte kai (楷体, por exemplo
  LXGW WenKai) só para os Hanzi.
- Evite clichês: dragões, lanternas, pinceladas falsas, padrões "orientais", gradientes,
  vidro fosco.
- É uma ferramenta, não uma landing page: calma, organizada, sem enfeite.

RESTRIÇÕES
- Textos em português do Brasil (o mais longo dos três idiomas do site: en, pt-BR,
  zh-Hans). Seletor de idioma no cabeçalho.
- WCAG 2.2 AA: contraste, foco visível, alvos de toque ≥ 44 px, rótulo em todo campo,
  unidade "mm" sempre visível.
- Sem anúncios, pop-ups, pedido de e-mail ou marca impressa na folha.
- Será implementado em Astro + Preact com CSS próprio, sem biblioteca de componentes.

ENTREGUE TAMBÉM
- Tokens como variáveis CSS: cores (claro e escuro), escala tipográfica, espaçamentos,
  raios e sombras.
- Lista de componentes com estados: padrão, hover, foco, desabilitado, erro.
- Ícones SVG de 24 px, traço de 1,5 px, para as 7 grades: 方 田 米 井 回 米回 四线三格.
```

Quando o design estiver aprovado, exporte tokens e telas e entregue ao Claude Code junto com o prompt do M3.

### Prompt do modo caligrafia (M5)

Cole no mesmo projeto do Claude Design, para manter a direção A (Papelaria) e os componentes já aprovados. O export acrescenta telas a `docs/design/` sem mudar as existentes.

```text
Acrescente ao Gézi o modo caligrafia, na direção A (Papelaria) já aprovada. Use só os
tokens de tokens.css e os componentes de 10-componentes; peças novas entram na lista de
componentes com todos os estados (padrão, hover, foco, desabilitado, erro).

O QUE É
A pessoa digita caracteres chineses e a folha sai pronta para treinar: em cada linha, o
caractere modelo em preto (fonte kai LXGW WenKai, 85% da célula), cópias em cinza claro
para traçar por cima e células vazias até o fim da linha. O pinyin com tom aparece na faixa
四线三格 sobre cada modelo. A folha continua branca e com a mesma grade de hoje.

ONDE FICA
Uma seção nova do painel, "Caracteres", logo depois de Modelo. No celular, uma aba nova
da gaveta com o mesmo conteúdo. Nada muda no cabeçalho do site nem na barra de ações.

CONTROLES DA SEÇÃO, NESTA ORDEM
- Switch "Preencher com caracteres".
- Caixa de texto de várias linhas para os caracteres, com contador "4 / 100".
- Linhas por caractere: 1 a 5 (stepper).
- Cópias em cinza: 0 a 10 (stepper); 0 aparece como "linha toda".
- Intensidade do cinza: 15% a 40% (controle deslizante + campo em %).
- Pinyin automático (switch).
- Ignorar repetidos (switch).
- Leituras: para cada caractere com mais de uma leitura, uma linha com o caractere em kai
  e um controle segmentado com as leituras, a escolhida já marcada. Exemplo para 着:
  zháo | zhe | zhuó | zhāo. Pode haver várias linhas (着, 行, 了, 好); mostre como fica
  com 4.

TELAS
1. Editor desktop 1440 × 900, seção Caracteres aberta com "你好世界着" e 1 cópia em
   cinza, grade 田 16 mm; a prévia mostra 5 linhas modelo / cinza / vazias com pinyin
   nǐ hǎo shì jiè zháo.
2. Celular 390 × 844, gaveta aberta na aba Caracteres.
3. Tema escuro da tela 1.
4. Estados, ao lado do controle que os causou (nunca modal): primeira abertura com a
   fonte modelo carregando (a prévia mostra a grade e um indicador discreto);
   "caracteres ignorados: A, 1, ?"; célula menor que 10 mm; pinyin ligado com a faixa
   desligada; texto cortado no limite de 50 páginas; seção desabilitada com a grade 四线
   (só pinyin), com a dica do porquê; campo Páginas da seção Página mostrando o total
   calculado pelo texto, sem edição.

RESTRIÇÕES
- WCAG 2.2 AA: contraste, foco visível, alvos ≥ 44 px, rótulo em todo campo; as
  leituras funcionam por teclado como grupo de opções.
- Textos em português do Brasil.
- Sem cores novas: o cinza das cópias é o preto da folha com opacidade, só na folha.
- Será implementado em Preact com CSS próprio, sem biblioteca de componentes.
```

### Prompt da ordem dos traços (M6)

Cole no mesmo projeto do Claude Design. O export acrescenta telas a `docs/design/` sem mudar as existentes.

```text
Acrescente ao modo caligrafia do Gézi a ordem dos traços, na direção A (Papelaria) já
aprovada. Use só os tokens de tokens.css e os componentes de 10-componentes; peças novas
entram na lista de componentes com todos os estados.

O QUE É
Na faixa 四线三格 acima de cada linha de um caractere, uma sequência de mini-quadros, um
por traço. O lado do quadro é a altura da faixa (8 mm numa célula de 16 mm). O primeiro
começa sobre a 2ª célula (a faixa da 1ª fica com o pinyin) e os quadros seguem até o fim
da linha, com 0,8 mm entre eles. Em cada quadro, os traços anteriores ficam no cinza das
cópias e o traço novo na cor do contorno da folha (vermelho no estilo Vermelho). Caracteres
com muitos traços continuam na faixa da linha seguinte do mesmo caractere. A folha continua
branca. Decida e mostre: o quadro tem contorno (guia tracejada, divisória fina ou nenhum)?
Tem número do traço?

ONDE FICA
Na seção Caracteres, um switch "Ordem dos traços" logo depois de "Pinyin automático", com
uma dica curta. No celular, a mesma aba Caracteres da gaveta.

TELAS
1. Editor desktop 1440 × 900, grade 拼音田字格 16 mm, texto "你好鹰" com 1 cópia, ordem
   dos traços ligada: 你 (7 traços), 好 (6) e 鹰 (18).
2. Celular 390 × 844, gaveta na aba Caracteres com o switch ligado.
3. Tema escuro da tela 1 (a folha continua branca).
4. Estados, ao lado do controle que os causou (nunca modal): caractere sem dados de traços
   ("sem ordem dos traços para: 齉"); faixa de pinyin desligada; dados indisponíveis
   offline; sequência resumida porque não coube; grade de uma coluna.

RESTRIÇÕES
- WCAG 2.2 AA: contraste, foco visível, alvos ≥ 44 px, rótulo em todo campo.
- Textos em português do Brasil.
- Sem cores novas: só o cinza das cópias e a cor do contorno da folha.
- Será implementado em Preact com CSS próprio, sem biblioteca de componentes.
```

### Divergências conhecidas do design

O export do Claude Design em `docs/design/` é referência visual. Onde ele diverge do spec, vale o spec:

| No design | No spec (vale) |
| --- | --- |
| Régua de conferência de 100 mm (painel, gaveta e FAQ da página de modelo) | 50 mm (SPEC-03) |
| 田字格 16 mm em A4 com 11 × 16 = 176 quadrados | 11 × 15 = 165, golden nº 2 (SPEC-08) |
| Galeria com 12 modelos e tamanhos próprios (回宫格 20 mm, 拼音田字格 12 mm, 作文纸 10 mm) | Os 15 presets do SPEC-06 |
| Folhas de 回宫格 com quadrado interno de 0,56 × célula | `innerRatio` 0,5 |
| Topo da 1ª linha da composição a 14,267 mm | 14,266 mm, medido no PDF de referência |
| Source Sans 3 carregada do Google Fonts | `@fontsource/source-sans-3`, servida pelo site |
| Painel com 5 botões de grade (方 田 米 井 回) | 7 botões: também 米回 e 四线 (SPEC-05) |
| Painel só com A4 e Letter | A4, Letter, A5 e B5 (SPEC-02) |
| Controle da célula de 5 a 30 mm | 6–30 mm (SPEC-02) |
| "Link copiado" por 3 s | 2 s (SPEC-05) |
| Página de modelo sem "Para que serve" nem "Dicas" | Ambas as seções (SPEC-09), mais a linha "Outras cores" |
| Telas 06 e 07 só no desktop | No celular: dois cartões por linha, navegação num menu `<details>` |
| Sem ajuste à largura, entre colunas, alinhamento vertical, quadrado interno e idioma dos rótulos | No painel (SPEC-05) |
| Modo caligrafia: tinta #2B2B2B e cópias com `fill-opacity` ("não use cinza sólido") | Modelo em #000000 e cópias em cinza sólido calculado de `traceOpacity`: o PDF fica sem transparência (M5) |
| Modo caligrafia: 田字格 16 mm com faixa de 9 mm, 1 mm e 3,5 mm entre linhas, 11 × 9 = 99 | Exemplo, não preset: o total sai da config (margens, `rowGap`, faixa) |
| Modo caligrafia: texto vazio como erro ("Digite ao menos um caractere chinês.") | Texto vazio é válido e dá 1 página de grade vazia; só a dica aparece |
| Modo caligrafia: pinyin sempre com altura-x igual ao espaço do meio | Encolhe para caber na largura da célula (SPEC-07, M5) |
| Modo caligrafia: leituras com `role="radio"` e tabindex móvel | Rádios nativos num `role="radiogroup"`: mesmo teclado (setas, Tab entra e sai) |
| Modo caligrafia: cópias em cinza com "linha toda" no campo quando 0 | O campo mostra 0, com a dica "0 = linha toda" |
| Modo caligrafia: stepper com rótulo à esquerda e botões à direita | O stepper do painel (rótulo em cima), igual ao campo Páginas |
| Modo caligrafia: fonte `lxgw-wenkai-subset.woff2` em `design/assets/fonts` | Fonte modelo fatiada no build (M5) |
| Ordem dos traços: traços anteriores em #2B2B2B com a opacidade das cópias | Cinza sólido das cópias (`traceGray`), como no M5 |
| Ordem dos traços: LXGW WenKai GB como fonte modelo para caracteres raros (齉), em `lxgw-wenkai-gb-qi.woff2` | Fora do M6. O corte mantém o nome reservado "LXGW WenKai GB" da OFL e ficou fora do repositório. Desde a issue #62 a LXGW WenKai GB é a fonte modelo de todos os caracteres, cortada no build e renomeada `Gezi Model Kai` |
| Ordem dos traços: amostra ao lado do switch com os traços de 你 | Amostra própria (dois traços), sem dados Arphic no código |
| Tokens: `--gz-font-ui` em "Source Sans 3" | `--gz-font-ui` em "Gezi Sans", a Source Sans 3 renomeada no build, porque a Adobe reserva o nome "Source" para a fonte sem modificação (OFL). Mesmos glifos |
| Tokens: `--gz-font-kai` em "LXGW WenKai"; README do design: "Hanzi só em LXGW WenKai" | `--gz-font-kai` em "Gezi Kai", um corte da LXGW WenKai GB, a fonte modelo: a interface mostra a mesma forma dos caracteres que a folha (issue #68). Renomeada porque a LXGW reserva o nome |

## Decisões tomadas

| Decisão | Escolha |
| --- | --- |
| Nome do projeto | Gézi (格子), `gezi` |
| Proporção do quadrado interno do 回宫格 | `innerRatio` 0,5 |
| Cores dos estilos | As do design (`tokens.css`), a conferir impressas antes do lançamento |
| Régua de conferência | 50 mm |
| 田字格 16 mm em A4 | 11 × 15 |
| Catálogo da v1 | Os 15 presets do SPEC-06 |
| Fonte CJK dos rótulos do PDF | Noto Sans SC (`@fontsource/noto-sans-sc`, OFL 1.1), cortada no build só com 姓名日期班级; a Source Sans 3 não tem Hanzi |
| Título com caracteres fora do corte | Carrega sob demanda as fatias do Fontsource que cobrem o texto e embute só os glifos usados (M2) |
| Nome curto do 米字回宫格 | 米回格 (mǐhuígé) na UI compacta; 米字回宫格 na dica, no rótulo acessível, no título do PDF e na página de modelo (issue #7) |
| Idioma da raiz do site | Detecta o idioma do navegador uma vez; escolha salva vence; inglês como reserva (M3) |
| Licença de ferramentas de teste | MPL-2.0 aceita só em `devDependencies` de teste fora do bundle (axe-core) |
| Estilo do 四线三格 | O do design: 1ª e 4ª linhas tracejadas na cor da guia, 2ª e 3ª sólidas em `pinyinLine` (cor do contorno, 0,25 mm); vale também para a faixa do 拼音田字格 (issue #6) |
| Métricas de uso | Nenhuma na v1 (M4) |
| Fonte dos Hanzi do cabeçalho na prévia | Noto Sans SC na interface por `unicode-range` (só as fatias usadas), como no PDF, carregada só no editor (M4). O CSS dos `@font-face` (120 KB) entra por `<link>` em tempo de execução só quando a folha tem cabeçalho, e o service worker o guarda só depois do uso (issue #34) |
| Idioma dos rótulos do cabeçalho em `/zh/` | O controle some em `/zh/`; o valor continua na config e na URL. Em `both`, se o rótulo da interface for igual ao chinês, sai um só (M4) |
| Medidas fixas do design fora dos tokens | Arquivo próprio `src/styles/tokens-app.css`, com cada valor e a tela de origem; `docs/design/` fica intocado (M4) |
| Tamanho da ilha do editor (issue #12) | Medir o `zod/mini` no M4 e trocar o schema único só se a ilha cair pelo menos 30% |
| Imagens Open Graph | Uma por preset (Vermelho, A4, sem texto), via `sharp` só no build; o `resvg-js` é MPL-2.0 (M4) |
| Estilos nas páginas de modelo | Vermelho nos botões Baixar A4 / Letter e uma linha "Outras cores" com Verde, Preto e Azul; 120 PDFs (M4) |
| Navegação do site | Editor · Modelos · Como imprimir · Sobre, como no design; Licenças no rodapé (M4) |
| Rotas das páginas | Slug em inglês igual nos três idiomas: `templates`, `how-to-print`, `about`, `licenses` e o slug de cada preset (M4) |
| Design do modo caligrafia | Desenhado no Claude Design antes da UI, como no M3 (ver "Prompt do modo caligrafia"). Núcleo, fontes e PDF podem andar antes do export (M5) |
| Onde o modo entra no editor | Seção "Caracteres" logo depois de Modelo, com o switch "Preencher com caracteres"; no celular, mais uma aba da gaveta. A grade `none` desliga o modo com uma dica; cabeçalho, cores, margens e régua seguem iguais (M5) |
| Trocar de modelo com o modo ligado | `trace` sobrevive: o modelo é o papel, o texto é o conteúdo. Só "Restaurar padrão" apaga. O "Desfazer" da troca continua valendo (M5) |
| Texto do modo na URL | No fragmento (`#t=…`, junto com as correções de pinyin), nunca na query: o link compartilhado funciona e o texto não chega ao servidor. Máximo de 100 caracteres chineses, cerca de 900 caracteres na URL (M5) |
| Entrega da fonte modelo | Fatias da LXGW WenKai cortadas no build pelos `unicode-range` da Noto Sans SC (101, por frequência) e fatias de 250 para o resto (63): woff2 na prévia, sfnt no worker. Medido: 10 caracteres baixam 170–410 KB na prévia e 300–720 KB no worker, contra 23 MB da fonte inteira (7,2 MB woff2 + 16 MB sfnt); no PDF, 3–7 KB (M5). Com a LXGW WenKai GB (issue #62), as fatias são as do `lxgw-wenkai-gb-web`, já cortadas por frequência pelo cn-font-split: o pacote não traz a fonte inteira, e o fontkit não junta fontes. Ficam 162 fatias com 31.265 Han (10,2 MB woff2 + 18,9 MB sfnt). Medido nos mesmos moldes: 10 caracteres baixam 138–399 KB na prévia e 247–692 KB no worker (com a WenKai, 123–391 KB e 210–679 KB); no PDF, 2–6 KB |
| Linhas de um caractere | Toda linha repete `[modelo] [cinza × traceCopies] [vazias]`, com pinyin sobre cada modelo. `traceCopies = 0`: modelo preto e cinza até o fim da linha (M5). Acima de `colunas − 1`, o mesmo desenho com o aviso `trace-copies-reduced` (v1.1) |
| Grades no modo caligrafia | Todas menos `none`; célula de 6 a 30 mm, com aviso `trace-small-cell` abaixo de 10 mm (M5) |
| Pinyin automático e a faixa 四线三格 | O pinyin só é desenhado com `pinyin.enabled`. Ligar o pinyin automático liga a faixa; desligar a faixa depois gera o aviso `trace-pinyin-needs-band` (M5) |
| Caracteres sem glifo na fonte modelo | Ignorados com aviso que os lista (`trace-missing-glyph`), como os não chineses. O build gera a tabela de cobertura e o layout a recebe por parâmetro, como os rótulos do cabeçalho (M5) |
| Páginas no modo caligrafia | Saem do texto: `pages` fica guardado, sem efeito, e o controle mostra o total calculado. Um caractere nunca é partido (`rowsPerChar` maior que as linhas da página é reduzido, com aviso); a última página completa a grade com linhas vazias; acima de 50 páginas o texto é cortado, com aviso; texto vazio dá 1 página de grade vazia. O contador recomeça a cada página (M5) |
| Leituras múltiplas (着, 行, 了) | Abaixo do texto, um controle segmentado por caractere polifônico com as leituras do `pinyin-pro`, já marcada a que o contexto escolheu. Só leituras do dicionário, sem pinyin digitado (M5) |
| Correções de pinyin ao editar o texto | O índice de `pinyinOverrides` é a posição entre os caracteres chineses do texto, antes do `dedupe` (que mantém a 1ª ocorrência e a correção dela). Ao editar, compara prefixo e sufixo comuns: correções antes do trecho editado ficam, as depois acompanham o deslocamento, as de dentro somem (M5) |
| Liberação do modo caligrafia | Liberado para todos: a seção Caracteres aparece sempre, sem o opt-in `?labs=calligraphy` que valeu desde o M5. O título e o resumo da seção estão na ilha desde a primeira pintura; o resto do modo segue num chunk por `import()` dinâmico, baixado depois da hidratação e pré-carregado pelo service worker. A fonte modelo e o pinyin-pro só baixam quando a folha tem caracteres. Links antigos com `?labs=calligraphy` abrem a mesma folha. O opt-in virou um módulo genérico, `src/ui/labs.ts` (`?labs=<nome>`, guardado; `?labs=off` esquece), sem uso por enquanto, para os próximos recursos em teste público |
| Limites de cópias e linhas por caractere | O design pede steppers de 1 a 5 linhas e 0 a 10 cópias. O teto passou a sair da grade (colunas − 1 e linhas da página), com aviso quando a grade encolhe abaixo do valor escolhido. Abre caminho para cópias diferentes por caractere numa versão futura (v1.1) |
| Preencher a página com vários caracteres | Uma página por caractere. Dividir a página entre eles foi descartado: as linhas que sobram ficam desiguais. O botão não está no design; usa o botão secundário existente (issue #64) |
| Cópias em cinza e avisos do modo | O design pede opacidade; ficou o cinza sólido, sem transparência no PDF. Os avisos `trace-*` usam a redação do design, com os números (célula e modelo em mm, caracteres que cabem e que ficaram de fora) (M5) |
| Orçamento da ilha com a interface do modo | 121 KB / 42 KB gzip. Seção, páginas calculadas e runtime num chunk só, `calligraphy-section` (M5) |
| Orçamento da ilha com as outras páginas na prévia | 124 KB / 42,5 KB gzip: os controles de página ficam na ilha, porque carregá-los por `import()` também passava de 121 KB e economizava 0,6 KB gzip; a página selecionada, comum à prévia e à tela cheia, levou o bruto de 123 para 124 KB (issue #63, PR #67) |
| Ordem dos traços com dados Arphic | Entra na v1.2 com `hanzi-writer-data` 2.0.1 copiado literalmente para `public/data/strokes/`, com o `ARPHICPL.TXT`, um JSON por caractere baixado sob demanda e guardado pelo service worker num cache próprio, `gezi-strokes-<versão do pacote>`, que os deploys não apagam: a ordem dos traços continua offline depois de uma atualização do site. Sem CDN (M6) |
| Onde ficam os mini-quadros | Na faixa 四线三格, a partir da célula 1, com lado igual à altura da faixa; sem faixa, aviso. Uma faixa própria mudaria a geometria do papel; as células vazias somem com `traceCopies = 0` (M6) |
| Cores da ordem dos traços | Traços anteriores no cinza das cópias; o novo na cor do contorno do estilo. Um acento fixo (#D23F31) poria vermelho nas folhas Verde e Azul (M6) |
| Licença das folhas com ordem dos traços | CC0 com ressalva na página de licenças para os desenhos derivados dos dados Arphic; o PDF não muda (M6) |
| Design da ordem dos traços | Rodada no Claude Design antes da UI (ver "Prompt da ordem dos traços"); núcleo, dados e PDF podem andar antes (M6) |

## Decisões em aberto

| Decisão | Proposta atual | Precisa estar decidida antes de |
| --- | --- | --- |
| Domínio próprio | Começar em `<usuário>.github.io/gezi`. Num site de projeto, os buscadores só leem o `robots.txt` da raiz do domínio; até lá o sitemap vai pelo Search Console | Depois da v1.0 |
| Listas prontas do modo caligrafia (SPEC-07, PODE) | Fora do M5. "Números 1–10" e "20 caracteres para começar", escolhidos a partir de uma fonte oficial citada | Depois do M5 |

## Fontes

- PDFs de 田字格 disponíveis na web (composição 400 e 16 mm), medidos para calibrar espessuras, tracejado e margens. Os originais não fazem parte do repositório.
- [Astro — Deploy no GitHub Pages](https://docs.astro.build/en/guides/deploy/github)
- [@cantoo/pdf-lib — README do fork](https://unpkg.com/@cantoo/pdf-lib@2.7.1/README.md)
- [LXGW WenKai GB — repositório da fonte (OFL-1.1, nomes reservados)](https://github.com/lxgw/LxgwWenKaiGB)
- [lxgw-wenkai-gb-web — pacote npm das fatias (MIT)](https://github.com/CMBill/lxgw-wenkai-gb-web)
- [Hanzi Writer — Licença do código e dos dados](https://hanziwriter.org/license.html)
- [pinyin-pro — README](https://unpkg.com/pinyin-pro@3.29.5/README.md)
- [Impeccable — skill de design para Claude Code](https://collectivebrain.de/en/skills/impeccable/)
