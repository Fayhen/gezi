export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type SavedTemplate = { name: string; query: string };

export type PreviewUnit = 'mm' | 'in';

export type PreviewPrefs = { rulers: boolean; unit: PreviewUnit };

export const STORAGE_KEYS = {
  sheet: 'gezi.sheet',
  templates: 'gezi.templates',
  preview: 'gezi.preview',
} as const;

const DEFAULT_PREVIEW: PreviewPrefs = { rulers: true, unit: 'mm' };

// No layout de gaveta a prévia é pequena e as réguas disputam espaço com a folha.
export function defaultPreviewPrefs({ drawerLayout }: { drawerLayout: boolean }): PreviewPrefs {
  return { ...DEFAULT_PREVIEW, rulers: !drawerLayout };
}

function isTemplate(value: unknown): value is SavedTemplate {
  const candidate = value as SavedTemplate;
  return typeof candidate?.name === 'string' && typeof candidate?.query === 'string';
}

export type EditorStorage = {
  available: boolean;
  lastSheet: () => string | undefined;
  saveSheet: (query: string) => void;
  forgetSheet: () => void;
  templates: () => SavedTemplate[];
  saveTemplates: (templates: SavedTemplate[]) => boolean;
  previewPrefs: (defaults?: PreviewPrefs) => PreviewPrefs;
  savePreviewPrefs: (prefs: PreviewPrefs) => void;
};

// Todo acesso fica em try/catch: o localStorage pode faltar ou falhar em modo privado (SPEC-02).
export function editorStorage(store: KeyValueStore | undefined): EditorStorage {
  const read = (key: string): string | undefined => {
    try {
      return store?.getItem(key) ?? undefined;
    } catch {
      return undefined;
    }
  };
  const write = (key: string, value: string): boolean => {
    try {
      if (!store) return false;
      store.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  };
  const readJson = (key: string): unknown => {
    const text = read(key);
    if (text === undefined) return undefined;
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  };

  return {
    available: write('gezi.probe', '1'),
    lastSheet: () => read(STORAGE_KEYS.sheet),
    saveSheet: (query) => {
      write(STORAGE_KEYS.sheet, query);
    },
    forgetSheet: () => {
      try {
        store?.removeItem(STORAGE_KEYS.sheet);
      } catch {
        // Nada a apagar se o armazenamento não responde.
      }
    },
    templates: () => {
      const value = readJson(STORAGE_KEYS.templates);
      return Array.isArray(value) ? value.filter(isTemplate) : [];
    },
    saveTemplates: (templates) => write(STORAGE_KEYS.templates, JSON.stringify(templates)),
    previewPrefs: (defaults = DEFAULT_PREVIEW) => {
      const value = readJson(STORAGE_KEYS.preview) as Partial<PreviewPrefs> | undefined;
      return {
        rulers: typeof value?.rulers === 'boolean' ? value.rulers : defaults.rulers,
        unit: value?.unit === 'in' || value?.unit === 'mm' ? value.unit : defaults.unit,
      };
    },
    savePreviewPrefs: (prefs) => {
      write(STORAGE_KEYS.preview, JSON.stringify(prefs));
    },
  };
}

export function browserStorage(): KeyValueStore | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}
