import { groupSheets, type Catalog } from '../core/sheets';

/**
 * Loads every sheet bundled with the game into the catalog; the sheets are already validated by the sheet check of the build.
 */
export function loadCatalog(): Catalog {
  return groupSheets(import.meta.glob('../sheets/**/*.json', { eager: true, import: 'default' })).catalog;
}
