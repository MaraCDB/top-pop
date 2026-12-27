import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { checkCatalog } from '../core/check-catalog';
import { parseSheets } from '../core/schema';

describe('the sheets of the game', () => {
  it('have no errors', () => {
    const { catalog, errors } = parseSheets(import.meta.glob('./**/*.json', { eager: true, import: 'default' }));

    expect(errors).toEqual([]);
    expect(Object.keys(catalog.pieces)).toContain('town');
    expect(checkCatalog(catalog)).toEqual([]);
    expect(loadCatalog()).toEqual(catalog);
  });
});
