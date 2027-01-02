import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { cinemaCatalog, threeStoriesCatalog } from '../test/three-stories';
import { tinyCatalog } from '../test/tiny-catalog';
import { findStep, talkStep, useStep, withSteps } from '../test/with-steps';
import { describeVisit, pickLine } from './lines';
import { playUntil } from './playthrough';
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

  it('alternates the sentences with more conditions with the others that fit, until all have been said', () => {
    const lines: Line[] = [
      ...free,
      { text: 'Notte.', when: { time: 'night' } },
      { text: 'Notte di estate.', when: { time: 'night', season: 'summer' } },
    ];
    const sayFrom = (month: number, state: GameState) => Array.from({ length: 8 }, (_, index) => pickLine(lines, state, catalog, at(2026, month, 10 + index)));
    const isEvery = (said: string[], text: string) => [0, 1].some((first) => said.every((line, index) => (line === text) === (index % 2 === first)));

    const summerNights = sayFrom(7, night);
    expect(isEvery(summerNights, 'Notte di estate.')).toBe(true);
    expect(new Set(summerNights).size).toBe(5);
    const winterNights = sayFrom(1, night);
    expect(isEvery(winterNights, 'Notte.')).toBe(true);
    expect(new Set(winterNights).size).toBe(4);
    expect(new Set(sayFrom(7, newGame()))).toEqual(new Set(free.map(({ text }) => text)));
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

    for (const [lines, reached] of [
      [after, 'Dopo.'],
      [star, 'Stella.'],
    ] as const) {
      expect(pickLine([...lines], progress([]), tiny, today)).toBe('Prima.');
      const twoDays = [1, 2].map((day) => pickLine([...lines], progress(['nilo-1']), tiny, at(2026, 6, day)));
      expect(twoDays.sort()).toEqual(['Prima.', reached].sort());
    }
  });

  it('keeps the sentences for the end of a story away while the story has chapters still to write', () => {
    const tiny = tinyCatalog();
    const state = { ...newGame(), stories: { nilo: { done: ['nilo-1'], step: null, hint: 1 as const, choices: {} } } };
    const lines: Line[] = [{ text: 'Dopo.', when: { storyDone: 'nilo' } }];
    expect(pickLine(lines, state, tiny, today)).toBe('Dopo.');

    tiny.stories.nilo.isUnfinished = true;
    expect(pickLine(lines, state, tiny, today)).toBe('');
  });

  it('always says the sentence of a special day on that day, whatever else fits', () => {
    const dayOn = (id: string, date: string) => ({ id, name: id, date, firstDate: `2026-${date}`, layer: {}, story: 'nilo', boardNote: 'Oggi si balla!' });
    const festive = { ...tinyCatalog(), days: { party: dayOn('party', '06-10'), dance: dayOn('dance', '06-11') } };
    const lines: Line[] = [
      ...free,
      { text: 'Notte di estate.', when: { time: 'night', season: 'summer' } },
      { text: 'Festa.', when: { day: 'party' } },
      { text: 'Ballo.', when: { day: 'dance' } },
    ];
    const said = [9, 10, 11, 12].map((day) => pickLine(lines, night, festive, at(2026, 6, day)));

    expect(said.slice(1, 3)).toEqual(['Festa.', 'Ballo.']);
    expect(['Festa.', 'Ballo.']).not.toContain(said[0]);
    expect(['Festa.', 'Ballo.']).not.toContain(said[3]);
  });

  describe('with the sentences of the shops', () => {
    const starry = { ...catalog, stories: tinyCatalog().stories };
    const florist = catalog.places['flower-shop'];
    const shelf = florist.interior!.nodes.find(({ id }) => id === 'flower-shelf')!;
    const shops = [...Object.values(catalog.places).filter(({ kind }) => kind === 'shop'), { ...florist, lines: shelf.lines! }];
    const star = { nilo: { done: ['nilo-1'], step: null, hint: 1 as const, choices: {} } };
    const states: [string, GameState][] = [
      ['by day', newGame()],
      ['by night', night],
      ['by day with a star', { ...newGame(), stories: star }],
      ['by night with a star', { ...night, stories: star }],
    ];

    it.each(shops)('$name says at least 2 of them in 14 winter days, and the one of the season', ({ lines }) => {
      const said = Array.from({ length: 14 }, (_, index) => pickLine(lines, newGame(), catalog, at(2027, 1, 7 + index)));
      const ofWinter = lines.filter(({ when }) => when?.season === 'winter').map(({ text }) => text);

      expect(new Set(said).size).toBeGreaterThanOrEqual(2);
      expect(said).toEqual(expect.arrayContaining(ofWinter));
    });

    it.each(states)('never repeats one of the day before %s, across four years', (_, state) => {
      const repeated = shops.flatMap(({ id, lines }) => {
        const said = Array.from({ length: 1461 }, (_, index) => pickLine(lines, state, starry, at(2026, 1, 1 + index)));
        return said.flatMap((text, index) => (text === said[index - 1] ? [`${id} ${index}`] : []));
      });

      expect(shops).toHaveLength(4);
      expect(repeated).toEqual([]);
    });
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

  it('gives the television its name and its sentence, and only the name to a door and to the stairs', () => {
    expect(describeId('home-television')).toMatchObject({ label: 'Guarda: Televisore', title: 'Televisore' });
    expect(catalog.places.home.interior!.nodes[1].lines!.map(({ text }) => text)).toContain(describeId('home-television').line);
    expect(describeId('home-stairs')).toEqual({ label: 'Sali sulla balconata', title: 'Sali sulla balconata', line: null });
    expect(describeId('home-stairs-down')).toEqual({ label: 'Scendi in salotto', title: 'Scendi in salotto', line: null });
    expect(describeId('home').label).toBe('Entra: Casa tua');
  });

  it('offers to open the wardrobe, with no sentence', () => {
    expect(describeId('wardrobe')).toEqual({ label: 'Apri l’armadio', title: 'Armadio', line: null });
  });

  it('has no sentence for a thing of the home that a step asks to use', () => {
    const { catalog: source, state } = withSteps(catalog, [useStep('wardrobe')]);
    const wardrobe = listVisitables(source, state).find(({ id }) => id === 'wardrobe')!;
    expect(describeVisit(wardrobe, state, source, today)).toEqual({ label: 'Usa', title: 'Usa', line: null });
  });

  it('offers to play with a thing that opens a guest game, unless a story needs it', () => {
    const bench = { kind: 'node', id: 'wardrobe', front: { area: 'home', x: 0, z: 0 }, playsGame: 'flower-shop' } as const;

    expect(describeVisit(bench, newGame(), catalog, today)).toEqual({ label: 'Gioca con Armadio', title: 'Armadio', line: null });
    expect(describeVisit({ ...bench, isNeeded: true }, newGame(), catalog, today).label).toBe('Usa');
  });

  it('offers to open the panel of a thing of a room, with no sentence', () => {
    const thing = { kind: 'node', id: 'wardrobe', front: { area: 'home', x: 0, z: 0 } } as const;

    expect(describeVisit({ ...thing, opensPanel: 'pictures' }, newGame(), catalog, today)).toEqual({ label: 'Guarda i quadri', title: 'Armadio', line: null });
    expect(describeVisit({ ...thing, opensPanel: 'laptop' }, newGame(), catalog, today)).toEqual({ label: 'Apri il portatile', title: 'Armadio', line: null });
  });

  it('offers to try a puzzle again with the title of its chapter', () => {
    const stories = { ...threeStoriesCatalog(), texts: catalog.texts };
    const state = playUntil(stories, newGame(), { story: 'nilo', chapter: 'nilo-2', step: 'sort-morning' });
    const puzzle = listVisitables(stories, state).find(({ kind }) => kind === 'order')!;
    expect(describeVisit(puzzle, state, stories, today)).toEqual({ label: 'Riprova: Un capitolo', title: 'Un capitolo', line: null });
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
    expect(describeId('house-4')).toEqual({ label: 'Guarda: Casetta', title: 'Casetta', line: 'Persiane chiuse. Chissà chi verrà ad abitare qui.' });
    for (const id of ['wood', 'beach']) {
      expect(describeId(id)).toEqual({ label: 'Guarda il rotolo', title: 'Zona arrotolata', line: catalog.pieces[id].lockedLine });
    }
  });

  it('describes the fishing rod and the board of the catches, without a sentence', () => {
    const state = { ...newGame(), unrolled: Object.keys(catalog.pieces) };
    const describeKind = (kind: string) => describeVisit(listVisitables(catalog, state).find((visitable) => visitable.kind === kind)!, state, catalog, today);

    expect(describeKind('fishing')).toEqual({ label: 'Pesca', title: 'Pesca', line: null });
    expect(describeKind('catches')).toEqual({ label: 'Guarda: Bacheca delle catture', title: 'Bacheca delle catture', line: null });
  });

  it('describes the roll of the piece still to be made', () => {
    const state = { ...newGame(), unrolled: Object.keys(catalog.pieces) };
    const nextRoll = listVisitables(catalog, state).find(({ kind }) => kind === 'next-roll')!;

    expect(describeVisit(nextRoll, state, catalog, today)).toEqual({ label: 'Guarda il rotolo', title: 'Zona arrotolata', line: 'Il prossimo pezzo è ancora in lavorazione.' });
  });

  it('describes the roll of the piece still to be made, once the finale is over', () => {
    const cinema = { ...cinemaCatalog(), texts: catalog.texts };
    const over = playUntil(cinema, { ...newGame(), unrolled: ['wood', 'beach'] }, { story: 'finale', chapter: 'finale-1' });
    const nextRoll = listVisitables(cinema, over).find(({ kind }) => kind === 'next-roll')!;

    expect(describeVisit(nextRoll, over, cinema, today)).toEqual({ label: 'Guarda il rotolo', title: 'Secondo capitolo', line: 'È ancora chiuso. Arriva più avanti!' });
  });

  it('names what the player prepares on the node that starts a finale, and only until it starts', () => {
    const cinema = { ...cinemaCatalog(), texts: catalog.texts };
    const canBegin = { ...newGame(), unrolled: ['wood', 'beach'] };
    const describeCloth = (state: GameState) => describeVisit(listVisitables(cinema, state).find(({ id }) => id === 'cloth')!, state, cinema, today);

    expect(describeCloth(canBegin)).toEqual({ label: 'Prepara il cinema', title: 'Prepara il cinema', line: null });
    expect(describeCloth(playUntil(cinema, canBegin, { story: 'finale', chapter: 'finale-1', step: 'raise-cloth' }))).toEqual({ label: 'Usa', title: 'Usa', line: null });
  });
});
