import { useState } from 'preact/hooks';
import { resolvePreset } from '../core/presets';
import { requestPdf, saveFile, warmUpPdfWorker } from '../render/pdf-client';

type Props = { presetId: string };

type Status = 'idle' | 'generating' | 'failed';

export default function DownloadPdf({ presetId }: Props) {
  const [status, setStatus] = useState<Status>('idle');

  const download = async () => {
    if (status === 'generating') return;
    setStatus('generating');
    try {
      saveFile(await requestPdf(resolvePreset(presetId)));
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  };

  const generating = status === 'generating';
  return (
    <div class="download-pdf">
      <button
        type="button"
        onClick={download}
        onPointerEnter={warmUpPdfWorker}
        onFocus={warmUpPdfWorker}
        aria-disabled={generating}
        aria-busy={generating}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
          aria-hidden="true"
        >
          <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />
        </svg>
        {generating ? 'Preparing PDF…' : 'Download PDF'}
      </button>
      <p role="status">
        {status === 'failed' ? 'The PDF could not be created. Please try again.' : ''}
      </p>
    </div>
  );
}
