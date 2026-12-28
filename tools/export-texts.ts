import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { exportTexts } from './build/export-texts';
import { readCatalog } from './build/read-catalog';

writeFileSync(fileURLToPath(new URL('../docs/content/texts.md', import.meta.url)), exportTexts(readCatalog()));
