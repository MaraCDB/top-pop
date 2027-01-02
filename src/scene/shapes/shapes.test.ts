import { Box3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PICTURE_NAMES, SHAPE_NAMES, SLOT_NAMES } from '../../core/names';
import type { Crown, ShapeName, SlotName } from '../../core/sheets';
import { bakeParts } from '../bake';
import { CARPET_THICKNESS } from '../ground';
import { LIGHT_SLOTS } from '../../core/look';
import { shapes, type Part } from './index';
import { HOUSE_STYLES } from './buildings';
import { ROLL_LENGTH } from './props';

const CROWNS: Crown[] = ['green', 'blossom', 'autumn', 'snow'];
const VARIANTS: Partial<Record<ShapeName, string[]>> = {
  house: Object.keys(HOUSE_STYLES),
  'friend-house': ['closed', 'lived-in'],
  kiosk: ['with-jar', 'festive'],
  blackboard: ['pyjamas', 'sofa', 'saturday'],
  windmill: ['mast', 'blades'],
  'roundabout-star': ['base', 'star'],
  roll: ['carpet', 'ribbon', 'lock'],
  'tv-set': ['giant', 'city-view', 'home-city-view'],
  'photo-wall': ['with-photos'],
  'cinema-corner': ['covered', 'open'],
  lantern: ['broken', 'lit'],
  'tower-lamp': ['yellow', 'light-blue', 'white'],
  parrot: ['perched'],
  screen: ['hung', 'lit'],
  projector: ['plugged', 'on'],
  'cinema-chairs': ['rows'],
  'picture-frame': [...PICTURE_NAMES],
};
const LABELLED: ShapeName[] = ['house', 'friend-house', 'television', 'lunch-basket', 'videotape', 'tower', 'blackboard'];
const MAX_TRIANGLES = 6000;
const MAX_DEPTH_UNDER_GROUND = 0.35;
const WALKER_HEIGHT = 1.7;
const TAP_HEIGHT = 1.8;

const cases = SHAPE_NAMES.flatMap((name) =>
  [undefined, ...(VARIANTS[name] ?? [])].flatMap((variant) => CROWNS.map((crown) => ({ name, variant, crown }))),
);

const slotsOf = (parts: Part[]) => new Set(parts.map(({ slot }) => slot));
const signsOf = (parts: Part[]) => parts.flatMap(({ sign }) => (sign ? [sign.text] : []));
const triangleCount = (parts: Part[]) =>
  parts.reduce((total, { geometry }) => total + (geometry.index ?? geometry.getAttribute('position')).count / 3, 0);
const allFinite = (values: ArrayLike<number>) => Array.from(values).every(Number.isFinite);

function boundsOf(parts: Part[]): Box3 {
  const bounds = new Box3();
  for (const { geometry } of parts) {
    geometry.computeBoundingBox();
    bounds.union(geometry.boundingBox!);
  }
  return bounds;
}

function footprintOf(parts: Part[]) {
  const lowParts = parts.filter((item) => boundsOf([item]).min.y < WALKER_HEIGHT);
  const { min, max } = boundsOf(lowParts);
  return { halfWidth: Math.max(-min.x, max.x), halfDepth: Math.max(-min.z, max.z) };
}

