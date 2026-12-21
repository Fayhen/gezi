import { useLayoutEffect, useRef, useState } from 'preact/hooks';

import type { SheetConfig } from '@/core/config/schema';
import type { Page } from '@/core/scene/types';
import { useEditor, useI18n } from '@/ui/context';
import { Icon } from '@/ui/icons/Icon';
import { previewAlt } from '@/ui/sheet-text';
import type { PreviewUnit } from '@/ui/state/storage';

import { PageNavigation } from './PageNavigation';
import { PreviewRulerControls } from './PreviewRulerControls';
import { clampedPage } from './page-selection';
import { Ruler } from './Rulers';
import { SheetPreview } from './SheetPreview';
import { CSS_PX_PER_MM, fitZoom, type Zoom, zoomIn, zoomOut } from './zoom';

const RULER_SPACE = 26;
const PERCENT = 100;
const MM_PER_INCH = 25.4;

type Size = { width: number; height: number };

function contentBox(element: HTMLElement): Size {
  const style = getComputedStyle(element);
  const horizontal = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
  const vertical = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
  return { width: element.clientWidth - horizontal, height: element.clientHeight - vertical };
}

type PreviewViewportProps = {
  variant: 'stage' | 'fullscreen';
  onOpenFullscreen?: () => void;
  onClose?: () => void;
};

type LayoutInputs = {
  measured: boolean;
  showRulers: boolean;
  sheetWidth: number;
  sheetHeight: number;
  page: Page;
};

function sheetLayoutStyle({ measured, showRulers, sheetWidth, sheetHeight, page }: LayoutInputs) {
  if (!measured) return { width: `min(100%, ${page.width}mm)` };
  const rulerTrack = showRulers ? '20px ' : '';
  return {
    gridTemplateColumns: `${rulerTrack}${sheetWidth}px`,
    gridTemplateRows: `${rulerTrack}${sheetHeight}px`,
  };
}

type ZoomControlsProps = { scale: number; zoom: Zoom; onZoom: (zoom: Zoom) => void };

function ZoomControls({ scale, zoom, onZoom }: ZoomControlsProps) {
  const { m, t, num } = useI18n();
  return (
    <fieldset class="gz-toolbar-group gz-zoom" aria-label={m.preview.zoom}>
      <button
        type="button"
        class="gz-icon-button"
        aria-label={m.preview.zoomOut}
        onClick={() => onZoom(zoomOut(scale))}
      >
        <Icon name="minus" />
      </button>
      <output class="gz-zoom-level" aria-live="polite">
        {t(m.preview.zoomLevel, { percent: num(Math.round(scale * PERCENT)) })}
      </output>
      <button
        type="button"
        class="gz-icon-button"
        aria-label={m.preview.zoomIn}
        onClick={() => onZoom(zoomIn(scale))}
      >
        <Icon name="plus" />
      </button>
      <span class="gz-toolbar-divider" aria-hidden="true" />
      <button
        type="button"
        class="gz-toolbar-toggle"
        aria-pressed={zoom === 'fit' ? 'true' : 'false'}
        onClick={() => onZoom('fit')}
      >
        {m.preview.fit}
      </button>
    </fieldset>
  );
}

type Margins = SheetConfig['page']['margins'];

type PreviewRulersProps = { page: Page; margins: Margins; pxPerMm: number; unit: PreviewUnit };

function PreviewRulers({ page, margins, pxPerMm, unit }: PreviewRulersProps) {
  const { m } = useI18n();
  return (
    <>
      <span class="gz-ruler-corner" aria-hidden="true">
        {unit === 'in' ? m.units.in : m.units.mm}
      </span>
      <Ruler
        orientation="horizontal"
        lengthMm={page.width}
        startMarginMm={margins.left}
        endMarginMm={margins.right}
        pxPerMm={pxPerMm}
        unit={unit}
      />
      <Ruler
        orientation="vertical"
        lengthMm={page.height}
        startMarginMm={margins.top}
        endMarginMm={margins.bottom}
        pxPerMm={pxPerMm}
        unit={unit}
      />
    </>
  );
}

