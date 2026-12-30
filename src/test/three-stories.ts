import type { Catalog, Chapter, Condition, ResidentSheet, ShapeName, Spot, Step, StorySheet } from '../core/sheets';
import { tinyCatalog } from './tiny-catalog';
import { woodPiece } from './wood-piece';

type StepAction =
  | Pick<Extract<Step, { kind: 'talk' }>, 'kind' | 'resident' | 'lines'>
  | Pick<Extract<Step, { kind: 'find' }>, 'kind' | 'object' | 'shape' | 'at' | 'line'>
  | Pick<Extract<Step, { kind: 'deliver' }>, 'kind' | 'object' | 'resident' | 'lines'>
  | Pick<Extract<Step, { kind: 'choose' }>, 'kind' | 'resident' | 'question' | 'options'>
  | Pick<Extract<Step, { kind: 'use' }>, 'kind' | 'node' | 'line'>
  | Pick<Extract<Step, { kind: 'order' }>, 'kind' | 'prompt' | 'pieces'>;

const inTown: Spot = { area: 'town', x: 0, z: 3 };
const inWood: Spot = { area: 'wood', x: 20, z: 3 };
const onBeach: Spot = { area: 'beach', x: 20, z: 3 };

/**
 * Builds a step with its goal, hints and guide around the given action.
 */
export function buildStep(id: string, guide: Spot, action: StepAction): Step {
  return { id, goal: 'Vai avanti', hints: ['Guarda in giro.', 'Guarda meglio.'], guide, ...action };
}

function chapter(id: string, condition: Condition, step: Step, rest: Partial<Chapter> = {}): Chapter {
  return { id, title: 'Un capitolo', condition, steps: [step], changes: [], rewards: [], ...rest };
}

function story(id: string, leader: string, signObject: ShapeName, chapters: Chapter[], kind: StorySheet['kind'] = 'resident'): StorySheet {
  return { id, kind, leader, signObject, chapters };
}

/**
 * Builds a valid catalog with the stories of Nilo, Ines and Teo and the finale, in the order of the design and with one step for each chapter.
 * Nilo is around by day, Teo by night and Ines always. Nilo opens the wood and Ines the beach.
 */
export function threeStoriesCatalog(): Catalog {
  const catalog = tinyCatalog();
  const { town } = catalog.pieces;
  town.streets[0].points = [
    [-20, 0],
    [20, 0],
  ];
  const resident = (id: string, presence: ResidentSheet['presence'], at: Spot): ResidentSheet => ({ ...catalog.residents.nilo, id, presence, at });
  return {
    ...catalog,
    pieces: {
      town,
      wood: woodPiece({ x: 20, z: 0, angle: 0 }),
      beach: { ...woodPiece({ x: -20, z: 0, angle: 180 }), id: 'beach', opens: { stars: { ines: 3 } } },
    },
    residents: {
      nilo: resident('nilo', 'day', inTown),
      ines: resident('ines', 'always', inTown),
      teo: resident('teo', 'night', inWood),
    },
    items: {
      'ice-cream-lamp': {
        id: 'ice-cream-lamp',
        name: 'Lampada gelato',
        shape: 'street-lamp',
        footprint: { width: 1, depth: 1 },
        surface: 'floor',
        earnedBy: { chapter: 'nilo-1' },
      },
    },
    stories: {
      finale: story(
        'finale',
        'ines',
        'videotape',
        [
          chapter('finale-1', { unrolled: 'beach' }, { ...buildStep('watch', onBeach, { kind: 'talk', resident: 'nilo', lines: ['Il mare!'] }), cast: [{ resident: 'nilo', at: onBeach }] }, {
            time: 'night',
            cast: ['nilo', 'ines', 'teo'],
          }),
        ],
        'finale',
      ),
      ines: story('ines', 'ines', 'videotape', [
        chapter(
          'ines-1',
          { cityLevel: 1 },
          buildStep('find-tape', inTown, { kind: 'find', object: 'tape', shape: 'videotape', at: { area: 'town', x: 10, z: -3 }, line: 'Eccolo.' }),
        ),
        chapter('ines-2', { stars: { ines: 1 } }, buildStep('use-bench', inTown, { kind: 'use', node: 'bench-1', line: 'Fatto.' })),
        chapter(
          'ines-3',
          { stars: { ines: 2, teo: 3 } },
          buildStep('talk-to-ines', inTown, { kind: 'talk', resident: 'ines', lines: ['Il mare è là sotto.'] }),
        ),
      ]),
      nilo: story('nilo', 'nilo', 'flower', [
        chapter('nilo-1', {}, buildStep('talk-to-nilo', inTown, { kind: 'talk', resident: 'nilo', lines: ['Ciao.'] }), {
          rewards: ['ice-cream-lamp'],
          changes: [{ node: 'bench-1', variant: 'hidden' }],
        }),
        chapter(
          'nilo-2',
          { cityLevel: 1 },
          buildStep('sort-morning', inTown, {
            kind: 'order',
            prompt: 'In ordine!',
            pieces: [
              { id: 'milk', text: 'Latte' },
              { id: 'cartoon', text: 'Cartone' },
              { id: 'park', text: 'Parco' },
            ],
          }),
        ),
        chapter(
          'nilo-3',
          { stars: { nilo: 2 } },
          buildStep('pick-name', inTown, {
            kind: 'choose',
            resident: 'nilo',
            question: 'Come si chiama?',
            options: [
              { id: 'saturday', text: 'Sabato', reply: 'Bello.', changes: [{ node: 'bench-1', variant: 'saturday' }] },
              { id: 'sunday', text: 'Domenica', reply: 'Bello.' },
            ],
          }),
        ),
      ]),
      teo: story('teo', 'teo', 'pine', [
        chapter('teo-1', { unrolled: 'wood' }, buildStep('talk-to-teo', inWood, { kind: 'talk', resident: 'teo', lines: ['Una luce.'] })),
        chapter(
          'teo-2',
          { stars: { teo: 1 } },
          buildStep('bring-glass', inWood, { kind: 'deliver', object: 'glass', resident: 'teo', lines: ['Grazie.'] }),
        ),
        chapter('teo-3', { stars: { teo: 2 } }, buildStep('thank-teo', inWood, { kind: 'talk', resident: 'teo', lines: ['Che vista.'] })),
      ]),
    },
  };
}

/**
 * Builds the catalog of the three stories with a finale that Ines leads, with her sign on the beach: she talks first, then the player uses `cloth`, a node of the beach, then everybody watches.
 */
export function cinemaCatalog(): Catalog {
  const catalog = threeStoriesCatalog();
  const { finale } = catalog.stories;
  catalog.pieces.beach.nodes = [{ id: 'cloth', shape: 'bench', x: 14, z: 3 }];
  finale.signAt = { area: 'beach', x: 14, z: 1 };
  finale.chapters[0].steps.unshift(
    { ...buildStep('have-idea', onBeach, { kind: 'talk', resident: 'ines', lines: ['Un cinema!'] }), cast: [{ resident: 'ines', at: onBeach }] },
    buildStep('raise-cloth', onBeach, { kind: 'use', node: 'cloth', line: 'Su!' }),
  );
  return catalog;
}
