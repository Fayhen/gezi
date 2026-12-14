# Changelog

## [1.3.1](https://github.com/Fayhen/gezi/compare/v1.3.0...v1.3.1) (2026-12-14)


### Bug Fixes

* **i18n:** apply the second review of the Chinese texts ([2afca3a](https://github.com/Fayhen/gezi/commit/2afca3ad831ef6fab971df7a817ad0cad95553b0))
* **i18n:** apply the second review of the Chinese texts ([d21acf4](https://github.com/Fayhen/gezi/commit/d21acf49618154dc0957edf48e2a1a6fdfffd201)), closes [#59](https://github.com/Fayhen/gezi/issues/59)

## [1.3.0](https://github.com/Fayhen/gezi/compare/v1.2.0...v1.3.0) (2026-12-11)


### Features

* **calligraphy:** load stroke data per character from the site ([216fb2e](https://github.com/Fayhen/gezi/commit/216fb2e7ee80cdf646c6a09c1e1be399b9ce1ee3))
* **calligraphy:** open the calligraphy mode to everyone ([14d107e](https://github.com/Fayhen/gezi/commit/14d107e586c189a538224bf65b18c77da9c0db6d))
* **calligraphy:** stroke order switch and messages with actions ([f39f502](https://github.com/Fayhen/gezi/commit/f39f502485b20d0d56fd8ef5002c697868dad6b2))
* **calligraphy:** warn about small stroke frames below a 6 mm band ([a24e842](https://github.com/Fayhen/gezi/commit/a24e842012e798ac6510ee5b9946d570c990ccd1))
* **config:** add optional strokeOrder to the trace config ([3f38a08](https://github.com/Fayhen/gezi/commit/3f38a089ed802aeb7f53591f43142ef3ed97c3c5))
* **core:** frame outline, band mask and stroke numbers ([67cb628](https://github.com/Fayhen/gezi/commit/67cb6281421ea61eb0c5f411003e995d13f690db))
* **core:** lay out stroke order frames in the pinyin band ([b8ad233](https://github.com/Fayhen/gezi/commit/b8ad2339c83a11652e6ee31609f026241294a3b1))
* **render:** draw filled stroke paths in the overlay ([664dfcb](https://github.com/Fayhen/gezi/commit/664dfcbf7d6fae8fb445ceea8881003c43648c14))
* **site:** credit the Arphic stroke data on the licenses page ([09fadeb](https://github.com/Fayhen/gezi/commit/09fadebf8c44ce9a64df57a3d5de9b8c8cb50e5e))


### Bug Fixes

* **calligraphy:** disable the stroke order switch in a one-column grid ([720719d](https://github.com/Fayhen/gezi/commit/720719dfe83bb6a631bb5d97e70ce8cb0951b7f6))
* **calligraphy:** one band message for pinyin and stroke order ([7142f30](https://github.com/Fayhen/gezi/commit/7142f3096734eaa2b2358e46179a43205fb7eb2f))
* **calligraphy:** show the offline error when the stroke index fails ([4c53e2d](https://github.com/Fayhen/gezi/commit/4c53e2d8deebfad9ab973e68df422719cacc86ad))
* **core:** extend the first row's band mask over the empty header bottom ([6e265c5](https://github.com/Fayhen/gezi/commit/6e265c53bca528d23891f9f14dec55e4bf098253))
* **core:** keep the band mask off the grid borders ([2f35675](https://github.com/Fayhen/gezi/commit/2f35675625b3bcdb31c7c825782f8bda05743641))
* **core:** keep the band mask off the whole neighbouring border ([5366fae](https://github.com/Fayhen/gezi/commit/5366faee3c765a491e7813cbd36f03c8360c78d3))
* **core:** offer more rows per character only when the text still fits ([7c3a0ca](https://github.com/Fayhen/gezi/commit/7c3a0cadae05ed95146b43b96c77a31ad8c7f2de))
* **core:** refuse unexpected stroke path commands instead of dropping them ([0094361](https://github.com/Fayhen/gezi/commit/009436162a54126ca94e63d98509f5243e7bf077))
* **site:** say that LXGW WenKai is embedded in PDFs too ([2c80206](https://github.com/Fayhen/gezi/commit/2c80206e9f231b0a67c5f8209a634216d352cc58))
* **sw:** keep the stroke data cache across deploys ([ad6e626](https://github.com/Fayhen/gezi/commit/ad6e626ef4df30c0e3c3ef659465126a5af4c08e))
* **ui:** show a loading line in the Characters section before its chunk ([c118f93](https://github.com/Fayhen/gezi/commit/c118f9343ef7070f51079417c77d75cd10ae2027))

## [1.2.0](https://github.com/Fayhen/gezi/compare/v1.1.0...v1.2.0) (2026-12-11)


### Features

* **calligraphy:** derive copy and row limits from the grid ([dc9930b](https://github.com/Fayhen/gezi/commit/dc9930b61cc56dfbb45379872812a2cef3cf6a11)), closes [#42](https://github.com/Fayhen/gezi/issues/42)
* **site:** show the app version in the footer and on the About page ([cf96c3a](https://github.com/Fayhen/gezi/commit/cf96c3a3a866412baa5356c85a8c0912a447071f)), closes [#51](https://github.com/Fayhen/gezi/issues/51)


### Bug Fixes

* **calligraphy:** name the jump to the limit and the single-column case ([c262787](https://github.com/Fayhen/gezi/commit/c26278748cce3a20a9d9b595205910b5de4387c2)), closes [#42](https://github.com/Fayhen/gezi/issues/42)
* **seo:** drop em dashes from page titles and visible copy ([38b9c82](https://github.com/Fayhen/gezi/commit/38b9c82711a1e43a559965df4756a219f51f2493)), closes [#40](https://github.com/Fayhen/gezi/issues/40)
* **site:** keep the GitHub link with the open-source section on About ([68030c5](https://github.com/Fayhen/gezi/commit/68030c56d2494fbc430763242a3c99a477107fb7)), closes [#51](https://github.com/Fayhen/gezi/issues/51)
* **ui:** link the header font CSS only when the sheet has a header ([a59e337](https://github.com/Fayhen/gezi/commit/a59e337ad190afb591b8b6b19ea88c0e2f936ec5)), closes [#34](https://github.com/Fayhen/gezi/issues/34)
* **ui:** load the preview ruler preference before the first paint ([aad3205](https://github.com/Fayhen/gezi/commit/aad320502353be276b5dcd771994a3bb1c21fbe0))
* **ui:** space the preview ruler labels by scale so they never overlap ([bbda77b](https://github.com/Fayhen/gezi/commit/bbda77b3d00674faaf2f316eec14f5efa8cbdafc))

## 1.1.0 (2026-12-08)

First versioned release, tagged after the fact on the merge of PR #39. Earlier work shipped without version numbers, and this entry sums it up by milestone.

### Features

* **v1.0 (M0 to M4):** editor with seven grid types, vector PDF in A4 and Letter, share links, a catalog of ready-made templates with their own pages and PDFs, in English, Portuguese and Simplified Chinese.
* **v1.1 (M5):** calligraphy sheets with model characters, grey copies and automatic pinyin.
