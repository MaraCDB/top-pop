import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { chooseLine, describeVisit } from './lines';
import { listVisitables } from './spots';

const catalog = loadCatalog();
const visitables = listVisitables(catalog, []);
const describeId = (id: string, source = catalog) => describeVisit(visitables.find((visitable) => visitable.id === id)!, source);

describe('chooseLine', () => {
  it('prefers the sentence of the closed door, then the first line', () => {
    const lines = [{ text: 'Prima.' }, { text: 'Seconda.' }];

    expect(chooseLine({ lockedLine: 'Chiuso.', lines })).toBe('Chiuso.');
    expect(chooseLine({ lines })).toBe('Prima.');
  });
});

describe('describeVisit', () => {
  it('gives a closed place its name and the sentence of its door', () => {
    expect(describeId('school')).toEqual({
      label: 'Guarda: Scuola',
      title: 'Scuola',
      line: 'Oggi la campanella ha suonato la sigla di un cartone. Nessuno sa chi è stato.',
    });
    expect(describeId('video-shop').line).toBe('Una cassetta è tornata senza etichetta. La signora Ines giura che dentro c’è la città vista dall’alto.');
  });

  it('gives a shop its first line', () => {
    expect(describeId('pizzeria')).toEqual({ label: 'Guarda: Pizzeria', title: 'Pizzeria', line: catalog.places.pizzeria.lines[0].text });
  });

  it('offers to enter only a place with an interior', () => {
    const school = { ...catalog.places.school, interior: { nodes: [], entry: { x: 0, z: 0 } } };

    expect(describeId('school', { ...catalog, places: { ...catalog.places, school } }).label).toBe('Entra: Scuola');
  });

  it('writes a name with a dollar sign as it is', () => {
    const school = { ...catalog.places.school, name: 'A$&B' };

    expect(describeId('school', { ...catalog, places: { ...catalog.places, school } }).label).toBe('Guarda: A$&B');
  });

  it("describes a friend's house and a roll", () => {
    expect(describeId('house-1')).toEqual({ label: 'Guarda: Casetta', title: 'Casetta', line: 'Persiane chiuse. Chissà chi verrà ad abitare qui.' });
    for (const id of ['roll-east', 'roll-west']) {
      expect(describeId(id)).toEqual({ label: 'Guarda il rotolo', title: 'Zona arrotolata', line: 'Questo pezzo di città è ancora chiuso.' });
    }
  });
});
