# Gézi 格子

Gézi is a free generator of Chinese writing paper: 方格, 田字格, 米字格, 井字格, 回宫格, 米字回宫格 and 四线三格 (for pinyin). You set the paper size, the cell size, the guides and the colours, see the sheet update as you go, and download a vector PDF with exact measurements: a 9 mm cell prints at 9 mm when the PDF is printed at 100%.

**Use it at <https://fayhen.github.io/gezi/>**, in English, Brazilian Portuguese or Simplified Chinese.

- No account, no email, no page limit and no watermark.
- Everything runs in the browser. Nothing is sent to a server, and the site works offline after the first visit.
- Any sheet fits in a link, so you can share the exact settings.
- A gallery of ready-made sheets, each with its PDF built in advance.

## Running it locally

You need **Node.js 24** and **pnpm 12**. The exact versions are in `.tool-versions` (read by [asdf](https://asdf-vm.com/) and [mise](https://mise.jdx.dev/)). If you don't use one of those, `corepack enable` installs the pnpm version pinned in `package.json`.

```sh
git clone https://github.com/Fayhen/gezi.git
cd gezi
pnpm install
pnpm dev
```

The site opens at <http://localhost:4321/gezi/>.

Before starting, `pnpm dev` and `pnpm build` generate the font subsets, the ready-made PDFs, the Open Graph images and the PWA icons into `public/`. That takes a little while the first time. These files are not committed. If you only need the fonts, `pnpm fonts` builds them alone.

### Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Generates the assets and starts the dev server |
| `pnpm build` | Generates the assets and builds the static site into `dist/` |
| `pnpm preview` | Serves `dist/` as it will be published |
| `pnpm test` | Unit and golden tests (Vitest) |
| `pnpm test:e2e` | End-to-end tests (Playwright) against a fresh production build |
| `pnpm lint` | Biome and `astro check` |
| `pnpm format` | Applies Biome's fixes and formatting |
| `pnpm check:bundle` | Checks the PDF worker against its size budget |
| `pnpm pdf:goldens` | Writes the golden PDFs to `out/print/` for checking on paper |

The first time you run the end-to-end tests, install their browser:

```sh
pnpm exec playwright install --with-deps chromium
```

CI runs `lint`, `test`, `test:e2e` and `check:bundle` on every pull request. Every push to `main` deploys to GitHub Pages.

## How the code is organised

```text
src/
├─ core/     # pure TypeScript in millimetres: config schema, layout engine, presets. No DOM.
├─ render/   # turns a layout into SVG (preview) or PDF (Web Worker, pdf-lib)
├─ ui/       # the editor, a Preact island
├─ i18n/     # messages for en, pt-BR and zh-Hans
├─ pages/    # Astro routes: editor, gallery, templates, guides
└─ styles/   # CSS built on the design tokens
scripts/     # build steps: font subsets, ready-made PDFs, bundle check
tests/       # unit/, golden/ and e2e/
docs/specs/  # the specification (in Portuguese)
docs/design/ # the visual reference: tokens, screens and icons
```

The core works only in millimetres. Points are used only inside the PDF renderer, so the same layout drives the SVG preview and the PDF.

## License

The code is under the [MIT License](LICENSE). The bundled fonts, Source Sans 3, LXGW WenKai, LXGW WenKai GB and Noto Sans SC, are under the SIL Open Font License 1.1. Credits for every font and library are on the site's [licenses page](https://fayhen.github.io/gezi/en/licenses/).
