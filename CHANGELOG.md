# Changelog

## [1.4.0](https://github.com/Fayhen/gezi/compare/v1.3.0...v1.4.0) (2026-12-23)


### Features

* **calligraphy:** add a button to fill the page with each character ([25be2e1](https://github.com/Fayhen/gezi/commit/25be2e1614eeb0711c9a8a5139422843acbdf5af))
* **calligraphy:** add a button to fill the page with each character ([986be8a](https://github.com/Fayhen/gezi/commit/986be8adc7d500588c0ab0b428201ffa966450e0)), refs [#64](https://github.com/Fayhen/gezi/issues/64)
* **fonts:** write interface Hanzi in LXGW WenKai GB, served as Gezi Kai ([7db9360](https://github.com/Fayhen/gezi/commit/7db936003ea15d60824f23ecba8a270a8d31fd70))
* **fonts:** write interface Hanzi in LXGW WenKai GB, served as Gezi Kai ([30971c1](https://github.com/Fayhen/gezi/commit/30971c11165e493ab928d460090d4fd4205d4db8)), refs [#68](https://github.com/Fayhen/gezi/issues/68)
* **preview:** step through pages with a stepper like the zoom ([30d26c8](https://github.com/Fayhen/gezi/commit/30d26c83de279aaf89231dfdd90e7331ece2d868))


### Bug Fixes

* **calligraphy:** draw the model in LXGW WenKai GB, the mainland forms ([38ec579](https://github.com/Fayhen/gezi/commit/38ec579e785b1f994917da9e5191ff6abbac2184))
* **calligraphy:** draw the model in LXGW WenKai GB, the mainland forms ([3bb2eb9](https://github.com/Fayhen/gezi/commit/3bb2eb9e02891ace071da95269e26c2b25e9ce44)), refs [#62](https://github.com/Fayhen/gezi/issues/62)
* **calligraphy:** keep "Fill the page" available while a field is invalid ([aa8194e](https://github.com/Fayhen/gezi/commit/aa8194eead488d29e8d054d32346b3082ae0f994))
* **fonts:** fail loudly on unexpected font inputs and check known reserved names ([8c8abb3](https://github.com/Fayhen/gezi/commit/8c8abb30c299fcf0ccb9a59d3bf76015af187770))
* **fonts:** serve the interface font to the browser as Gezi Sans too ([921d493](https://github.com/Fayhen/gezi/commit/921d493f90e4310d89eb53640f12487099a11288))
* **fonts:** serve the Source Sans 3 cuts as Gezi Sans ([bbdd12b](https://github.com/Fayhen/gezi/commit/bbdd12b7c770a0ce33f79665e388af1322c828f9))
* **fonts:** write the OFL into the metadata of every font the build makes ([76506e7](https://github.com/Fayhen/gezi/commit/76506e78eca803698284e1c971c4880cc5d09c14))
* **i18n:** apply the second review of the Chinese texts ([2afca3a](https://github.com/Fayhen/gezi/commit/2afca3ad831ef6fab971df7a817ad0cad95553b0))
* **i18n:** apply the second review of the Chinese texts ([d21acf4](https://github.com/Fayhen/gezi/commit/d21acf49618154dc0957edf48e2a1a6fdfffd201)), refs [#59](https://github.com/Fayhen/gezi/issues/59)
* **licenses:** describe the modified fonts and stop citing the LXGW name as reserved for web cuts ([5a01cf1](https://github.com/Fayhen/gezi/commit/5a01cf1159153ba715f333f48f7a469211da834f))
* **licenses:** serve the OFL with the copyright notice of every font ([1853aff](https://github.com/Fayhen/gezi/commit/1853aff433f42fb9bd3219351c8a61376ef15623))
* **offline:** precache the Gezi Sans and Gezi Kai font files ([ef54bdb](https://github.com/Fayhen/gezi/commit/ef54bdb8e0e7e336ac70b21908637a4061e98000))
* **preview:** keep the full-screen toolbar labels on one line at 320 px ([7a1cb50](https://github.com/Fayhen/gezi/commit/7a1cb50d5de2a10519e119bdd72c9a8e843b4061))
* **preview:** keep the Pages button at 44 px when the thumbnails overflow ([7f0c097](https://github.com/Fayhen/gezi/commit/7f0c0976e2b3b86f62098a7015a03c9d41fe12e8))
* **preview:** share the selected page between the preview and full screen ([d65c675](https://github.com/Fayhen/gezi/commit/d65c6751739131d61f0a8b49f1e97509f8dfa33f))
* **preview:** show every page of a multi-page sheet ([0fc4f91](https://github.com/Fayhen/gezi/commit/0fc4f911ba079a951e7920c1eda8e31adf15bc28))
* **preview:** show the full page label under each thumbnail ([dd1b348](https://github.com/Fayhen/gezi/commit/dd1b34839ccd340843bb813d921182947445c368))
* **preview:** show the other pages as thumbnails on request ([0dfb1fa](https://github.com/Fayhen/gezi/commit/0dfb1fa46c183e986d7d681b46a8bb1fcc937be9)), refs [#63](https://github.com/Fayhen/gezi/issues/63)
* **ui:** keep focused controls clear of the action bar in the phone drawer ([575106d](https://github.com/Fayhen/gezi/commit/575106db182dac75e8939f596dbca2aaad9fdfe5))
* **ui:** keep focused controls clear of the action bar in the phone drawer ([7e77ce4](https://github.com/Fayhen/gezi/commit/7e77ce4891c91cde057f76da2685304464559342)), refs [#72](https://github.com/Fayhen/gezi/issues/72)
* **ui:** unblock the download when a button replaces an unreadable number ([e0f19cb](https://github.com/Fayhen/gezi/commit/e0f19cbf0dfaf8d574fbe64b1f7c08b5f0a62fe1))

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
