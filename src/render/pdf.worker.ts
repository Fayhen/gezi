import { fetchFontSource } from './fonts';
import { generatePdf } from './generate';
import type { PdfRequest, PdfResponse } from './pdf-protocol';

type WorkerScope = {
  addEventListener: (type: 'message', listener: (event: MessageEvent<PdfRequest>) => void) => void;
  postMessage: (message: PdfResponse, transfer?: Transferable[]) => void;
};

const scope = self as unknown as WorkerScope;
const fonts = fetchFontSource(import.meta.env.BASE_URL.replace(/\/?$/, '/'));

async function preloadBaseFonts() {
  const base = await fonts.catalog('base');
  await Promise.all(base.map((font) => fonts.bytes(font.file)));
}

const ready = preloadBaseFonts();

scope.addEventListener('message', async ({ data: { id, config, options } }) => {
  try {
    await ready;
    const { bytes, fileName, warnings } = await generatePdf(config, fonts, options, (fraction) =>
      scope.postMessage({ id, kind: 'progress', fraction }),
    );
    scope.postMessage({ id, kind: 'done', bytes, fileName, warnings }, [
      bytes.buffer as ArrayBuffer,
    ]);
  } catch (error) {
    scope.postMessage({
      id,
      kind: 'failed',
      message: error instanceof Error ? error.message : String(error),
    });
  }
});
