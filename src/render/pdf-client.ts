import type { SheetConfig } from '../core/config/schema';
import type { LayoutOptions } from '../core/layout';
import type { PdfWarning } from './pdf';
import type { PdfRequest, PdfResponse } from './pdf-protocol';

export type PdfFile = { blob: Blob; fileName: string; warnings: PdfWarning[] };

let worker: Worker | undefined;
let nextId = 0;

function pdfWorker(): Worker {
  worker ??= new Worker(new URL('./pdf.worker.ts', import.meta.url), { type: 'module' });
  return worker;
}

export function warmUpPdfWorker(): void {
  pdfWorker();
}

export type PdfRequestOptions = LayoutOptions & { onProgress?: (fraction: number) => void };

export function requestPdf(config: SheetConfig, request: PdfRequestOptions = {}): Promise<PdfFile> {
  const { onProgress, ...options } = request;
  const target = pdfWorker();
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const onMessage = ({ data }: MessageEvent<PdfResponse>) => {
      if (data.id !== id) return;
      if (data.kind === 'progress') {
        onProgress?.(data.fraction);
        return;
      }
      target.removeEventListener('message', onMessage);
      if (data.kind === 'failed') {
        reject(new Error(data.message));
        return;
      }
      const blob = new Blob([data.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      resolve({ blob, fileName: data.fileName, warnings: data.warnings });
    };
    target.addEventListener('message', onMessage);
    target.postMessage({ id, config, options } satisfies PdfRequest);
  });
}

export function saveFile({ blob, fileName }: PdfFile): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
