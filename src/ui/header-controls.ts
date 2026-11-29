import { isLocale, LOCALE_STORAGE_KEY } from '../i18n/locales';
import { effectiveTheme, THEME_STORAGE_KEY } from './theme';

function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sem armazenamento (modo privado): a escolha vale só nesta página.
  }
}

// Os menus são <details> e abrem sem JavaScript; o script só fecha com Esc, clique fora ou
// foco fora, e guarda a escolha de idioma.
function setUpDisclosure(menu: HTMLDetailsElement): void {
  const summary = menu.querySelector('summary');
  const close = () => {
    menu.open = false;
  };
  menu.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !menu.open) return;
    close();
    summary?.focus();
  });
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target as Node)) close();
  });
  menu.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget as Node)) close();
  });
}

function setUpLanguageLinks(menu: HTMLElement): void {
  for (const link of menu.querySelectorAll<HTMLAnchorElement>('a[data-locale]')) {
    link.addEventListener('click', () => {
      const locale = link.dataset.locale;
      if (isLocale(locale)) remember(LOCALE_STORAGE_KEY, locale);
      link.href = `${link.pathname}${location.search}`;
    });
  }
}

function setUpThemeToggle(toggle: HTMLButtonElement): void {
  const root = document.documentElement;
  const prefersDark = matchMedia('(prefers-color-scheme: dark)');
  const refresh = () => {
    const theme = effectiveTheme(root, prefersDark.matches);
    toggle.setAttribute(
      'aria-label',
      (theme === 'dark' ? toggle.dataset.labelToLight : toggle.dataset.labelToDark) ?? '',
    );
  };
  toggle.addEventListener('click', () => {
    const next = effectiveTheme(root, prefersDark.matches) === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    remember(THEME_STORAGE_KEY, next);
    refresh();
  });
  prefersDark.addEventListener('change', refresh);
  refresh();
}

export function setUpHeader(): void {
  for (const menu of document.querySelectorAll<HTMLDetailsElement>('details[data-disclosure]')) {
    setUpDisclosure(menu);
  }
  for (const menu of document.querySelectorAll<HTMLElement>('[data-lang-menu]')) {
    setUpLanguageLinks(menu);
  }
  for (const toggle of document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')) {
    setUpThemeToggle(toggle);
  }
}
