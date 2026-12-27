import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { tinyCatalog } from '../test/tiny-catalog';
import { findStep, talkStep, useStep, withSteps } from '../test/with-steps';
import { describeVisit, pickLine } from './lines';
import type { Line } from './sheets';
import { listVisitables } from './spots';
import { newGame, type GameState } from './state';

const catalog = loadCatalog();
const visitables = listVisitables(catalog, newGame());
const describeId = (id: string, source = catalog) => describeVisit(visitables.find((visitable) => visitable.id === id)!, newGame(), source, today);

const today = new Date(2026, 5, 1);
const at = (year: number, month: number, day: number) => new Date(year, month - 1, day);

describe('pickLine', () => {
  const night: GameState = { ...newGame(), time: 'night' };
  const free: Line[] = [{ text: 'Prima.' }, { text: 'Seconda.' }, { text: 'Terza.' }];

  it('prefers the sentence with more conditions, when all of them are met', () => {
    const lines: Line[] = [
      ...free,
      { text: 'Notte.', when: { time: 'night' } },
      { text: 'Notte di estate.', when: { time: 'night', season: 'summer' } },
    ];

    expect(pickLine(lines, night, catalog, at(2026, 7, 1))).toBe('Notte di estate.');
    expect(pickLine(lines, night, catalog, at(2026, 1, 15))).toBe('Notte.');
    expect(free.map(({ text }) => text)).toContain(pickLine(lines, newGame(), catalog, at(2026, 7, 1)));
  });

  it('says the same sentence all day and another one the day after, until all have been said', () => {
    const said = [1, 2, 3, 4].map((day) => pickLine(free, newGame(), catalog, at(2026, 7, day)));

    expect(pickLine(free, newGame(), catalog, new Date(2026, 6, 1, 0, 1))).toBe(said[0]);
    expect(pickLine(free, newGame(), catalog, new Date(2026, 6, 1, 23, 59))).toBe(said[0]);
    expect(new Set(said.slice(0, 3)).size).toBe(3);
    expect(said[3]).toBe(said[0]);
  });

  it('waits for the finished story, the stars and the day of the calendar', () => {
    const tiny = tinyCatalog();
    const progress = (done: string[]) => ({ ...newGame(), stories: { nilo: { done, step: null, hint: 1 as const, choices: {} } } });
    const after: Line[] = [{ text: 'Prima.' }, { text: 'Dopo.', when: { storyDone: 'nilo' } }];
    const star: Line[] = [{ text: 'Prima.' }, { text: 'Stella.', when: { stars: { resident: 'nilo', atLeast: 1 } } }];
    const party: Line[] = [{ text: 'Prima.' }, { text: 'Festa.', when: { day: 'party' } }];

    for (const [lines, reached] of [
      [after, 'Dopo.'],
      [star, 'Stella.'],
    ] as const) {
      expect(pickLine([...lines], progress([]), tiny, today)).toBe('Prima.');
      expect(pickLine([...lines], progress(['nilo-1']), tiny, today)).toBe(reached);
    }
    expect(pickLine(party, newGame(), tiny, today)).toBe('Prima.');
  });

  it('is empty when no sentence fits', () => {
    expect(pickLine([], newGame(), catalog, today)).toBe('');
    expect(pickLine([{ text: 'Notte.', when: { time: 'night' } }], newGame(), catalog, today)).toBe('');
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

  it('gives a shop the sentence of the day', () => {
    const { lines } = catalog.places.pizzeria;
    const line = pickLine(lines, newGame(), catalog, today);

    expect(line).not.toBe('');
    expect(describeId('pizzeria')).toEqual({ label: 'Guarda: Pizzeria', title: 'Pizzeria', line });
  });

  it('offers to talk to a resident, and has no sentence yet for what a step asks to take or to use', () => {
    const busy = withSteps(catalog, [talkStep('baker'), findStep('spoon', { area: 'park', x: -4, z: 8 }), useStep('freezer')]);
    const found = listVisitables(busy.catalog, busy.state);
    const describeKind = (kind: string, id: string) =>
      describeVisit(found.find((visitable) => visitable.kind === kind && visitable.id === id)!, busy.state, busy.catalog, today);

    expect(describeKind('resident', 'baker')).toEqual({ label: 'Parla con Duilio', title: 'Duilio', line: catalog.residents.baker.lines[0].text });
    expect(describeKind('object', 'spoon')).toMatchObject({ label: 'Raccogli', line: null });
    expect(describeKind('node', 'freezer')).toMatchObject({ label: 'Usa', line: null });
  });

  it('offers to enter only a place with an interior', () => {
    expect(describeId('park').label).toBe('Entra: Parco');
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
