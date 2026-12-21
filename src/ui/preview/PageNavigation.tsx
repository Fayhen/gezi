import { useLayoutEffect, useRef, useState } from 'preact/hooks';

import type { Page } from '@/core/scene/types';
import type { SvgStyles } from '@/render/svg';
import { useI18n } from '@/ui/context';
import { Icon } from '@/ui/icons/Icon';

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
                aria-current={index === selected ? 'page' : undefined}
                onClick={() => onSelect(index)}
              >
                <SheetPreview page={page} styles={styles} class="gz-page-thumbnail-sheet" />
                <span class="gz-page-thumbnail-label">
                  {t(m.preview.pageNumber, { page: number })}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

type PageStepperProps = {
  id: string;
  count: string;
  selected: number;
  total: number;
  open: boolean;
  onToggle: () => void;
  onSelect: (index: number) => void;
};

function PageStepper({ id, count, selected, total, open, onToggle, onSelect }: PageStepperProps) {
  const { m } = useI18n();
  const isFirst = selected === 0;
  const isLast = selected === total - 1;
  return (
    <fieldset class="gz-toolbar-group gz-page-stepper" aria-label={m.preview.pages}>
      <button
        type="button"
        class="gz-icon-button"
        aria-label={m.preview.previousPage}
        aria-disabled={isFirst ? 'true' : undefined}
        onClick={() => !isFirst && onSelect(selected - 1)}
      >
        <Icon name="chevronLeft" />
      </button>
      <button
        type="button"
        class="gz-toolbar-toggle gz-page-count"
        aria-expanded={open ? 'true' : 'false'}
        aria-controls={id}
        onClick={onToggle}
      >
        {count}
        <Icon name="chevronDown" size={18} class="gz-page-count-chevron" />
      </button>
      <button
        type="button"
        class="gz-icon-button"
        aria-label={m.preview.nextPage}
        aria-disabled={isLast ? 'true' : undefined}
        onClick={() => !isLast && onSelect(selected + 1)}
      >
        <Icon name="chevronRight" />
      </button>
    </fieldset>
  );
}

type PageNavigationProps = {
  id: string;
  pages: Page[];
  styles: SvgStyles;
  selected: number;
  onSelect: (index: number) => void;
  info: string;
  count: string;
};

export function PageNavigation({ id, info, count, ...thumbnails }: PageNavigationProps) {
  const { m, t, num } = useI18n();
  const [open, setOpen] = useState(false);
  const total = thumbnails.pages.length;
  const hasManyPages = total > 1;
  const showThumbnails = hasManyPages && open;

  return (
    <div class="gz-page-nav">
      <p class="gz-page-info">
        <span class="gz-page-info-long">{info}</span>
        <span class="gz-page-info-short">{count}</span>
      </p>
      {hasManyPages && (
        <>
          <PageStepper
            id={id}
            count={count}
            selected={thumbnails.selected}
            total={total}
            open={showThumbnails}
            onToggle={() => setOpen(!open)}
            onSelect={thumbnails.onSelect}
          />
          <span class="gz-visually-hidden" aria-live="polite">
            {t(m.preview.pageNumber, { page: num(thumbnails.selected + 1) })}
          </span>
        </>
      )}
      {showThumbnails && <PageThumbnails id={id} {...thumbnails} />}
    </div>
  );
}
