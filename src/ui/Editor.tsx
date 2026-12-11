import { effect } from '@preact/signals';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';

import type { Locale, Messages } from '@/i18n';

import { ActionTray } from './actions/ActionTray';
import {
  createI18n,
  createPreviewPrefs,
  EditorContext,
  type Editor as EditorModel,
  I18nContext,
} from './context';
import { calligraphyEnabled, hasTraceFragment } from './labs';
import { ControlPanel, type PanelSection } from './panel/ControlPanel';
import { AdvancedSection } from './panel/sections/AdvancedSection';
import { GridSection } from './panel/sections/GridSection';
import { HeaderSection } from './panel/sections/HeaderSection';
import { LinesSection, linesSummary } from './panel/sections/LinesSection';
import { PageSection } from './panel/sections/PageSection';
import { PinyinSection } from './panel/sections/PinyinSection';
import { PresetSection } from './panel/sections/PresetSection';
import { PreviewViewport } from './preview/PreviewViewport';
import { useHeaderFont } from './preview/use-header-font';
import { createEditorState, openInitialSheet, sheetAddress } from './state/editor-state';
import { browserStorage, defaultPreviewPrefs, editorStorage } from './state/storage';
import { MOBILE_QUERY } from './use-media-query';

type EditorProps = { locale: Locale; messages: Messages };

const OPEN_ON_DESKTOP = ['model', 'grid'] as const;
const FIRST_TAB = 'grid';

function useEditorModel(messages: Messages): EditorModel {
  return useMemo(() => {
    const storage = editorStorage(typeof window === 'undefined' ? undefined : browserStorage());
    return {
      state: createEditorState({ headerLabels: messages.headerLabels }),
      storage,
      preview: createPreviewPrefs({ rulers: true, unit: 'mm' }),
    };
  }, [messages]);
}

type CalligraphyUi = typeof import('./calligraphy/calligraphy-section');