describe('shapes', () => {
  it.each(cases)('builds $name, variant $variant, crown $crown', ({ name, variant, crown }) => {
    const parts = shapes[name]({ variant, crown, label: 'Prova' });
    const { fill, outline } = bakeParts(parts);

    expect(parts.length).toBeGreaterThan(0);
    expect(triangleCount(parts)).toBeLessThan(MAX_TRIANGLES);
    expect(parts.every(({ slot }) => SLOT_NAMES.includes(slot))).toBe(true);
    for (const geometry of [fill, outline, ...parts.map((item) => item.geometry)]) {
      expect(Object.values(geometry.attributes).every(({ array }) => allFinite(array))).toBe(true);
    }
    expect(fill.getAttribute('position').count / 3).toBe(triangleCount(parts.filter(({ sign }) => !sign)));
  });

  it.each(SHAPE_NAMES.filter((name) => name !== 'picture-frame'))('stands %s on the ground, around its centre', (name) => {
    const { min, max } = boundsOf(shapes[name]({ crown: 'green', label: 'Prova' }));
    const ground = name === 'roll' ? -CARPET_THICKNESS : 0;

    expect(min.y).toBeGreaterThan(ground - MAX_DEPTH_UNDER_GROUND);
    expect(min.y).toBeLessThan(ground + 0.05);
    expect(Math.abs(min.x + max.x)).toBeLessThan(0.4);
  });

  it.each(SHAPE_NAMES)('gives no parts for a hidden %s', (name) => {
    expect(shapes[name]({ variant: 'hidden', crown: 'green', label: 'Prova' })).toEqual([]);
  });

  it.each(LABELLED)('writes on %s only the text it receives', (name) => {
    expect(signsOf(shapes[name]({ crown: 'green', variant: 'lived-in', label: 'Prova' }))).toEqual(['Prova']);
    expect(signsOf(shapes[name]({ crown: 'green', variant: 'lived-in' }))).toEqual([]);
  });

  it.each(PICTURE_NAMES)('hangs the %s picture big, in front of the upper wall, over the balcony', (variant) => {
    const { min, max } = boundsOf(shapes['picture-frame']({ crown: 'green', variant }));

    expect((min.y + max.y) / 2).toBeCloseTo(7, 1);
    expect(min.y).toBeGreaterThan(5.8);
    expect(max.y).toBeLessThan(8.1);
    expect(max.x - min.x).toBeGreaterThanOrEqual(2.2);
    expect(Math.abs(min.x + max.x)).toBeLessThan(0.01);
    expect(min.z).toBeGreaterThan(-2.55);
    expect(max.z).toBeLessThan(-2);
  });

  it('keeps the desk narrow enough for its piece of wall, with its back against it', () => {
    const { min, max } = boundsOf(shapes.desk({ crown: 'green' }));

    expect(max.x - min.x).toBeLessThanOrEqual(2.31);
    expect(min.z).toBeGreaterThanOrEqual(-0.75);
    expect(min.z).toBeLessThan(-0.6);
  });

  it('lights the windows of a friend house only when somebody lives there', () => {
    const livedIn = shapes['friend-house']({ crown: 'green', variant: 'lived-in', label: 'Nilo' });

    expect(LIGHT_SLOTS.filter((slot) => slotsOf(livedIn).has(slot))).toEqual(['window']);
  });

  it.each(CROWNS)('keeps a closed friend house dark and without a name, whatever its colour, crown %s', (crown) => {
    const closedHouses = [undefined, ...SLOT_NAMES].flatMap((color) => shapes['friend-house']({ crown, color, variant: 'closed', label: 'Nilo' }));

    expect(LIGHT_SLOTS.filter((slot) => slotsOf(closedHouses).has(slot))).toEqual([]);
    expect(signsOf(closedHouses)).toEqual([]);
  });

  it('paints the shape with the colour of its sheet', () => {
    expect(slotsOf(shapes.car({ crown: 'green', color: 'blue' }))).toContain('blue');
    expect(slotsOf(shapes.house({ crown: 'green', variant: 'bakery', color: 'green' }))).not.toContain('red');
  });

  it('changes the crowns with the season, keeping three tones in autumn', () => {
    const leaves: SlotName[] = ['leaves', 'leaves-dark', 'leaves-light'];
    const autumnTones = leaves.map((color) => shapes.tree({ crown: 'autumn', color })[1].slot);

    expect(new Set(autumnTones).size).toBe(3);
    expect(slotsOf(shapes.tree({ crown: 'blossom' }))).toContain('pink');
    expect(slotsOf(shapes.tree({ crown: 'snow' }))).toContain('white');
    expect(slotsOf(shapes.tree({ crown: 'green' }))).toEqual(new Set(['wood', 'leaves']));
  });

  it('opens the umbrella of the beach, and closes it under a little snow in winter', () => {
    const umbrella = (crown: Crown) => shapes['beach-umbrella']({ crown, color: 'coral' });
    const widthOf = (crown: Crown) => boundsOf(umbrella(crown)).max.x;
    const isSnowOnTop = (crown: Crown) => {
      const highest = umbrella(crown).reduce((best, item) => (boundsOf([item]).max.y > boundsOf([best]).max.y ? item : best));
      return highest.slot === 'white';
    };

    expect(widthOf('green')).toBeGreaterThan(1.5);
    expect([widthOf('blossom'), widthOf('autumn')]).toEqual([widthOf('green'), widthOf('green')]);
    expect(widthOf('snow')).toBeLessThan(0.7);
    expect(isSnowOnTop('snow')).toBe(true);
    expect(slotsOf(umbrella('snow'))).toContain('coral');
  });

  it('keeps the pier low, so that feet and wheels stay on it', () => {
    const boards = shapes.pier({ crown: 'green' }).filter(({ slot }) => slot === 'butter' || slot === 'sand');

    expect(boundsOf(boards).max.y).toBeCloseTo(0.1, 2);
  });

  it.each(['windmill', 'roundabout-star', 'roll'] as const)('splits %s into groups that move apart', (name) => {
    const whole = shapes[name]({ crown: 'green' });
    const groups = VARIANTS[name]!.map((variant) => shapes[name]({ crown: 'green', variant }));

    expect(groups.flat()).toHaveLength(whole.length);
    expect(triangleCount(groups.flat())).toBe(triangleCount(whole));
  });

  it('splits the parrot into a body on its branch and a head that turns by itself', () => {
    const partsOf = (variant?: string) => shapes.parrot({ crown: 'green', variant });

    expect(partsOf('perched')).toHaveLength(partsOf().length);
    expect([...partsOf('body'), ...partsOf('head')]).toHaveLength(partsOf().length);
    expect(boundsOf(partsOf('head')).min.y).toBeGreaterThan(1.5);
  });

  it('puts the padlock of the roll on top of the carpet, clear of the bow and turned to the camera', () => {
    const [carpet, ribbon, lock] = VARIANTS.roll!.map((variant) => boundsOf(shapes.roll({ crown: 'green', variant })));
    const keyhole = boundsOf(shapes.roll({ crown: 'green', variant: 'lock' }).filter(({ slot }) => slot === 'ink'));

    expect(Math.abs(lock.min.y - carpet.max.y)).toBeLessThan(0.1);
    expect(lock.max.y).toBeGreaterThan(ribbon.max.y);
    expect(lock.min.z).toBeGreaterThan(1.7);
    expect(keyhole.max.z).toBe(lock.max.z);
  });

  it('makes the television of the shop much bigger than the one at home, whatever it shows', () => {
    const widthOf = (variant?: string) => {
      const { min, max } = boundsOf(shapes['tv-set']({ crown: 'green', variant }));
      return max.x - min.x;
    };

    expect(widthOf('giant')).toBeGreaterThan(widthOf() * 1.5);
    expect(widthOf('city-view')).toBeCloseTo(widthOf('giant'), 1);
  });

  it('keeps the television at home as it is when it shows the city in place of the dots', () => {
    const home = shapes['tv-set']({ crown: 'green' });
    const withCity = shapes['tv-set']({ crown: 'green', variant: 'home-city-view' });

    expect(boundsOf(withCity)).toEqual(boundsOf(home));
    expect([...slotsOf(withCity)].filter((slot) => !slotsOf(home).has(slot))).toEqual(expect.arrayContaining(['green', 'blue']));
  });

  it('covers the corner of the cinema until it is open', () => {
    const slotsIn = (variant?: string) => slotsOf(shapes['cinema-corner']({ crown: 'green', variant }));

    expect(slotsIn('covered')).toEqual(slotsIn());
    expect(slotsIn('covered')).not.toContain('purple');
    expect(slotsIn('open')).toContain('purple');
  });

  it.each(['tape-piece', 'tape-piece-hanging', 'extension-lead'] as const)('keeps the whole %s within reach of a tap, or the tap opens the furniture behind', (name) => {
    expect(boundsOf(shapes[name]({ crown: 'green' })).max.y).toBeLessThan(TAP_HEIGHT);
  });

  it.each(['lantern', 'lamp-switch', 'telescope', 'trace', 'lantern-glass', 'lantern-handle', 'battery', 'empty-case'] as const)('keeps %s about one unit wide and low enough for a tap, in every variant', (name) => {
    for (const variant of [undefined, ...(VARIANTS[name] ?? [])]) {
      const { min, max } = boundsOf(shapes[name]({ crown: 'green', variant }));
      expect(max.y, variant).toBeLessThan(TAP_HEIGHT);
      expect(max.x - min.x, variant).toBeGreaterThan(0.8);
      expect(max.x - min.x, variant).toBeLessThan(1.3);
    }
  });

  it('gives a flame of its own to the broken lantern only, and a bright lamp to the lit one only', () => {
    const lightsOf = (variant: string) => LIGHT_SLOTS.filter((slot) => slotsOf(shapes.lantern({ crown: 'green', variant })).has(slot));

    expect(lightsOf('without-flame')).toEqual([]);
    expect(lightsOf('flame')).toEqual(['sign-yellow']);
    expect(lightsOf('broken')).toEqual(['sign-yellow']);
    expect(lightsOf('lit')).toEqual(['lamp']);
  });

  it('lights the lamp of the tower in the colour of its variant, and leaves it off without one', () => {
    const lightsOf = (variant?: string) => LIGHT_SLOTS.filter((slot) => slotsOf(shapes['tower-lamp']({ crown: 'green', variant })).has(slot));

    expect([undefined, ...VARIANTS['tower-lamp']!].map(lightsOf)).toEqual([[], ['sign-yellow'], ['screen'], ['lamp']]);
  });

  it('lights the screen and the projector of the beach only while the film runs', () => {
    const lightsOf = (name: ShapeName) =>
      [undefined, ...VARIANTS[name]!].map((variant) => LIGHT_SLOTS.filter((slot) => slotsOf(shapes[name]({ crown: 'green', variant })).has(slot)));

    expect(lightsOf('screen')).toEqual([[], [], ['screen']]);
    expect(lightsOf('projector')).toEqual([[], [], ['lamp', 'sign-yellow']]);
  });

  it('leaves the cloth of the screen on the sand until it is hung', () => {
    const clothOf = (variant?: string) => boundsOf(shapes.screen({ crown: 'green', variant }).filter(({ slot }) => slot === 'white'));

    expect(clothOf().max.y).toBeLessThan(1);
    expect(clothOf('hung').min.y).toBeGreaterThan(0.8);
    expect(clothOf('hung').max.y).toBeGreaterThan(4.5);
  });

  it('puts the small chairs of the cinema in front, on the side of the screen', () => {
    const chairs = shapes['cinema-chairs']({ crown: 'green', variant: 'rows' });
    const rowOf = (slot: SlotName) => boundsOf(chairs.filter((item) => item.slot === slot));

    expect(rowOf('yellow').max.z).toBeLessThan(rowOf('coral').min.z);
    expect(rowOf('yellow').max.y).toBeLessThan(rowOf('coral').max.y);
  });

  it('shows the city and the photos in the same colours all year round', () => {
    const seasonal: SlotName[] = ['grass', 'leaves', 'leaves-dark', 'leaves-light'];
    const pictures = [...['city-view', 'home-city-view'].map((variant) => shapes['tv-set']({ crown: 'snow', variant })), shapes['photo-wall']({ crown: 'snow', variant: 'with-photos' }), shapes['city-poster']({ crown: 'snow' }), shapes.screen({ crown: 'snow', variant: 'lit' }), ...PICTURE_NAMES.map((variant) => shapes['picture-frame']({ crown: 'snow', variant }))];

    expect(pictures.flatMap((parts) => seasonal.filter((slot) => slotsOf(parts).has(slot)))).toEqual([]);
  });

  it('draws the roll as long as the side it opens on', () => {
    const { min, max } = boundsOf(shapes.roll({ crown: 'green', variant: 'carpet' }));

    expect(max.z - min.z).toBeCloseTo(ROLL_LENGTH, 0);
  });

  it.each([
    { name: 'television', halfWidth: 4.2, halfDepth: 2.5 },
    { name: 'lunch-basket', halfWidth: 4.2, halfDepth: 2.5 },
    { name: 'videotape', halfWidth: 3, halfDepth: 2.4 },
    { name: 'house', variant: 'school', halfWidth: 3.8, halfDepth: 2.4 },
    { name: 'house', variant: 'pizzeria', halfWidth: 3, halfDepth: 2.4 },
    { name: 'house', variant: 'newsstand', halfWidth: 3, halfDepth: 2.4 },
    { name: 'house', variant: 'bakery', halfWidth: 3, halfDepth: 2.4 },
    { name: 'house', variant: 'flower-shop', halfWidth: 2.7, halfDepth: 2.4 },
    { name: 'friend-house', variant: 'lived-in', halfWidth: 2.5, halfDepth: 2.1 },
    { name: 'friend-house', variant: 'closed', halfWidth: 2.5, halfDepth: 2.1 },
    { name: 'hill', halfWidth: 5, halfDepth: 3 },
    { name: 'car', halfWidth: 0.9, halfDepth: 1.6 },
    { name: 'notice-board', halfWidth: 1.2, halfDepth: 0.4 },
    { name: 'roundabout-star', halfWidth: 2.6, halfDepth: 2.6 },
    { name: 'windmill', halfWidth: 0.9, halfDepth: 0.9 },
    { name: 'boat', halfWidth: 2.9, halfDepth: 1.95 },
    { name: 'fishing-shop', halfWidth: 2.25, halfDepth: 2.15 },
    { name: 'sand-castle', halfWidth: 0.9, halfDepth: 0.9 },
    { name: 'beach-ball', halfWidth: 0.5, halfDepth: 0.5 },
    { name: 'cinema-corner', variant: 'covered', halfWidth: 2, halfDepth: 1.1 },
    { name: 'cinema-corner', variant: 'open', halfWidth: 2, halfDepth: 1.1 },
    { name: 'screen', halfWidth: 3.9, halfDepth: 0.35 },
    { name: 'screen', variant: 'lit', halfWidth: 3.9, halfDepth: 0.35 },
    { name: 'projector', variant: 'on', halfWidth: 0.8, halfDepth: 0.8 },
    { name: 'cinema-chairs', halfWidth: 3, halfDepth: 1.1 },
    { name: 'cinema-chairs', variant: 'rows', halfWidth: 3, halfDepth: 1.1 },
    { name: 'screen', variant: 'hung', halfWidth: 3.9, halfDepth: 0.35 },
    { name: 'projector', halfWidth: 0.8, halfDepth: 0.8 },
    { name: 'projector', variant: 'plugged', halfWidth: 0.8, halfDepth: 0.8 },
  ] as const)('keeps $name $variant inside its obstacle, below the height of a walker', ({ name, halfWidth, halfDepth, ...rest }) => {
    const variant = 'variant' in rest ? rest.variant : undefined;
    const footprint = footprintOf(shapes[name]({ crown: 'green', variant, label: 'Prova' }));

    expect(footprint.halfWidth).toBeLessThanOrEqual(halfWidth);
    expect(footprint.halfDepth).toBeLessThanOrEqual(halfDepth);
  });
});
