import { describe, expect, it } from 'vitest';
import { threeStoriesCatalog } from '../test/three-stories';
import { tinyCatalog } from '../test/tiny-catalog';
import { woodPiece } from '../test/wood-piece';
import { checkCatalog } from './check-catalog';
import type { Block, Catalog, CatchDrawingName, ItemSheet, PlaceSheet, SceneNode, ShapeName, SlotName, Step } from './sheets';

function changed(change: (catalog: Catalog) => void): Catalog {
  const catalog = tinyCatalog();
  change(catalog);
  return catalog;
}

const stepsOf = (catalog: Catalog) => catalog.stories.nilo.chapters[0].steps;
const talkStep = (catalog: Catalog) => stepsOf(catalog)[0] as Extract<Step, { kind: 'talk' }>;
const findStep = (catalog: Catalog) => stepsOf(catalog)[1] as Extract<Step, { kind: 'find' }>;

const withGuideAt = (distance: number) =>
  changed((catalog) => {
    findStep(catalog).guide = { area: 'town', x: 10 - distance, z: -3 };
  });

const withLineOf = (length: number) =>
  changed((catalog) => {
    catalog.residents.nilo.lines = [{ text: 'a'.repeat(length) }];
  });

const withDetachedStreet = changed((catalog) => {
  catalog.pieces.town.streets.push({
    id: 'lonely-street',
    points: [
      [0, 10],
      [8, 10],
    ],
  });
});

const flowerItem = (earnedBy: ItemSheet['earnedBy']): ItemSheet => ({
  id: 'vase',
  name: 'Vaso',
  shape: 'flower',
  footprint: { width: 1, depth: 1 },
  surface: 'floor',
  earnedBy,
});

