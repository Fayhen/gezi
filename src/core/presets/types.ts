import type { SheetConfig } from '@/core/config/schema';

type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export type PresetOverrides = DeepPartial<SheetConfig>;

export type PresetTitle = { hanzi: string; pinyin: string };

export type Preset = {
  id: string;
  slug: string;
  title?: PresetTitle;
  overrides: PresetOverrides;
};
