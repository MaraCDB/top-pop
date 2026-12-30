import { expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { CATCH_DRAWINGS } from '../core/names';

it('has one catch for every drawing', () => {
  const drawings = Object.values(loadCatalog().catches).map(({ drawing }) => drawing);

  expect(drawings.sort()).toEqual([...CATCH_DRAWINGS].sort());
});