// O modo caligrafia inteiro (runtime, seção Caracteres, páginas calculadas e o CSS deles) é um
// chunk só, baixado com o opt-in.
function useCalligraphy(state: EditorModel['state'], enabled: boolean): CalligraphyUi | undefined {
  const [ui, setUi] = useState<CalligraphyUi | undefined>(undefined);
  useEffect(() => {
    if (!enabled) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    import('./calligraphy/calligraphy-section').then(
      (module) => {
        if (cancelled) return;
        stop = module.startCalligraphy(state);
        // Sem o CSS, a seção aparece crua e a pílula de carregamento da prévia empurra a folha.
        module
          .loadSectionStyles()
          .catch(() => undefined)
          .then(() => {
            if (!cancelled) setUi(module);
          });
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [state, enabled]);
  return ui;
}

// Depois da hidratação: a URL (ou a última folha) substitui o padrão renderizado no build,
// e daí em diante cada mudança vai para a URL e para o localStorage.
// Sem texto de caligrafia, a URL mantém outro fragmento (a âncora do link de pular).
function hashFor(fragment: string): string {
  if (fragment) return `#${fragment}`;
  return hasTraceFragment(location.hash) ? '' : location.hash;
}

// Colar um link que só muda o #t= não recarrega a página; recarregar abre o texto novo.
function reloadOnNewText(state: EditorModel['state']): () => void {
  const onHashChange = () => {
    if (hasTraceFragment(location.hash) && location.hash.slice(1) !== state.fragment.value) {
      location.reload();
    }
  };
  addEventListener('hashchange', onHashChange);
  return () => removeEventListener('hashchange', onHashChange);
}

// Antes da primeira pintura: as réguas só aparecem depois de medir a prévia, e carregar a
// preferência num useEffect as mostrava por um quadro no celular, redimensionando a folha.
function usePreviewPrefs({ storage, preview }: EditorModel) {
  useLayoutEffect(() => {
    const drawerLayout = matchMedia(MOBILE_QUERY).matches;
    preview.value = storage.previewPrefs(defaultPreviewPrefs({ drawerLayout }));
  }, [storage, preview]);
}

function useSheetSync({ state, storage }: EditorModel, onCalligraphy: (on: boolean) => void) {
  useEffect(() => {
    const calligraphy = calligraphyEnabled(location.search, location.hash, browserStorage());
    openInitialSheet(state, location.search, storage.lastSheet(), location.hash);
    onCalligraphy(calligraphy);
    const stopSync = effect(() => {
      const query = state.query.value;
      const fragment = state.fragment.value;
      // Sem o opt-in o texto guardado continua guardado, só não vai para a URL.
      const shown = calligraphy ? fragment : '';
      history.replaceState(history.state, '', `${location.pathname}?${query}${hashFor(shown)}`);
      storage.saveSheet(sheetAddress(query, fragment));
    });
    const stopReload = reloadOnNewText(state);
    return () => {
      stopSync();
      stopReload();
    };
  }, [state, storage, onCalligraphy]);
}

export default function Editor({ locale, messages }: EditorProps) {
  const i18n = useMemo(() => createI18n(locale, messages), [locale, messages]);
  const editor = useEditorModel(messages);
  const [drawerExpanded, setDrawerExpanded] = useState(false);
  const [calligraphy, setCalligraphy] = useState(false);
  const fullscreen = useRef<HTMLDialogElement>(null);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  usePreviewPrefs(editor);
  useSheetSync(editor, setCalligraphy);
  useHeaderFont(editor.state);
  const calligraphyUi = useCalligraphy(editor.state, calligraphy);

  const { m, plural, num, t } = i18n;
  const config = editor.state.draft.value;
  const { header, pinyin, page, counter } = config;
  const orientation = m.page[page.orientation];
  const sections: PanelSection[] = [
    { id: 'model', title: m.panel.sections.model, content: <PresetSection /> },
    ...(calligraphyUi
      ? [
          {
            id: 'characters',
            title: m.panel.sections.characters,
            summary: calligraphyUi.charactersSummary(
              config,
              editor.state.scene.value.summary.characters,
              i18n,
            ),
            content: <calligraphyUi.CharactersSection />,
          },
        ]
      : []),
    { id: 'grid', title: m.panel.sections.grid, content: <GridSection /> },
    {
      id: 'lines',
      title: m.panel.sections.lines,
      summary: linesSummary(config.style, m),
      content: <LinesSection />,
    },
    {
      id: 'pinyin',
      title: m.panel.sections.pinyin,
      summary: pinyin.enabled
        ? t(m.units.valueWithUnit, { value: num(pinyin.height), unit: m.units.mm })
        : m.panel.summaries.off,
      content: <PinyinSection />,
    },
    {
      id: 'header',
      title: m.panel.sections.header,
      summary:
        header.enabled && header.fields.length > 0
          ? plural(m.panel.summaries.fields, header.fields.length)
          : m.panel.summaries.noFields,
      content: <HeaderSection />,
    },
    {
      id: 'page',
      title: m.panel.sections.page,
      summary: counter.enabled
        ? t(m.panel.summaries.pageWithCounter, {
            paper: page.size,
            orientation,
            every: num(counter.every),
          })
        : t(m.panel.summaries.page, { paper: page.size, orientation }),
      content: <PageSection computedPages={calligraphyUi?.ComputedPages} />,
    },
    {
      id: 'advanced',
      title: m.panel.sections.advanced,
      summary: m.panel.summaries.advanced,
      content: <AdvancedSection />,
    },
  ];

  const openFullscreen = () => {
    setFullscreenOpen(true);
    fullscreen.current?.showModal();
  };
  const closeFullscreen = () => fullscreen.current?.close();

  return (
    <I18nContext.Provider value={i18n}>
      <EditorContext.Provider value={editor}>
        <div
          class="gz-editor"
          data-drawer={drawerExpanded ? 'expanded' : 'collapsed'}
          data-calligraphy={calligraphy ? '' : undefined}
        >
          <ControlPanel
            sections={sections}
            initiallyOpen={OPEN_ON_DESKTOP}
            initialTab={FIRST_TAB}
            revealSection={
              editor.state.notice.value?.kind === 'replaced-by-link' ? 'model' : undefined
            }
            drawerExpanded={drawerExpanded}
            onDrawerToggle={() => setDrawerExpanded(!drawerExpanded)}
          />
          <main id="gz-preview" class="gz-stage" aria-label={m.preview.label}>
            <PreviewViewport variant="stage" onOpenFullscreen={openFullscreen} />
          </main>
          <ActionTray />
          <dialog
            ref={fullscreen}
            class="gz-fullscreen"
            aria-label={m.preview.label}
            onClose={() => setFullscreenOpen(false)}
          >
            {fullscreenOpen && <PreviewViewport variant="fullscreen" onClose={closeFullscreen} />}
          </dialog>
        </div>
      </EditorContext.Provider>
    </I18nContext.Provider>
  );
}
