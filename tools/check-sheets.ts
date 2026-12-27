import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkCatalog } from '../src/core/check-catalog';
import { parseSheets } from '../src/core/schema';

const sheetsFolder = fileURLToPath(new URL('../src/sheets', import.meta.url));
const files: Record<string, unknown> = {};
const unreadable: string[] = [];

for (const name of readdirSync(sheetsFolder, { recursive: true, encoding: 'utf8' })) {
  if (!name.endsWith('.json')) continue;
  const path = name.replaceAll('\\', '/');
  try {
    files[path] = JSON.parse(readFileSync(join(sheetsFolder, name), 'utf8'));
  } catch (error) {
    unreadable.push(`${path}: JSON non valido (${(error as Error).message})`);
  }
}

const parsed = parseSheets(files);
const formatErrors = [...unreadable, ...parsed.errors];
const errors = formatErrors.length > 0 ? formatErrors : checkCatalog(parsed.catalog);

if (errors.length > 0) {
  console.error(errors.join('\n'));
  console.error(`Schede con errori: ${errors.length}.`);
  process.exitCode = 1;
} else {
  console.log('Schede a posto.');
}
