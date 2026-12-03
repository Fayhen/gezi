import { join } from 'node:path';

import { fileFontSource } from '@/render/fonts-node';

export const fontSource = fileFontSource(join(import.meta.dirname, '..', '..', 'public', 'fonts'));
