import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { SheetConfig } from '../../../core/config/schema';
import { encodeConfig } from '../../../core/config/url';
import { layout } from '../../../core/layout';
import { PRESETS, resolvePreset } from '../../../core/presets';
import type { Page } from '../../../core/scene/types';
import { GRID_NAMES } from '../../../i18n/grid-names';
import { nameWords, presetDisplayName, presetFamily } from '../../../i18n/preset-names';
import { useEditor, useI18n } from '../../context';
import { Icon } from '../../icons/Icon';
import { SheetPreview } from '../../preview/SheetPreview';
import { MOBILE_QUERY, useMediaQuery } from '../../use-media-query';
import { featuredPresetIds } from '../featured-presets';

type Thumbnail = {
  id: string;
  config: SheetConfig;
  page: Page | undefined;
  pristineQuery: string;
  hanzi: string;
  hanziWords: string[];
  compositionGlyph: string | undefined;
};

const THUMBNAILS: readonly Thumbnail[] = PRESETS.map((preset) => {
  const config = resolvePreset(preset.id);
  const compactName = presetDisplayName(preset, config).compact;
  return {
    id: preset.id,
    config,
    page: layout(config).pages[0],
    pristineQuery: encodeConfig(config, preset.id),
    hanzi: compactName,
    hanziWords: nameWords(compactName),
    // Os dois 作文纸 só se distinguem pela grade (方 ou 田), como no design 01-editor.
    compositionGlyph:
      presetFamily(config) === 'composition' ? GRID_NAMES[config.grid.kind].glyph : undefined,
  };
});

const THUMBNAIL_BY_ID = new Map(THUMBNAILS.map((thumbnail) => [thumbnail.id, thumbnail]));

function featuredThumbnails(currentId: string): Thumbnail[] {
  return featuredPresetIds(currentId).flatMap((id) => THUMBNAIL_BY_ID.get(id) ?? []);
}

export function PresetSection() {
  const { m, t, num } = useI18n();
  const { state } = useEditor();
  const mobile = useMediaQuery(MOBILE_QUERY);
  const [showAll, setShowAll] = useState(false);
  const compact = !mobile;
  const thumbnails = compact && !showAll ? featuredThumbnails(state.presetId.value) : THUMBNAILS;

  return (
    <>
      <p id="gz-presets-help" class="gz-help">
        {m.presets.replaceHelp}
      </p>
      <ReplacedSheetNotice />
      <ul class="gz-presets" data-compact={compact ? '' : undefined} aria-label={m.presets.label}>
        {thumbnails.map((thumbnail) => (
          <li key={thumbnail.id}>
            <PresetButton thumbnail={thumbnail} compact={compact} />
          </li>
        ))}
        {compact && (
          <li key="toggle">
            <button
              type="button"
              class="gz-presets-toggle"
              aria-expanded={showAll ? 'true' : 'false'}
              aria-label={
                showAll ? undefined : t(m.presets.showAllLabel, { count: num(PRESETS.length) })
              }
              onClick={() => setShowAll((current) => !current)}
            >
              <Icon name={showAll ? 'galleryLess' : 'galleryMore'} size={20} />
              <span>{showAll ? m.presets.showLess : m.presets.showAll}</span>
            </button>
          </li>
        )}
      </ul>
    </>
  );
}

function ReplacedSheetNotice() {
  const { m } = useI18n();
  const { state } = useEditor();
  const notice = state.notice.value;
  const message = useRef<HTMLParagraphElement>(null);
  const restoring = useRef(false);

  // O botão some ao restaurar; o foco vai para a confirmação para não se perder no documento.
  useEffect(() => {
    if (restoring.current && notice?.kind === 'restored') message.current?.focus();
    restoring.current = false;
  }, [notice]);

  const restore = () => {
    restoring.current = true;
    state.restorePrevious();
  };

  return (
    <div role="status">
      {notice && (
        <p ref={message} class="gz-notice" tabIndex={-1}>
          <span>
            {notice.kind === 'replaced-by-template' && m.presets.replacedByTemplate}
            {notice.kind === 'replaced-by-link' && m.presets.replacedByLink}
            {notice.kind === 'restored' && m.presets.restored}
          </span>
          {notice.kind !== 'restored' && (
            <button type="button" class="gz-button gz-button-secondary" onClick={restore}>
              <Icon name="restore" />
              {notice.kind === 'replaced-by-template' ? m.presets.undo : m.presets.restoreLastSheet}
            </button>
          )}
        </p>
      )}
    </div>
  );
}

function PresetButton({ thumbnail, compact }: { thumbnail: Thumbnail; compact: boolean }) {
  const { m, t, num } = useI18n();
  const { state } = useEditor();
  const { id, config, page, pristineQuery, hanzi, hanziWords, compositionGlyph } = thumbnail;
  const names = m.presets.names as Record<string, string>;
  const name = names[id] ?? id;
  const selected = state.query.value === pristineQuery;
  const size =
    config.grid.kind === 'none' ? undefined : t(m.grid.quickSize, { size: num(config.grid.cell) });
  const measure =
    size && compositionGlyph
      ? t(m.presets.compactMeasure, { glyph: compositionGlyph, size })
      : size;
  return (
    <button
      type="button"
      class="gz-preset"
      aria-pressed={selected ? 'true' : 'false'}
      aria-describedby="gz-presets-help"
      title={compact ? name : undefined}
      onClick={() => state.pickPreset(id)}
    >
      {page && <SheetPreview page={page} styles={config.style} class="gz-preset-sheet" />}
      {compact ? (
        <>
          <span class="gz-preset-name gz-preset-hanzi gz-kai" lang="zh-Hans">
            {hanziWords.map((word, index) => (
              <Fragment key={word}>
                {index > 0 && <wbr />}
                {word}
              </Fragment>
            ))}
          </span>
          {name !== hanzi && <span class="gz-visually-hidden">{name}</span>}
          {measure && <span class="gz-preset-size">{measure}</span>}
        </>
      ) : (
        <>
          <span class="gz-preset-name">{name}</span>
          {size && <span class="gz-preset-size">{size}</span>}
        </>
      )}
    </button>
  );
}
