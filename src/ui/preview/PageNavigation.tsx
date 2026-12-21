import { useLayoutEffect, useRef, useState } from 'preact/hooks';

import type { Page } from '@/core/scene/types';
import type { SvgStyles } from '@/render/svg';
import { useI18n } from '@/ui/context';

import { SheetPreview } from './SheetPreview';

type PageThumbnailsProps = {
  id: string;
  pages: Page[];
  styles: SvgStyles;
  selected: number;
  onSelect: (index: number) => void;
};

function PageThumbnails({ id, pages, styles, selected, onSelect }: PageThumbnailsProps) {
  const { m, t, num } = useI18n();
  const list = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, []);

  return (
    <nav ref={list} id={id} class="gz-page-thumbnails" aria-label={m.preview.pageList}>
      <ol class="gz-page-thumbnail-list">
        {pages.map((page, index) => {
          const number = num(index + 1);
          return (
            <li key={number}>
              <button
                type="button"
                class="gz-page-thumbnail"
                aria-label={t(m.preview.pageNumber, { page: number })}
                aria-current={index === selected ? 'page' : undefined}
                onClick={() => onSelect(index)}
              >
                <SheetPreview page={page} styles={styles} class="gz-page-thumbnail-sheet" />
                <span class="gz-page-thumbnail-number" aria-hidden="true">
                  {number}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

type PageNavigationProps = {
  id: string;
  pages: Page[];
  styles: SvgStyles;
  selected: number;
  onSelect: (index: number) => void;
  info: string;
  shortInfo: string;
};

export function PageNavigation({ id, info, shortInfo, ...thumbnails }: PageNavigationProps) {
  const { m } = useI18n();
  const [open, setOpen] = useState(false);
  const hasManyPages = thumbnails.pages.length > 1;
  const showThumbnails = hasManyPages && open;

  return (
    <div class="gz-page-nav">
      <p class="gz-page-info">
        <span class="gz-page-info-long">{info}</span>
        <span class="gz-page-info-short">{shortInfo}</span>
      </p>
      {hasManyPages && (
        <button
          type="button"
          class="gz-toolbar-toggle gz-raised-button gz-pages-toggle"
          aria-expanded={showThumbnails ? 'true' : 'false'}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          {m.preview.pages}
        </button>
      )}
      {showThumbnails && <PageThumbnails id={id} {...thumbnails} />}
    </div>
  );
}
