import calligraphyCss from '@/styles/calligraphy-section.css?url';
import { loadStylesheet } from '@/ui/stylesheet';

export { CharactersSection } from '@/ui/panel/sections/CharactersSection';

export { ComputedPages } from './ComputedPages';
export { startCalligraphy } from './calligraphy-runtime';
export { charactersSummary } from './characters-panel';

// O nome do arquivo dá o nome do chunk (calligraphy-section.*.js), que leva todo o modo: o service
// worker deixa fora do pré-cache tudo o que começa com calligraphy-.
export function loadSectionStyles(): Promise<void> {
  return loadStylesheet(calligraphyCss);
}
