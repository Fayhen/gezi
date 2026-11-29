import { isLocale, LOCALE_STORAGE_KEY } from '../i18n/locales';
import { effectiveTheme, THEME_STORAGE_KEY } from './theme';

function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sem armazenamento (modo privado): a escolha vale só nesta página.
  }
}

function setUpLanguageMenu(menu: HTMLElement): void {
  const button = menu.querySelector('button');
  const list = menu.querySelector('ul');
  if (!button || !list) return;
  const links = [...list.querySelectorAll<HTMLAnchorElement>('a')];

  const setOpen = (open: boolean) => {
    button.setAttribute('aria-expanded', String(open));
    list.hidden = !open;
  };

  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    if (open) (links.find((link) => link.hasAttribute('aria-current')) ?? links[0])?.focus();
  });
  menu.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || list.hidden) return;
    setOpen(false);
    button.focus();
  });
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target as Node)) setOpen(false);
  });
  menu.addEventListener('focusout', (event) => {
    if (!menu.contains(event.relatedTarget as Node | null)) setOpen(false);
  });
  for (const link of links) {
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
  for (const menu of document.querySelectorAll<HTMLElement>('[data-lang-menu]')) {
    setUpLanguageMenu(menu);
  }
  for (const toggle of document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')) {
    setUpThemeToggle(toggle);
  }
}
