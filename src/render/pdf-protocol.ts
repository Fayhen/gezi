import type { SheetConfig } from '../core/config/schema';
import type { LayoutOptions } from '../core/layout';
import type { PdfWarning } from './pdf';

export type PdfRequest = { id: number; config: SheetConfig; options: LayoutOptions };

export type PdfResponse =
  | { id: number; kind: 'progress'; fraction: number }
  | { id: number; kind: 'done'; bytes: Uint8Array; fileName: string; warnings: PdfWarning[] }
  | { id: number; kind: 'failed'; message: string };
