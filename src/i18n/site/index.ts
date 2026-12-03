import type { Locale } from '@/i18n/locales';

import { en, type SiteMessages } from './en';
import { ptBR } from './pt-BR';
import { zhHans } from './zh-Hans';

export type { SiteMessages } from './en';

const SITE_MESSAGES: Record<Locale, SiteMessages> = { en, 'pt-BR': ptBR, 'zh-Hans': zhHans };

// Textos das páginas do site, fora das mensagens do editor para não pesar na ilha.
export function siteMessagesFor(locale: Locale): SiteMessages {
  return SITE_MESSAGES[locale];
}
