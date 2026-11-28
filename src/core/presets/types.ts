import type { SheetConfig } from '../config/schema';

type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export type PresetOverrides = DeepPartial<SheetConfig>;

export type Preset = { id: string; overrides: PresetOverrides };
