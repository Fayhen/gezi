export const THEME_STORAGE_KEY = 'gezi.theme';

export type Theme = 'light' | 'dark';

export function effectiveTheme(root: HTMLElement, prefersDark: boolean): Theme {
  const forced = root.dataset.theme;
  if (forced === 'light' || forced === 'dark') return forced;
  return prefersDark ? 'dark' : 'light';
}
