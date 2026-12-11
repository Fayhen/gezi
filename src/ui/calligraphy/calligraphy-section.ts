import calligraphyCss from '@/styles/calligraphy-section.css?url';
import { loadStylesheet } from '@/ui/stylesheet';

export { CharactersSection } from '@/ui/panel/sections/CharactersSection';

export { ComputedPages } from './ComputedPages';
export { startCalligraphy } from './calligraphy-runtime';
export { charactersSummary } from './characters-panel';

// O nome do arquivo dá o nome do chunk (calligraphy-section.*.js), que leva todo o modo e que o
// scripts/check-bundle.mjs mede à parte.
export function loadSectionStyles(): Promise<void> {
  return loadStylesheet(calligraphyCss);
}
