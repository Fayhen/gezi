# Gézi 格子 — referência de design (direção A, Papelaria)

Exportado do canvas "Gézi (格子) — interface". Esta pasta é **referência**: o Astro não a compila e nada aqui é código de produção. A implementação usa os tokens e componentes próprios em Astro + Preact.

## Conteúdo

| Caminho | O que é |
|---|---|
| `tokens.css` | Variáveis CSS: cores (claro e escuro), tipografia, espaçamento, raios, sombras, medidas fixas. **Fonte da verdade** para cores e medidas. |
| `screens/*.html` | As telas em HTML estático. Abra `screens/index.html` no navegador. |
| `icons/icon-*.svg` | As 7 grades: 24 × 24, traço 1,5, `currentColor`, decorativas (`aria-hidden`). |
| `assets/sheets/*.svg` | Folhas usadas nas telas (prévia, miniaturas, cartões da galeria). |
| `assets/fonts/` | Subconjunto da LXGW WenKai usado nas telas, com a licença OFL. |
| `reference/sheetgen.py`, `reference/calisheet.py` | Geradores em Python das folhas de exemplo (grades e modo caligrafia). Servem para conferir números, não para usar no app. |

## Telas

| Arquivo | Tela | Largura × altura |
|---|---|---|
| 01-editor | Editor desktop, réguas em mm | 1440 × 900 |
| 02-painel-completo | Painel com todas as seções abertas, incluindo Caracteres | 360 × 3540 |
| 03-editor-escuro | Tema escuro, réguas em polegadas (a folha continua branca) | 1440 × 900 |
| 04-celular-editor | Celular: prévia, gaveta com abas, Baixar PDF fixo | 390 × 844 |
| 05-celular-gaveta | Celular: gaveta aberta na aba Página | 390 × 844 |
| 06-galeria | Galeria de modelos | 1440, rolável |
| 07-modelo-tianzige-16 | Página de um modelo, para quem chega pela busca | 1440, rolável |
| 08-estados | Aviso de margem, erro em campo, contador, gerando PDF, link copiado | 1440 × 1240 |
| 09-tokens / 10-componentes / 11-icones | Sistema (10 inclui os componentes do modo caligrafia) | — |
| 12-caligrafia-editor | Modo caligrafia: 你好世界着, 1 cópia, 田字格 16 mm | 1440 × 900 |
| 13-caligrafia-celular | Modo caligrafia: celular, aba Caracteres, 4 leituras | 390 × 844 |
| 14-caligrafia-escuro | Modo caligrafia: tema escuro | 1440 × 900 |
| 15-caligrafia-estados | Fonte carregando, ignorados, célula < 10 mm, pinyin sem faixa, limite de 50 páginas, seção desabilitada, páginas calculadas | 1440 × 1720 |

As telas desktop usam `100vh`. Para que fiquem iguais ao canvas, abra com a janela em 1440 × 900.

## Regras que valem para todas as telas

- Cores, tamanhos de texto, espaços, raios e sombras vêm de `tokens.css`. Não crie valores novos sem acrescentá-los ao arquivo.
- WCAG 2.2 AA: contraste, foco visível (2 px em `--gz-focus`, afastado 2 px), alvos de pelo menos 44 px, rótulo em todo campo, unidade "mm" sempre visível.
- Fonte da interface: Source Sans 3, que cobre ǎ ǐ ǒ ǔ ǚ do pinyin. No app, instale `@fontsource/source-sans-3` em vez de usar o Google Fonts. Hanzi só em LXGW WenKai (`--gz-font-kai`), com subconjunto gerado no build.
- A folha é sempre branca, também no tema escuro. Sem anúncios, pop-ups, pedido de e-mail ou marca impressa na folha.
- **Réguas da prévia:** só na tela, nunca no PDF. Mostrar/ocultar e unidade mm ou in.
- **Contador de quadrados:** desligado, a cada 100 ou a cada linha (total acumulado no fim da fila).
- **Régua de conferência:** é outra coisa. Imprime 100 mm na folha para conferir a escala.

## Modo caligrafia

Seção "Caracteres", logo depois de Modelo (no celular, uma aba com o mesmo conteúdo). Controles, nesta ordem: Preencher com caracteres · caixa de texto com contador (até 100) · Linhas por caractere (1–5) · Cópias em cinza (0–10; 0 = linha toda) · Intensidade do cinza (15–40 %) · Pinyin automático · Ignorar repetidos · Leituras.

- **Leituras:** cada caractere com mais de uma leitura ganha uma linha com `role="radiogroup"`. Os botões são `role="radio"` com `aria-checked` e tabindex móvel (só o marcado tem `tabindex="0"`). As setas trocam a leitura, e Tab entra e sai do grupo.
- **Na folha:** o modelo usa a LXGW WenKai em 85 % da célula, centralizado pelo quadro ideográfico da fonte (ascendente 880 e descendente −120, em 1000 unidades). A tinta é #2B2B2B, o mesmo preto do estilo "Preto" (`--gz-style-black-line`). As cópias usam a mesma tinta com opacidade (`fill-opacity`, ou `ca` no PDF), para que as guias apareçam por baixo. Não use um cinza sólido no lugar da opacidade.
- **Pinyin na folha:** Source Sans 3, com a altura-x igual ao espaço do meio do 四线三格. Na faixa de 9 mm, o espaço do meio tem 3 mm e o corpo da letra fica com 6,17 mm. A linha de base é a 3ª linha, e o pinyin fica centralizado sobre a célula do modelo.
- **Geometria do exemplo:** 田字格 16 mm, faixa de 9 mm, 1 mm entre a faixa e as células e 3,5 mm entre as linhas. Isso dá 11 × 9 = 99 quadrados por A4, com 17 mm nas laterais e 17,5 mm no topo e na base.
- **Regras:** limite de 50 páginas (o texto excedente é cortado, com aviso). Com 四线三格 a seção fica desabilitada e explica o porquê. Com o modo ligado, o campo Páginas mostra o total calculado e não pode ser editado. Células menores que 10 mm geram um aviso.
- **Novos componentes** (em 10-componentes, com todos os estados): caixa de caracteres, stepper, deslizante com %, seletor de leitura, indicador de carregamento e mensagem com ação.

## Geometria do PDF de referência (estado inicial)

A4, célula de 9 mm, 20 × 21 = 420 quadrados, composição com 田. A primeira fila começa a 14,267 mm do topo, o passo entre filas é de 12,684 mm (espaço de 3,684 mm), as laterais têm 15 mm e a base 20,053 mm. A borda da fila tem 0,45 mm e as divisórias 0,25 mm, em #D23F31. As guias têm 0,2 mm, em #E89A92, tracejadas 1/1 mm e recomeçando em cada célula. O contador usa #6B6B6B, com 1,9 mm de altura, alinhado à direita da grade e 1,94 mm abaixo da fila.

## Trecho sugerido para o CLAUDE.md do projeto

```md
## Design
- A referência visual fica em `design/`. Leia `design/README.md` antes de mexer em qualquer UI.
- Use só as variáveis de `design/tokens.css`. Copie o arquivo para `src/styles/` e não invente cores ou medidas.
- Cada tela tem um HTML em `design/screens/`. Implemente com componentes Preact próprios, sem copiar o HTML (ele usa estilos inline só para referência).
- Ícones das grades: `design/icons/`.
- Confira cada tela comparando screenshots da implementação e do HTML de referência na mesma viewport (desktop 1440×900, celular 390×844).
- Não edite `design/`: ela é exportada do canvas de design.
```