export function PreviewViewport({ variant, onOpenFullscreen, onClose }: PreviewViewportProps) {
  const i18n = useI18n();
  const { m, t, num } = i18n;
  const { state, preview, selectedPage } = useEditor();
  const scroller = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState<Size>({ width: 0, height: 0 });
  const [zoom, setZoom] = useState<Zoom>('fit');

  const config = state.config.value;
  const scene = state.scene.value;
  const pageIndex = clampedPage(selectedPage.value, scene.pages.length);
  const page = scene.pages[pageIndex];
  const { rulers, unit } = preview.value;
  const measured = available.width > 0 && available.height > 0;
  const showRulers = rulers && measured;
  const rulerSpace = showRulers ? RULER_SPACE : 0;

  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const measure = () => setAvailable(contentBox(element));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (!page) return null;

  const fitted = fitZoom(page, {
    width: available.width - rulerSpace,
    height: available.height - rulerSpace,
  });
  const scale = zoom === 'fit' ? fitted : zoom;
  const pxPerMm = scale * CSS_PX_PER_MM;
  const sheetWidth = page.width * pxPerMm;
  const sheetHeight = page.height * pxPerMm;
  const inches = unit === 'in';
  const dimension = (mm: number) => (inches ? num(mm / MM_PER_INCH, 2) : num(mm, 1));
  const { margins } = config.page;
  const pages = num(scene.summary.pages);
  const pageNumber = num(pageIndex + 1);

  return (
    <div class={`gz-viewport gz-viewport-${variant}`}>
      <div class="gz-preview-toolbar">
        <PageNavigation
          id={`gz-page-thumbnails-${variant}`}
          pages={scene.pages}
          styles={config.style}
          selected={pageIndex}
          onSelect={(index) => {
            selectedPage.value = index;
          }}
          info={t(m.preview.pageInfo, {
            page: pageNumber,
            pages,
            paper: config.page.size,
            width: dimension(page.width),
            height: dimension(page.height),
            unit: inches ? m.units.in : m.units.mm,
          })}
          count={t(m.preview.pageCount, { page: pageNumber, pages })}
        />
        <div class="gz-preview-tools">
          <ZoomControls scale={scale} zoom={zoom} onZoom={setZoom} />
          {variant === 'stage' && (
            <div class="gz-desktop-only">
              <PreviewRulerControls variant="toolbar" />
            </div>
          )}
          {variant === 'stage' && onOpenFullscreen && (
            <button
              type="button"
              class="gz-icon-button gz-raised-button gz-mobile-only"
              aria-label={m.preview.fullscreen}
              onClick={onOpenFullscreen}
            >
              <Icon name="expand" />
            </button>
          )}
          {variant === 'fullscreen' && onClose && (
            <button
              type="button"
              class="gz-icon-button gz-raised-button"
              aria-label={m.preview.closeFullscreen}
              onClick={onClose}
            >
              <Icon name="close" />
            </button>
          )}
        </div>
      </div>
      <div ref={scroller} class="gz-viewport-scroll" data-zoomed={zoom === 'fit' ? undefined : ''}>
        <div
          class="gz-sheet-layout"
          style={sheetLayoutStyle({ measured, showRulers, sheetWidth, sheetHeight, page })}
        >
          {showRulers && (
            <PreviewRulers page={page} margins={margins} pxPerMm={pxPerMm} unit={unit} />
          )}
          <SheetPreview
            page={page}
            styles={config.style}
            label={previewAlt(i18n, config, scene.summary)}
            class="gz-sheet-main"
          />
          {state.modelFontLoading.value && (
            // A seção Caracteres anuncia o mesmo carregamento; aqui é só o sinal visual.
            <p class="gz-model-loading gz-loading" aria-hidden="true">
              {m.calligraphy.loadingModels}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
