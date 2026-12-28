import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { groupSheets, type Catalog } from '../../src/core/sheets';

const sheetsFolder = join(import.meta.dirname, '../../src/sheets');

/**
 * Reads the sheets of the game from the disk, in alphabetical order, without checking them.
 */
export function readCatalog(): Catalog {
  const names = readdirSync(sheetsFolder, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.json'));
  const files = names
    .sort()
    .map((name): [string, unknown] => [name.replaceAll('\\', '/'), JSON.parse(readFileSync(join(sheetsFolder, name), 'utf8'))]);
  return groupSheets(Object.fromEntries(files)).catalog;
}
