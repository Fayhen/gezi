import type { SheetConfig } from '../core/config/schema';
import type { LayoutOptions } from '../core/layout';
import type { PdfWarning } from './pdf';

export type PdfRequest = { id: number; config: SheetConfig; options: LayoutOptions };

export type PdfResponse =
  | { id: number; ok: true; bytes: Uint8Array; fileName: string; warnings: PdfWarning[] }
  | { id: number; ok: false; message: string };