describe('checkCatalog', () => {
  it('accepts the tiny catalog', () => {
    expect(checkCatalog(tinyCatalog())).toEqual([]);
  });

  it('reports a duplicate node id with file and field', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        catalog.places.home.interior!.nodes[0].id = 'bench-1';
      }),
    );

    expect(errors[0]).toContain('doppio');
    expect(errors[0]).toContain('places/home.json, campo interior.nodes.0.id');
  });

  it('reports a step id used twice in one story', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        findStep(catalog).id = 'ask';
      }),
    );

    expect(errors[0]).toContain('campo chapters.0.steps.1.id');
    expect(errors[0]).toContain('doppio');
  });

  it('reports a sheet whose id differs from its file name', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        catalog.places.home.id = 'house';
      }),
    );

    expect(errors[0]).toContain('diverso dal nome del file');
  });

  it('reports references to missing sheets, nodes, shapes and colours without throwing', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        talkStep(catalog).resident = 'nobody';
        catalog.pieces.town.nodes[0].shape = 'spaceship' as ShapeName;
        catalog.pieces.town.nodes[0].color = 'gold' as SlotName;
        catalog.stories.nilo.chapters[0].changes = [{ node: 'ghost', variant: 'hidden' }];
        catalog.places.home.at.area = 'moon';
        catalog.residents.nilo.home = 'house-9';
      }),
    ).join('\n');

    for (const missing of ['nobody', 'spaceship', 'gold', 'ghost', 'moon', 'house-9']) expect(errors).toContain(`"${missing}"`);
  });

  it('copes with a catalog where the referenced sheets are gone', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        catalog.pieces = {};
        catalog.residents = {};
      }),
    );

    expect(errors.join('\n')).toContain('"nilo" non esiste');
  });

  it('names the unknown resident in the first message', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        talkStep(catalog).resident = 'nobody';
      }),
    );

    expect(errors[0]).toContain('nobody');
  });

  it('rejects a story that can never finish', () => {
    const base = { goal: 'Scegli', hints: ['Uno.', 'Due.'] as [string, string], guide: { area: 'town', x: 0, z: 3 } };
    const errorsOf = (change: (catalog: Catalog) => void) => checkCatalog(changed(change));

    expect(errorsOf((catalog) => (catalog.stories.nilo.chapters = []))).toEqual([
      'stories/nilo.json, campo chapters: la storia non può finire: nessun capitolo',
    ]);
    expect(errorsOf((catalog) => (catalog.stories.nilo.chapters[0].steps = []))).toEqual([
      'stories/nilo.json, campo chapters.0.steps: la storia non può finire: capitolo senza passi',
    ]);
    expect(
      errorsOf((catalog) => stepsOf(catalog).push({ ...base, id: 'pick', kind: 'choose', resident: 'nilo', question: 'Quale?', options: [] })),
    ).toEqual(['stories/nilo.json, campo chapters.0.steps.2.options: la storia non può finire: scelta senza risposte']);
    expect(errorsOf((catalog) => stepsOf(catalog).push({ ...base, id: 'sort', kind: 'order', prompt: 'In ordine!', pieces: [] }))).toEqual([
      'stories/nilo.json, campo chapters.0.steps.2.pieces: la storia non può finire: ordine senza pezzi',
    ]);
  });

  it('checks the references, texts and local ids of every sheet type', () => {
    const long = 'a'.repeat(141);
    const guide = { area: 'town', x: 0, z: 3 };
    const hints: [string, string] = ['Uno.', 'Due.'];
    const layer = {
      palette: { ['gold' as SlotName]: '#ffffff' },
      glow: { ['neon' as SlotName]: 1 },
      variants: { ghost: 'hidden' },
    };
    const errors = checkCatalog(
      changed((catalog) => {
        const { town } = catalog.pieces;
        town.opens = { unrolled: 'sea', stars: { otto: 1 } };
        town.streets.push(town.streets[0]);
        town.show = { pop: ['popped'], finish: 'birds' };
        town.winterShow = { pop: ['frozen'], finish: 'wave' };
        catalog.places.home.shape = 'ufo' as ShapeName;
        catalog.places.home.color = 'silver' as SlotName;
        catalog.places.tower = { ...catalog.places.home, id: 'tower', kind: 'lookout', shape: 'tower', color: undefined, interior: undefined };
        catalog.residents.nilo.lines = [{ text: 'Ciao!' }, { text: 'Ciao!', when: { day: 'feast', storyDone: 'saga', stars: { resident: 'ada', atLeast: 1 } } }];

        const { nilo } = catalog.stories;
        nilo.leader = 'boss';
        nilo.signAt = { area: 'sky', x: 0, z: 0 };
        nilo.chapters[0].cast = ['extra'];
        nilo.chapters.push({ ...nilo.chapters[0], cast: [], steps: [] });
        nilo.chapters[0].steps.push(
          { id: 'press', kind: 'use', node: 'lever', line: 'Fatto.', goal: 'Usa', hints, guide },
          {
            id: 'pick',
            kind: 'choose',
            resident: 'nilo',
            question: 'Quale?',
            options: [
              { id: 'red', text: 'Rosso', reply: 'Bene.', changes: [{ node: 'wall', variant: 'hidden' }] },
              { id: 'red', text: 'Blu', reply: long },
            ],
            goal: 'Scegli',
            hints,
            guide,
          },
          {
            id: 'sort',
            kind: 'order',
            prompt: 'In ordine!',
            pieces: [
              { id: 'top', text: 'Sopra' },
              { id: 'top', text: ' ' },
            ],
            goal: 'Ordina',
            hints,
            guide,
          },
        );

        catalog.seasons.winter = { id: 'winter', layer };
        catalog.days.fair = { id: 'fair', name: 'Fiera', date: '05-01', firstDate: '2027-05-01', layer: {}, story: 'parade', boardNote: long };
        catalog.surprises.kite = {
          id: 'kite',
          at: { area: 'cloud', x: 0, z: 0 },
          time: 'always',
          node: { id: 'kite-node', shape: 'flower', x: 0, z: 0 },
          lines: [],
          sticker: 'Aquilone',
          item: 'vase',
          boardNote: 'Guarda su.',
        };
        catalog.catches.boot = { id: 'boot', number: 1, name: 'Stivale', drawing: 'shoe' as CatchDrawingName, text: 'Uno stivale.' };
        catalog.items.vase = flowerItem({ chapter: 'nilo-9' });
        catalog.items.cup = { ...flowerItem({ day: 'gala' }), id: 'cup' };
        catalog.items.hat = { ...flowerItem({ surprise: 'comet' }), id: 'hat' };
        catalog.texts = { play: long };
      }),
    );
    const places = errors.map((error) => error.slice(0, error.indexOf(':')));

    expect(places.sort()).toEqual(
      [
        'pieces/town.json, campo opens.unrolled',
        'pieces/town.json, campo opens.stars',
        'pieces/town.json, campo streets.1.id',
        'pieces/town.json, campo show.pop.0',
        'pieces/town.json, campo winterShow.pop.0',
        'places/home.json, campo shape',
        'places/home.json, campo color',
        'places/tower.json, campo interior',
        'residents/nilo.json, campo lines.1.when.day',
        'residents/nilo.json, campo lines.1.when.storyDone',
        'residents/nilo.json, campo lines.1.when.stars.resident',
        'stories/nilo.json, campo chapters.1.id',
        'stories/nilo.json, campo leader',
        'stories/nilo.json, campo signAt.area',
        'stories/nilo.json, campo chapters.0.cast.0',
        'stories/nilo.json, campo chapters.0.steps.2.node',
        'stories/nilo.json, campo chapters.0.steps.3.options.1.id',
        'stories/nilo.json, campo chapters.0.steps.3.options.0.changes.0.node',
        'stories/nilo.json, campo chapters.0.steps.3.options.1.reply',
        'stories/nilo.json, campo chapters.0.steps.4.pieces.1.id',
        'stories/nilo.json, campo chapters.0.steps.4.pieces.1.text',
        'stories/nilo.json, campo chapters.1.steps',
        'seasons/winter.json, campo layer.palette',
        'seasons/winter.json, campo layer.glow',
        'seasons/winter.json, campo layer.variants',
        'days/fair.json, campo story',
        'days/fair.json, campo boardNote',
        'surprises/kite.json, campo at.area',
        'surprises/kite.json, campo lines',
        'surprises/kite.json, campo item',
        'catches/boot.json, campo drawing',
        'items/vase.json, campo earnedBy.chapter',
        'items/cup.json, campo earnedBy.day',
        'items/hat.json, campo earnedBy.surprise',
        'texts, campo play',
      ].sort(),
    );
  });

  it('wants a number of its own for every catch', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        catalog.catches['right-boot'] = { ...catalog.catches['left-boot'], id: 'right-boot' };
      }),
    );

    expect(errors).toEqual(["catches/right-boot.json, campo number: il numero 5 è già di un'altra cattura"]);
  });

  it('accepts the hidden variant', () => {
    const catalog = changed((changedCatalog) => {
      changedCatalog.stories.nilo.chapters[0].changes = [{ node: 'bench-1', variant: 'hidden' }];
    });

    expect(checkCatalog(catalog)).toEqual([]);
  });

  it('limits every text to 140 characters and rejects empty ones', () => {
    expect(checkCatalog(withLineOf(140))).toEqual([]);
    expect(checkCatalog(withLineOf(141))[0]).toContain('140');
    expect(checkCatalog(withLineOf(0))[0]).toContain('testo vuoto');
  });

  it('wants an interior for rooms and a line for closed places', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        delete catalog.places.home.interior;
        catalog.places.park = { ...catalog.places.home, id: 'park', kind: 'closed' };
      }),
    );

    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain('campo interior');
    expect(errors[1]).toContain('campo lockedLine');
  });

  it('accepts a sentence in the city only from a solid house of a friend', () => {
    const lines = [{ text: 'Chiuso.' }];
    const block = { radius: 1 };
    const errorsWith = (node: Pick<SceneNode, 'shape' | 'block'>) =>
      checkCatalog(changed((catalog) => void catalog.pieces.town.nodes.push({ id: 'talking', x: 5, z: -6, lines, ...node })));

    expect(errorsWith({ shape: 'friend-house', block })).toEqual([]);
    expect(errorsWith({ shape: 'bench', block })).toEqual([expect.stringContaining('pieces/town.json, campo nodes.1.lines')]);
    expect(errorsWith({ shape: 'friend-house' })).toEqual([expect.stringContaining('pieces/town.json, campo nodes.1.block')]);
  });

  it('reports a variant that the shape does not have, but not the hidden one', () => {
    const errorsWith = (shape: SceneNode['shape'], variant: string) =>
      checkCatalog(changed((catalog) => void catalog.pieces.town.nodes.push({ id: 'varied', x: 5, z: -6, shape, variant })));

    expect(errorsWith('friend-house', 'closed')).toEqual([]);
    expect(errorsWith('friend-house', 'hidden')).toEqual([]);
    expect(errorsWith('friend-house', 'castle')).toEqual([expect.stringMatching(/pieces\/town\.json, campo nodes\.1\.variant.*castle/)]);
  });

  it('reports a variant that the shape does not have also in what a chapter or an answer changes', () => {
    const errorsWith = (variant: string) =>
      checkCatalog(
        changed((catalog) => {
          const { goal, hints, guide } = talkStep(catalog);
          const change = { node: 'hut', variant };
          catalog.pieces.town.nodes.push({ id: 'hut', shape: 'friend-house', x: 5, z: -6 });
          catalog.stories.nilo.chapters[0].changes = [change];
          stepsOf(catalog).push({ id: 'pick', goal, hints, guide, kind: 'choose', resident: 'nilo', question: 'Quale?', options: [{ id: 'red', text: 'Rosso', reply: 'Bene.', changes: [change] }] });
        }),
      );

    expect(errorsWith('lived-in')).toEqual([]);
    expect(errorsWith('hidden')).toEqual([]);
    expect(errorsWith('castle').toSorted()).toEqual([
      'stories/nilo.json, campo chapters.0.changes.0.variant: l\'aspetto di friend-house "castle" non esiste',
      'stories/nilo.json, campo chapters.0.steps.2.options.0.changes.0.variant: l\'aspetto di friend-house "castle" non esiste',
    ]);
  });

  it('checks what a step changes, whatever its kind', () => {
    const errorsWith = (node: string, variant: string) =>
      checkCatalog(
        changed((catalog) => {
          const { goal, hints, guide } = talkStep(catalog);
          catalog.pieces.town.nodes.push({ id: 'hut', shape: 'friend-house', x: 5, z: -6 });
          stepsOf(catalog).push({ id: 'pick', goal, hints, guide, kind: 'choose', resident: 'nilo', question: 'Quale?', options: [{ id: 'red', text: 'Rosso', reply: 'Bene.' }] });
          stepsOf(catalog).push({ id: 'bring', goal, hints, guide, kind: 'deliver', object: 'spoon', resident: 'nilo', lines: ['Grazie.'] });
          stepsOf(catalog).push({ id: 'open', goal, hints, guide, kind: 'use', node: 'hut', line: 'Fatto.' });
          stepsOf(catalog).push({ id: 'sort', goal, hints, guide, kind: 'order', prompt: 'In ordine!', pieces: ['a', 'b', 'c'].map((id) => ({ id, text: id })) });
          for (const step of stepsOf(catalog)) step.changes = [{ node, variant }];
        }),
      );
    const fieldOfStep = (index: number, field: string) => expect.stringContaining(`stories/nilo.json, campo chapters.0.steps.${index}.changes.0.${field}: `);

    expect(errorsWith('hut', 'lived-in')).toEqual([]);
    expect(errorsWith('hut', 'hidden')).toEqual([]);
    expect(errorsWith('ghost', 'hidden')).toEqual([0, 1, 2, 3, 4, 5].map((index) => fieldOfStep(index, 'node')));
    expect(errorsWith('hut', 'castle')).toEqual([0, 1, 2, 3, 4, 5].map((index) => fieldOfStep(index, 'variant')));
  });

  it('reports an object to find that two stories share, but not one that the same story asks for twice', () => {
    const findTape = (id: string): Step => ({ ...threeStoriesCatalog().stories.ines.chapters[0].steps[0], id });
    const errorsWith = (story: string) => {
      const catalog = threeStoriesCatalog();
      catalog.stories[story].chapters[1].steps.push(findTape('find-tape-again'));
      return checkCatalog(catalog);
    };

    expect(errorsWith('ines')).toEqual([]);
    expect(errorsWith('nilo')).toEqual([expect.stringMatching(/stories\/nilo\.json, campo chapters\.1\.steps\.1\.object: .*tape.*stories\/ines\.json/)]);
  });

  it('reads the sentence of a ready roll as every other text', () => {
    const errors = checkCatalog(changed((catalog) => void (catalog.pieces.town.readyLine = 'a'.repeat(141))));

    expect(errors).toEqual([expect.stringContaining('pieces/town.json, campo readyLine')]);
  });

  it('wants two hints and a sign object', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        talkStep(catalog).hints = ['Solo uno.'] as unknown as [string, string];
        catalog.stories.nilo.signObject = undefined as unknown as ShapeName;
      }),
    );

    expect(errors[0]).toContain('campo signObject');
    expect(errors[1]).toContain('due hint');
  });

  it('keeps the guide of a find step at least 3 units from the object', () => {
    expect(checkCatalog(withGuideAt(3))).toEqual([]);
    expect(checkCatalog(withGuideAt(2.9))[0]).toContain('guide');
  });

  it('wants the guide of an object in sight where the object can be picked up', () => {
    const inSightAt = (distance: number) => {
      const catalog = withGuideAt(distance);
      findStep(catalog).isInSight = true;
      return checkCatalog(catalog);
    };

    expect(inSightAt(1.9)).toEqual([]);
    expect(inSightAt(2.1)).toEqual(["stories/nilo.json, campo chapters.0.steps.1.guide: dalla guida non si raccoglie l'oggetto, che è in vista"]);
  });

  it('accepts a reward only from the chapter the item declares', () => {
    const rewarding = (earnedBy: ItemSheet['earnedBy']) =>
      changed((catalog) => {
        catalog.items.vase = flowerItem(earnedBy);
        catalog.stories.nilo.chapters[0].rewards = ['vase'];
      });

    expect(checkCatalog(rewarding({ chapter: 'nilo-1' }))).toEqual([]);
    expect(checkCatalog(rewarding({ surprise: 'kite' })).join('\n')).toContain("un'altra provenienza");
  });

  it('reports a released id that disappeared', () => {
    expect(checkCatalog(tinyCatalog(), ['pieces/gone'])[0]).toContain('pieces/gone');
    expect(checkCatalog(tinyCatalog(), ['pieces/town'])).toEqual([]);
  });

  it('reports a street that touches no other and one without two points', () => {
    expect(checkCatalog(withDetachedStreet)[0]).toContain('strada');
    expect(checkCatalog(withDetachedStreet)).toEqual([
      'pieces/town.json, campo streets.1: la strada "lonely-street" non è collegata alle altre',
    ]);
    const dot = changed((catalog) => catalog.pieces.town.streets.push({ id: 'dot', points: [[0, 0]] }));
    expect(checkCatalog(dot)).toEqual(['pieces/town.json, campo streets.1.points: una strada vuole almeno due punti']);
  });

  it('wants round obstacles in the interiors', () => {
    const withBlock = (block: Block) =>
      changed((catalog) => {
        catalog.places.home.interior!.nodes[0].block = block;
      });

    expect(checkCatalog(withBlock({ radius: 1 }))).toEqual([]);
    expect(checkCatalog(withBlock({ halfWidth: 1, halfDepth: 1 }))).toEqual([
      'places/home.json, campo interior.nodes.0.block: in un interno gli ostacoli sono solo rotondi',
    ]);
  });

  it.each(
    (['room', 'shop', 'lookout'] as const).flatMap((kind) =>
      [
        { width: 16, depth: 11 },
        { width: 20, depth: 14 },
        { width: 24, depth: 16 },
      ].map((size) => ({ kind, size, ...size })),
    ),
  )('wants whoever enters a $kind of $width x $depth at least 3 units from the point where the exit fires', ({ kind, size }) => {
    const withEntryAt = (z: number) =>
      checkCatalog(
        changed(({ places }) => {
          places.home.kind = kind;
          places.home.interior = { ...places.home.interior!, entry: { x: 0, z }, size };
        }),
      );

    expect(withEntryAt(size.depth - 5.6)).toEqual([]);
    expect(withEntryAt(size.depth - 5.4)).toEqual([
      'places/home.json, campo interior.entry: chi entra parte a meno di 3 unità dal punto in cui si esce',
    ]);
  });

  describe('a home with a balcony', () => {
    const withBalcony = (change: (interior: NonNullable<PlaceSheet['interior']>) => void = () => {}) =>
      checkCatalog(
        changed(({ places }) => {
          const interior: NonNullable<PlaceSheet['interior']> = {
            entry: { x: 0, z: 5 },
            nodes: [{ id: 'stairs', name: 'Sali', shape: 'staircase', x: 6.2, z: 2.4, block: { radius: 1.9 }, leadsTo: 'home-balcony' }],
            balcony: {
              entry: { x: 6.2, z: -1 },
              nodes: [{ id: 'stairs-down', name: 'Scendi', shape: 'stairs-down', x: 6.2, z: -2.6, block: { radius: 1.4 }, leadsTo: 'home' }],
            },
          };
          change(interior);
          places.home.interior = interior;
        }),
      );

    it('is accepted when the stairs go both ways', () => {
      expect(withBalcony()).toEqual([]);
    });

    it('is reported in a room of another width, where the balcony would not fit', () => {
      const withWidth = (width: number) =>
        withBalcony((interior) => {
          interior.size = { width, depth: 11 };
        });

      expect(withWidth(16)).toEqual([]);
      expect(withWidth(20)).toEqual(['places/home.json, campo interior.size: una stanza con la balconata è larga 16 unità']);
    });

    it('is reported without a way down or a way up', () => {
      expect(
        withBalcony(({ balcony }) => {
          balcony!.nodes = [];
        }),
      ).toEqual(['places/home.json, campo interior.balcony.nodes: manca la scala per scendere dalla balconata']);
      expect(
        withBalcony((interior) => {
          interior.nodes = [];
        }),
      ).toEqual(['places/home.json, campo interior.nodes: manca la scala per salire sulla balconata']);
    });

    it('is reported when a passage leads nowhere, or a thing to use has no name or cannot be reached', () => {
      const errors = withBalcony(({ nodes, balcony }) => {
        nodes.push({ id: 'trapdoor', name: 'Botola', shape: 'house-door', x: 0, z: 2, leadsTo: 'cellar' });
        nodes.push({ id: 'loop', name: 'Giro', shape: 'house-door', x: -3, z: 2, leadsTo: 'home' });
        balcony!.nodes.push({ id: 'chair', shape: 'bench', x: 0, z: -2, lines: [{ text: 'Comoda.' }] });
        balcony!.nodes.push({ id: 'far-chair', name: 'Sedia', shape: 'bench', x: -20, z: -2, lines: [{ text: 'Lontana.' }] });
      });

      expect(errors.toSorted()).toEqual([
        'places/home.json, campo interior.balcony.nodes.1.name: una cosa da guardare o da usare vuole un nome',
        'places/home.json, campo interior.balcony.nodes.2: "far-chair" irraggiungibile',
        'places/home.json, campo interior.nodes.1.leadsTo: da qui non si arriva a "cellar"',
        'places/home.json, campo interior.nodes.2.leadsTo: da qui non si arriva a "home"',
      ]);
    });

    it('is checked on the balcony as in the room, also for the spots of the stories', () => {
      const errors = withBalcony(({ balcony }) => {
        balcony!.nodes.push({ id: 'bench-1', shape: 'bench', x: 0, z: -2, block: { halfWidth: 1, halfDepth: 1 } });
      });
      expect(errors).toHaveLength(2);
      expect(errors).toEqual(
        expect.arrayContaining([
          expect.stringContaining('campo interior.balcony.nodes.1.id'),
          'places/home.json, campo interior.balcony.nodes.1.block: in un interno gli ostacoli sono solo rotondi',
        ]),
      );
    });

    it('is the only kind of place where a node leads elsewhere', () => {
      const errors = checkCatalog(
        changed(({ pieces }) => {
          pieces.town.nodes[0].leadsTo = 'home';
        }),
      );
      expect(errors).toEqual(['pieces/town.json, campo nodes.0.leadsTo: solo dentro un luogo un nodo porta altrove']);
    });
  });

  describe('a thing that opens a guest game', () => {
    const game = { shape: 'bush', playsGame: 'flower-shop' } as const;

    it('is accepted in a room without a sentence, but wants a name and a free way', () => {
      const withGame = (node: Partial<SceneNode>) =>
        checkCatalog(changed(({ places }) => void places.home.interior!.nodes.push({ id: 'pot', name: 'Vasco', x: 0, z: 0, ...game, ...node })));

      expect(withGame({})).toEqual([]);
      expect(withGame({ name: undefined })).toEqual(['places/home.json, campo interior.nodes.1.name: una cosa da guardare o da usare vuole un nome']);
      expect(withGame({ x: -20 })).toEqual(['places/home.json, campo interior.nodes.1: "pot" irraggiungibile']);
    });

    it('is reported outside a room', () => {
      const errors = checkCatalog(
        changed(({ pieces, surprises }) => {
          pieces.town.nodes[0].playsGame = 'flower-shop';
          surprises.kite = {
            id: 'kite',
            at: { area: 'town', x: 4, z: 0 },
            time: 'always',
            node: { id: 'kite-node', x: 0, z: 0, ...game },
            lines: ['Un aquilone!'],
            sticker: 'Aquilone',
            boardNote: 'Vola.',
          };
        }),
      );
      expect(errors).toEqual([
        'pieces/town.json, campo nodes.0.playsGame: solo dentro un luogo un nodo apre un gioco',
        'surprises/kite.json, campo node.playsGame: solo dentro un luogo un nodo apre un gioco',
      ]);
    });
  });

  describe('a thing that changes the look', () => {
    it('is accepted in a room without a sentence, but wants a name and a free way', () => {
      const withWardrobe = (node: Partial<SceneNode>) =>
        checkCatalog(changed(({ places }) => void places.home.interior!.nodes.push({ id: 'closet', name: 'Cassettone', shape: 'wardrobe', x: 0, z: 0, changesLook: true, ...node })));

      expect(withWardrobe({})).toEqual([]);
      expect(withWardrobe({ name: undefined })).toEqual(['places/home.json, campo interior.nodes.1.name: una cosa da guardare o da usare vuole un nome']);
      expect(withWardrobe({ x: -20 })).toEqual(['places/home.json, campo interior.nodes.1: "closet" irraggiungibile']);
    });

    it('is reported outside a room', () => {
      const errors = checkCatalog(
        changed(({ pieces, surprises }) => {
          pieces.town.nodes[0].changesLook = true;
          surprises.kite = {
            id: 'kite',
            at: { area: 'town', x: 4, z: 0 },
            time: 'always',
            node: { id: 'kite-node', shape: 'bush', x: 0, z: 0, changesLook: true },
            lines: ['Un aquilone!'],
            sticker: 'Aquilone',
            boardNote: 'Vola.',
          };
        }),
      );
      expect(errors).toEqual([
        'pieces/town.json, campo nodes.0.changesLook: solo dentro un luogo un nodo cambia l’aspetto',
        'surprises/kite.json, campo node.changesLook: solo dentro un luogo un nodo cambia l’aspetto',
      ]);
    });
  });

  describe('a thing that opens a panel', () => {
    it('is accepted in a room without a sentence, but wants a name and a free way', () => {
      const withEasel = (node: Partial<SceneNode>) =>
        checkCatalog(changed(({ places }) => void places.home.interior!.nodes.push({ id: 'easel', name: 'Quadri', shape: 'bush', x: 0, z: 0, opensPanel: 'pictures', ...node })));

      expect(withEasel({})).toEqual([]);
      expect(withEasel({ name: undefined })).toEqual(['places/home.json, campo interior.nodes.1.name: una cosa da guardare o da usare vuole un nome']);
      expect(withEasel({ x: -20 })).toEqual(['places/home.json, campo interior.nodes.1: "easel" irraggiungibile']);
    });

    it('is reported outside a room', () => {
      const errors = checkCatalog(
        changed(({ pieces, surprises }) => {
          pieces.town.nodes[0].opensPanel = 'pictures';
          surprises.kite = {
            id: 'kite',
            at: { area: 'town', x: 4, z: 0 },
            time: 'always',
            node: { id: 'kite-node', shape: 'bush', x: 0, z: 0, opensPanel: 'laptop' },
            lines: ['Un aquilone!'],
            sticker: 'Aquilone',
            boardNote: 'Vola.',
          };
        }),
      );
      expect(errors).toEqual([
        'pieces/town.json, campo nodes.0.opensPanel: solo dentro un luogo un nodo apre un pannello',
        'surprises/kite.json, campo node.opensPanel: solo dentro un luogo un nodo apre un pannello',
      ]);
    });
  });

  it('reports doors, residents, guides and objects that cannot be reached', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        catalog.places.park = { ...catalog.places.home, id: 'park', kind: 'soon', interior: undefined, door: { x: 40, z: 0 } };
        catalog.residents.nilo.at.x = -40;
        talkStep(catalog).guide.z = 30;
        findStep(catalog).at.z = -30;
      }),
    );

    expect(errors).toEqual([
      'stories/nilo.json, campo chapters.0.steps.0.guide: la guida è troppo lontana da "nilo"',
      'places/park.json, campo door: porta irraggiungibile',
      'residents/nilo.json, campo at: abitante irraggiungibile',
      'stories/nilo.json, campo chapters.0.steps.0.guide: guida irraggiungibile',
      'stories/nilo.json, campo chapters.0.steps.1.at: oggetto irraggiungibile',
    ]);
  });

  it('reports a spot behind an obstacle, in the city and in a room', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        catalog.pieces.town.nodes[0] = { id: 'bench-1', shape: 'bench', x: 5, z: 0, block: { halfWidth: 1, halfDepth: 15 } };
        catalog.places.home.interior!.nodes[0] = { id: 'home-plant', shape: 'bush', x: 0, z: 1, block: { radius: 6 } };
        catalog.residents.nilo.at = { area: 'home', x: 0, z: 1 };
      }),
    );

    expect(errors).toEqual([
      'stories/nilo.json, campo chapters.0.steps.0.guide: la guida è troppo lontana da "nilo"',
      'residents/nilo.json, campo at: abitante irraggiungibile',
      'stories/nilo.json, campo chapters.0.steps.1.guide: guida irraggiungibile',
      'stories/nilo.json, campo chapters.0.steps.1.at: oggetto irraggiungibile',
    ]);
  });

  it('accepts a spot behind a building that the streets go around', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        catalog.places.home.block = { halfWidth: 2, halfDepth: 2 };
        catalog.residents.nilo.at = { area: 'town', x: -10, z: -11.5 };
        talkStep(catalog).guide = { area: 'town', x: -10, z: -11.5 };
      }),
    );

    expect(errors).toEqual([]);
  });

  it('counts the pieces that open later as open', () => {
    const withWood = (anchorX: number) =>
      changed((catalog) => {
        catalog.pieces.town.streets[0].points = [
          [-18, 0],
          [20, 0],
        ];
        catalog.pieces.wood = woodPiece({ x: anchorX, z: 0, angle: 0 });
        catalog.residents.teo = { ...catalog.residents.nilo, id: 'teo', at: { area: 'wood', x: 20, z: 0 } };
      });

    expect(checkCatalog(withWood(20))).toEqual([]);
    expect(checkCatalog(withWood(60))).toHaveLength(2);
  });

  it('checks the residents and the spots in the cast of a step', () => {
    const errorsWithCast = (resident: string, area: string, x: number) =>
      checkCatalog(changed((catalog) => void (talkStep(catalog).cast = [{ resident, at: { area, x, z: 3 } }])));

    expect(errorsWithCast('nilo', 'town', 4)).toEqual([]);
    expect(errorsWithCast('nobody', 'moon', 5)).toEqual([
      'stories/nilo.json, campo chapters.0.steps.0.cast.0.resident: l\'abitante "nobody" non esiste',
      'stories/nilo.json, campo chapters.0.steps.0.cast.0.at.area: l\'area "moon" non esiste',
    ]);
    expect(errorsWithCast('nilo', 'town', 40)).toEqual([
      'stories/nilo.json, campo chapters.0.steps.0.guide: la guida è troppo lontana da "nilo"',
      'stories/nilo.json, campo chapters.0.steps.0.cast.0.at: abitante irraggiungibile',
    ]);
  });

  describe('the guide of a step with a resident', () => {
    const tooFar = 'stories/nilo.json, campo chapters.0.steps.0.guide: la guida è troppo lontana da "nilo"';
    const meetings: [string, (step: Step) => Step][] = [
      ['talk', (step) => step],
      ['deliver', ({ id, goal, hints, guide }) => ({ id, goal, hints, guide, kind: 'deliver', object: 'jar', resident: 'nilo', lines: ['Grazie.'] })],
      ['choose', ({ id, goal, hints, guide }) => ({ id, goal, hints, guide, kind: 'choose', resident: 'nilo', question: 'Quale?', options: [{ id: 'red', text: 'Rosso', reply: 'Bene.' }] })],
    ];
    const errorsAt = (toKind: (step: Step) => Step, change: Partial<Step>) =>
      checkCatalog(changed((catalog) => void (stepsOf(catalog)[0] = { ...toKind(stepsOf(catalog)[0]), ...change } as Step)));

    it.each(meetings)('is near them in a %s, in their usual place and where the cast moves them', (_, toKind) => {
      const moved = [{ resident: 'nilo', at: { area: 'town', x: 12, z: 3 } }];

      expect(errorsAt(toKind, {})).toEqual([]);
      expect(errorsAt(toKind, { guide: { area: 'town', x: 10, z: 4 } })).toEqual([tooFar]);
      expect(errorsAt(toKind, { cast: moved })).toEqual([tooFar]);
      expect(errorsAt(toKind, { cast: moved, guide: { area: 'town', x: 10, z: 4 } })).toEqual([]);
      expect(errorsAt(toKind, { cast: [{ resident: 'nilo', at: { area: 'home', x: 0, z: 3 } }] })).toEqual([tooFar]);
    });

    it('is on the side of the viewer also on a piece turned by 180 degrees', () => {
      const errorsWithGuide = (x: number, z: number) =>
        checkCatalog(
          changed((catalog) => {
            catalog.pieces.town.streets[0].points = [
              [-20, 0],
              [18, 0],
            ];
            catalog.pieces.wood = { ...woodPiece({ x: -20, z: 0, angle: 180 }), opens: {} };
            catalog.residents.nilo.at = { area: 'wood', x: 20, z: -3 };
            talkStep(catalog).guide = { area: 'wood', x, z };
          }),
        );

      expect(errorsWithGuide(21.7, -4.4)).toEqual([]);
      expect(errorsWithGuide(18.3, -1.6)).toEqual([tooFar]);
    });
  });

  describe('the usual lines', () => {
    const onlyAtNight = [{ text: 'Buonanotte.', when: { time: 'night' as const } }];
    const missing = (file: string, field: string) => [`${file}, campo ${field}: serve almeno una frase senza "when"`];
    const placeWith = (change: Partial<PlaceSheet>) =>
      checkCatalog(changed(({ places }) => void (places.home = { ...places.home, lines: onlyAtNight, ...change })));

    it('are wanted by every resident, except who is only in the stories', () => {
      const residentWith = (change: Partial<Catalog['residents'][string]>) =>
        checkCatalog(changed(({ residents }) => void Object.assign(residents.nilo, change)));

      expect(residentWith({ lines: onlyAtNight })).toEqual(missing('residents/nilo.json', 'lines'));
      expect(residentWith({ lines: [] })).toEqual(missing('residents/nilo.json', 'lines'));
      expect(residentWith({ lines: [...onlyAtNight, { text: 'Ciao!' }] })).toEqual([]);
      expect(residentWith({ lines: [], onlyInStory: true })).toEqual([]);
    });

    it('are wanted by the things to look at in the city, in a room and on a balcony', () => {
      const block = { radius: 1 };
      expect(checkCatalog(changed(({ pieces }) => void pieces.town.nodes.push({ id: 'hut', shape: 'friend-house', x: 5, z: -6, block, lines: onlyAtNight })))).toEqual(
        missing('pieces/town.json', 'nodes.1.lines'),
      );
      expect(checkCatalog(changed(({ places }) => void Object.assign(places.home.interior!.nodes[0], { name: 'Pianta', lines: onlyAtNight })))).toEqual(
        missing('places/home.json', 'interior.nodes.0.lines'),
      );
      expect(checkCatalog(changed(({ places }) => void Object.assign(places.home.interior!.nodes[0], { name: 'Pianta', lines: [] })))).toEqual(
        missing('places/home.json', 'interior.nodes.0.lines'),
      );
      expect(checkCatalog(changed(({ places }) => void (places.home.interior!.balcony = { entry: { x: 0, z: -1 }, nodes: [{ id: 'chair', name: 'Sedia', shape: 'bench', x: 0, z: -2, lines: onlyAtNight }] })))).toEqual(
        expect.arrayContaining(missing('places/home.json', 'interior.balcony.nodes.0.lines')),
      );
    });

    it('are wanted by a place whose lines can be read, not by one that says why it is closed or that is always open', () => {
      expect(placeWith({ kind: 'soon', interior: undefined })).toEqual(missing('places/home.json', 'lines'));
      expect(placeWith({ opens: { cityLevel: 1 } })).toEqual(missing('places/home.json', 'lines'));
      expect(placeWith({ opens: { cityLevel: 1 }, lockedLine: 'Apre presto.' })).toEqual([]);
      expect(placeWith({ kind: 'closed', interior: undefined, lockedLine: 'Chiuso.' })).toEqual([]);
      expect(placeWith({})).toEqual([]);
    });
  });

  it('names the story and the step where an order stops', () => {
    const catalog = threeStoriesCatalog();
    expect(checkCatalog(catalog)).toEqual([]);

    catalog.stories.teo.chapters[2].time = 'day';
    expect(checkCatalog(catalog)).toEqual([
      expect.stringMatching(/^stories\/teo\.json, campo chapters\.2\.steps\.0: la storia "teo" si blocca al passo "thank-teo"/),
      expect.stringMatching(/^stories\/finale\.json, campo chapters\.0\.condition: la storia "finale" si blocca prima del passo "watch"/),
      expect.stringMatching(/^stories\/ines\.json, campo chapters\.2\.condition: la storia "ines" si blocca prima del passo "talk-to-ines"/),
    ]);
  });

  it('skips the walks when home is missing', () => {
    const catalog = changed((changedCatalog) => {
      changedCatalog.places = {};
      changedCatalog.residents.nilo.at.x = 500;
      talkStep(changedCatalog).guide.x = 500;
    });

    expect(checkCatalog(catalog)).toEqual([]);
  });
});
