import { useEffect, useRef, useState } from 'preact/hooks';

import { GRID_NAMES } from '@/i18n/grid-names';
import { type PdfFile, requestPdf, warmUpPdfWorker } from '@/render/pdf-client';
import { type I18n, useEditor, useI18n } from '@/ui/context';
import { downloadBlob } from '@/ui/download';
import { Icon } from '@/ui/icons/Icon';
import { splitTemplate, summaryParts } from '@/ui/sheet-text';
import { delayedFlag } from '@/ui/state/pdf-progress';

const COPIED_MS = 2000;
const PERCENT = 100;

type Job = 'download' | 'print';

type Generation = {
  job: Job | undefined;
  showProgress: boolean;
  fraction: number;
  failed: boolean;
};

function useGeneration() {
  const { state } = useEditor();
  const [generation, setGeneration] = useState<Generation>({
    job: undefined,
    showProgress: false,
    fraction: 0,
    failed: false,
  });
  const flag = useRef(
    delayedFlag((showProgress) => setGeneration((current) => ({ ...current, showProgress }))),
  );

  const run = async (job: Job): Promise<PdfFile | undefined> => {
    setGeneration({ job, showProgress: false, fraction: 0, failed: false });
    flag.current.start();
    try {
      return await requestPdf(state.config.value, {
        ...state.layoutOptions.value,
        onProgress: (fraction) => setGeneration((current) => ({ ...current, fraction })),
      });
    } catch {
      setGeneration((current) => ({ ...current, failed: true }));
      return undefined;
    } finally {
      flag.current.stop();
      setGeneration((current) => ({ ...current, job: undefined, fraction: 1 }));
    }
  };
  return { generation, run };
}

function SummaryLine() {
  const i18n = useI18n();
  const { state } = useEditor();
  const config = state.config.value;
  const { template, params } = summaryParts(i18n, config, state.scene.value.summary);
  const gridName = GRID_NAMES[config.grid.kind].compact;
  return (
    <p class="gz-summary" aria-live="polite">
      {splitTemplate(template).map((part, index) => {
        if ('text' in part) {
          return part.text.split('·').map((piece, pieceIndex, pieces) => (
            <span key={`${index}-${pieceIndex}`}>
              {piece}
              {pieceIndex < pieces.length - 1 && (
                <span class="gz-summary-dot" aria-hidden="true">
                  ·
                </span>
              )}
            </span>
          ));
        }
        const value = params[part.param] ?? '';
        if (part.param === 'grid' && value === gridName) {
          return (
            <span key={index} class="gz-kai gz-summary-grid">
              {value}
            </span>
          );
        }
        if (part.param === 'cells' || part.param === 'lines')
          return <strong key={index}>{value}</strong>;
        return <span key={index}>{value}</span>;
      })}
    </p>
  );
}

type CopyState = 'copied' | 'failed';

function useCopyLink() {
  const { state } = useEditor();
  const [copied, setCopied] = useState<CopyState | undefined>();
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const copy = async () => {
    const fragment = state.fragment.value;
    const url = `${location.origin}${location.pathname}?${state.query.value}${fragment ? `#${fragment}` : ''}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied('copied');
    } catch {
      setCopied('failed');
    }
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(undefined), COPIED_MS);
  };

  return { copied, copy };
}

function downloadLabelFor(generation: Generation, { m, t, num }: I18n): string {
  if (generation.job !== 'download') return m.actions.download;
  if (!generation.showProgress) return m.actions.generating;
  const percent = num(Math.round(generation.fraction * PERCENT));
  return t(m.actions.generatingPercent, { percent });
}

function ProgressBar({ fraction }: { fraction: number }) {
  const { m } = useI18n();
  return (
    <div
      class="gz-progress"
      role="progressbar"
      aria-label={m.actions.progress}
      aria-valuemin={0}
      aria-valuemax={PERCENT}
      aria-valuenow={Math.round(fraction * PERCENT)}
    >
      <span style={{ width: `${fraction * PERCENT}%` }} />
    </div>
  );
}

export function ActionTray() {
  const i18n = useI18n();
  const { m } = i18n;
  const { state } = useEditor();
  const { generation, run } = useGeneration();
  const { copied, copy } = useCopyLink();
  const blocked = !state.canDownload.value;
  const busy = generation.job !== undefined;

  const download = async () => {
    if (blocked || busy) return;
    const file = await run('download');
    if (file) downloadBlob(file.blob, file.fileName);
  };

  const print = async () => {
    if (blocked || busy) return;
    // A janela abre no clique, antes do await, para o navegador não bloquear o pop-up.
    const viewer = window.open('', '_blank');
    const file = await run('print');
    if (!file) {
      viewer?.close();
      return;
    }
    if (!viewer) {
      downloadBlob(file.blob, file.fileName);
      return;
    }
    viewer.location.href = URL.createObjectURL(file.blob);
  };

  const downloadLabel = downloadLabelFor(generation, i18n);

  return (
    <section class="gz-tray" aria-label={m.actions.region}>
      <SummaryLine />
      <span class="gz-tray-divider" aria-hidden="true" />
      <div class="gz-tray-main">
        <div class="gz-tray-actions">
          <button
            type="button"
            class="gz-button gz-button-quiet gz-copy"
            data-state={copied}
            onClick={copy}
          >
            <Icon name={copied === 'copied' ? 'check' : 'link'} />
            <span class="gz-tray-label">
              {copied === 'copied' ? m.actions.copied : m.actions.copy}
            </span>
          </button>
          <button
            type="button"
            class="gz-button gz-button-secondary gz-print"
            aria-disabled={blocked || busy ? 'true' : undefined}
            aria-describedby="gz-print-hint"
            onClick={print}
            onPointerEnter={warmUpPdfWorker}
            onFocus={warmUpPdfWorker}
          >
            <Icon name="print" />
            <span class="gz-tray-label">{m.actions.print}</span>
          </button>
          <button
            type="button"
            class="gz-button gz-button-primary gz-download"
            aria-disabled={blocked || busy ? 'true' : undefined}
            aria-busy={generation.job === 'download' ? 'true' : undefined}
            aria-describedby={blocked ? 'gz-download-blocked' : undefined}
            onClick={download}
            onPointerEnter={warmUpPdfWorker}
            onFocus={warmUpPdfWorker}
          >
            <Icon name="download" />
            <span>{downloadLabel}</span>
          </button>
        </div>
        <p id="gz-print-hint" class="gz-print-hint">
          {m.actions.printHint}
        </p>
      </div>
      {generation.showProgress && busy && <ProgressBar fraction={generation.fraction} />}
      <div class="gz-tray-status" role="status">
        {blocked && <span id="gz-download-blocked">{m.actions.blocked}</span>}
        {generation.failed && <span>{m.actions.failed}</span>}
        {copied && (
          <span class={`gz-toast gz-toast-${copied}`}>
            {copied === 'copied' ? m.actions.copiedHint : m.actions.copyFailed}
          </span>
        )}
      </div>
    </section>
  );
}
