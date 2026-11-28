# Gézi 格子 — pacote de design (direção A, Papelaria)

Arquivos para implementar a interface em Astro + Preact com CSS próprio. As telas estão no canvas "Gézi (格子) — interface", nas páginas "Direção A — telas" e "Sistema — tokens e componentes".

## Arquivos

- `tokens.css`: cores (claro e escuro), tipografia, espaçamento, raios, sombras e medidas fixas. O tema claro fica em `:root`, o escuro em `[data-theme="dark"]` e também segue a preferência do sistema, a menos que `data-theme="light"` esteja definido.
- `icons/icon-*.svg`: as 7 grades em 24 × 24, traço 1,5 em `currentColor`. São decorativas (`aria-hidden="true"`): o botão que contém o ícone leva o nome, por exemplo `aria-label="田字格 (tiánzìgé)"`.
  - fang 方格 · tian 田字格 · mi 米字格 · jing 井字格 · hui 回宫格 · mihui 米回格 · sixian 四线三格

## Fontes

- Interface: Source Sans 3. Ela cobre ǎ ǐ ǒ ǔ ǚ do pinyin. Figtree, DM Sans e Instrument Sans não cobrem, e o pinyin sai misturando fontes.
- Hanzi: LXGW WenKai (OFL), aplicada só a elementos com Hanzi (`--gz-font-kai`). A fonte completa tem vários MB, então gere um subconjunto no build só com os caracteres de cada idioma. O protótipo usa um subconjunto de cerca de 26 KB.

## Folha (estado inicial = PDF de referência)

A4, células de 9 mm, 20 × 21 = 420 quadrados, composição com 田:
- passo entre linhas de 12,684 mm (espaço de 3,684 mm); primeira linha a 14,267 mm do topo; laterais de 15 mm; base de 20,053 mm;
- borda de cada fila 0,45 mm, divisórias 0,25 mm em #D23F31, guias 0,2 mm em #E89A92 tracejadas 1 mm / 1 mm, recomeçando em cada célula (o tracejado fica simétrico);
- contador em #6B6B6B, 1,9 mm de altura, alinhado à direita da grade e 1,94 mm abaixo da fila.

A folha é sempre branca, também no tema escuro.

## Comportamentos novos

- **Réguas da prévia:** só na tela, nunca no PDF. Ficam no grupo de visualização, com um botão "Réguas" (aria-pressed) e a unidade mm ou in. Medem 20 px, a faixa das margens fica em `--gz-ruler-margin` e os limites em `--gz-ruler-line`. Em mm: traço a cada 5, maior a cada 10 e número a cada 20. Em polegadas: traço a cada 1/8 e número a cada polegada. No celular, a opção fica na aba Página.
- **Contador de quadrados** (Página): liga/desliga, com dois modos em grupo de opção única: "A cada 100 quadrados" (100, 200…) ou "A cada linha" (total acumulado no fim de cada fila: 20, 40, 60…).
- **Régua de conferência** (Página): é outra coisa. Imprime 100 mm na folha para conferir a escala da impressora.

## Componentes e estados

Todos têm alvo de 44 px e foco de 2 px em `--gz-focus`, afastado 2 px. Estados: padrão, hover, foco, desabilitado, erro e selecionado/ligado, quando se aplicam.

| Componente | Observação |
|---|---|
| Botão principal / secundário / discreto | "Baixar PDF" é o único principal na tela. Durante a geração mostra o progresso e Imprimir fica desabilitado |
| Botão de ícone | sempre com aria-label |
| Campo com unidade | "mm" sempre visível; erro com borda de 2 px, ícone e texto ligado por aria-describedby; aviso em âmbar |
| Campo com "auto" | a pílula é um botão aria-pressed de 44 px dentro do campo |
| Tipo de grade | ícone + Hanzi; selecionado com fundo `--gz-accent-tint` |
| Atalho de tamanho | pílula aria-pressed (9, 12, 16, 20 mm) |
| Estilo de linha | miniatura de célula + nome; "Cor livre" abre a escolha de cor |
| Segmentado | papel, orientação, estilo da guia, mm/in |
| Interruptor | role="switch" |
| Caixa de seleção / opção única | campos do cabeçalho / modo do contador |
| Cabeçalho de seção (sanfona) | quando fechado, mostra um resumo do estado |
| Miniatura de modelo | aria-pressed no modelo ativo |
| Mensagens | informação, aviso, erro e sucesso; o status é anunciado com role="status" |
