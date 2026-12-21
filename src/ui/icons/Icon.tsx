import type { GridKind } from '@/core/config/schema';

import fang from './grid/fang.svg?raw';
import huigong from './grid/huigong.svg?raw';
import jing from './grid/jing.svg?raw';
import mi from './grid/mi.svg?raw';
import mihuigong from './grid/mihuigong.svg?raw';
import none from './grid/none.svg?raw';
import tian from './grid/tian.svg?raw';

const PATHS = {
  globe:
    'M12 3.75a8.25 8.25 0 1 0 0 16.5 8.25 8.25 0 0 0 0-16.5ZM3.75 12h16.5M12 3.75c2.2 2.3 3.3 5 3.3 8.25s-1.1 5.95-3.3 8.25M12 3.75C9.8 6.05 8.7 8.75 8.7 12s1.1 5.95 3.3 8.25',
  chevronDown: 'm7 10 5 5 5-5',
  chevronRight: 'm10 7 5 5-5 5',
  chevronLeft: 'm14 7-5 5 5 5',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  pencil: 'M4 20h4L19 9l-4-4L4 16Z',
  menu: 'M4.75 7h14.5M4.75 12h14.5M4.75 17h14.5',
  moon: 'M19.5 14.6A7.6 7.6 0 0 1 9.4 4.5a7.6 7.6 0 1 0 10.1 10.1Z',
  sun: 'M12 8.25a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5ZM12 2.75v2M12 19.25v2M2.75 12h2M19.25 12h2M5.46 5.46l1.41 1.41M17.13 17.13l1.41 1.41M5.46 18.54l1.41-1.41M17.13 6.87l1.41-1.41',
  code: 'm8.5 7.5-4.5 4.5 4.5 4.5M15.5 7.5l4.5 4.5-4.5 4.5M13.5 5.5l-3 13',
  minus: 'M6 12h12',
  galleryMore: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM16.75 13.5v6.5M13.5 16.75h6.5',
  galleryLess: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 16.75h6.5',
  plus: 'M12 6v12M6 12h12',
  expand: 'M4.75 9.25v-4.5h4.5M19.25 9.25v-4.5h-4.5M4.75 14.75v4.5h4.5M19.25 14.75v4.5h-4.5',
  close: 'm6.5 6.5 11 11M17.5 6.5l-11 11',
  link: 'M10.5 13.5a3.5 3.5 0 0 0 5 0l3-3a3.54 3.54 0 0 0-5-5l-1 1M13.5 10.5a3.5 3.5 0 0 0-5 0l-3 3a3.54 3.54 0 0 0 5 5l1-1',
  check: 'm5.5 12.5 4 4 9-9',
  print:
    'M7.25 9V3.75h9.5V9M7.25 17.25h-2.5a1 1 0 0 1-1-1v-6.25a1 1 0 0 1 1-1h14.5a1 1 0 0 1 1 1v6.25a1 1 0 0 1-1 1h-2.5M7.25 14.25h9.5v6h-9.5z',
  download: 'M12 3.75v11M7.5 10.25 12 14.75l4.5-4.5M4.75 19.25h14.5',
  warning: 'M12 4.25 2.9 19.25h18.2L12 4.25ZM12 10v4.25M12 16.5v.5',
  error: 'M12 3.75a8.25 8.25 0 1 0 0 16.5 8.25 8.25 0 0 0 0-16.5ZM12 7.75v5.25M12 15.5v.5',
  portrait: 'M7.25 3.75h9.5v16.5h-9.5z',
  landscape: 'M3.75 7.25h16.5v9.5H3.75z',
  trash: 'M5 7h14M10 7V4.75h4V7M6.75 7l.75 12.25h9l.75-12.25',
  upload: 'M12 14.75v-11M7.5 8.25 12 3.75l4.5 4.5M4.75 19.25h14.5',
  restore: 'M4.75 8.5a7.75 7.75 0 1 1-.5 6M4.75 4v4.5h4.5',
} as const;

export type IconName = keyof typeof PATHS;

type IconProps = { name: IconName; size?: number; class?: string };

export function Icon({ name, size = 20, class: className }: IconProps) {
  return (
    <svg
      class={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

const GRID_ICONS: Record<GridKind, string> = { fang, tian, mi, jing, huigong, mihuigong, none };

export function GridIcon({ kind, size = 24 }: { kind: GridKind; size?: number }) {
  return (
    <span
      class="gz-grid-icon"
      style={{ width: `${size}px`, height: `${size}px` }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: GRID_ICONS[kind] }}
    />
  );
}
