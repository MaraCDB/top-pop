import { dayKey, seasonOf } from './calendar';
import { SLOT_NAMES } from './names';
import type { Catalog, Change, DaySheet, LightLook, Look, LookLayer, SlotName } from './sheets';
import type { GameState } from './state';
import { activeChanges } from './story';

export const DAY_COLORS: Record<SlotName, string> = {
  grass: '#7ccf4f',
  'grass-dark': '#5fb53f',
  asphalt: '#5a5f73',
  kerb: '#d9dde6',
  white: '#ffffff',
  sand: '#f0d9a4',
  'beach-sand': '#f0d9a4',
  red: '#e5342b',
  blue: '#2f7fd6',
  yellow: '#ffc629',
  green: '#2f9e4f',
  ink: '#23264d',
  wood: '#a8663a',
  leaves: '#3fa34d',
  'leaves-dark': '#2f8f46',
  'leaves-light': '#58b84a',
  window: '#9fdcf2',
  lamp: '#fff3b0',
  sign: '#ffffff',
  'sign-yellow': '#ffc629',
  glass: '#bfe9f7',
  screen: '#8fd3e8',
  water: '#4fbfe6',
  cream: '#ffe9c2',
  butter: '#ffd76a',
  orange: '#f08c3a',
  coral: '#ef4f3c',
  'coral-dark': '#d23c2b',
  teal: '#16918d',
  'teal-dark': '#0f6f6c',
  'teal-light': '#1ba8a2',
  purple: '#6a48b8',
  'purple-dark': '#4d3192',
  pink: '#ff9ec4',
};

/**
 * The slots meant to give light at night: windows, lamps, signs and screens.
 */
export const LIGHT_SLOTS: readonly SlotName[] = ['window', 'lamp', 'sign', 'sign-yellow', 'screen'];

export const NO_GLOW = Object.fromEntries(SLOT_NAMES.map((slot) => [slot, 0])) as Record<SlotName, number>;

/**
 * The own light of the slots by day: only the screen of the home shines a little.
 */
export const DAY_GLOW: Record<SlotName, number> = { ...NO_GLOW, screen: 0.25 };

export const DAY_LIGHT: LightLook = { sky: '#bfe6ee', hemisphere: 1.7, sun: 1.9, sunColor: '#fff4dc' };

/**
 * The look of a summer day, on which every other layer is laid.
 */
export const BASE_LOOK: Look = {
  palette: DAY_COLORS,
  glow: DAY_GLOW,
  variants: {},
  crown: 'green',
  shopWindow: '',
  particles: 'none',
  light: DAY_LIGHT,
};

const NIGHT_LAYER: LookLayer = {
  palette: { window: '#ffe08a' },
  glow: { window: 0.9, lamp: 1, sign: 0.75, 'sign-yellow': 0.8, screen: 0.8 },
  light: { sky: '#27305f', hemisphere: 0.9, sun: 0.5, sunColor: '#a9b8ff' },
};

const toVariants = (changes: Change[]) => Object.fromEntries(changes.map(({ node, variant }) => [node, variant]));

/**
 * Returns the special day in force, if any: one opened from the album takes the place of the one of the date.
 */
export function dayEventOf({ albumDay }: GameState, { days }: Catalog, date: Date): DaySheet | undefined {
  const today = dayKey(date);
  return albumDay === null ? Object.values(days).find((day) => today.endsWith(day.date) && today >= day.firstDate) : days[albumDay];
}

/**
 * Returns the layers of the look in force, from the weakest to the strongest: base, season, day event, permanent changes, night.
 */
export function layersFor(state: GameState, catalog: Catalog, date: Date): LookLayer[] {
  return [
    BASE_LOOK,
    catalog.seasons[seasonOf(date)]?.layer ?? {},
    dayEventOf(state, catalog, date)?.layer ?? {},
    { variants: toVariants(activeChanges(state, catalog)) },
    state.time === 'night' ? NIGHT_LAYER : {},
  ];
}

/**
 * Lays the layers one on the other: the last one wins, colour by colour and node by node. What no layer says stays as on a summer day.
 */
export function resolveLook(layers: LookLayer[]): Look {
  return layers.reduce<Look>(
    (look, layer) => ({
      ...look,
      ...layer,
      palette: { ...look.palette, ...layer.palette },
      glow: { ...look.glow, ...layer.glow },
      variants: { ...look.variants, ...layer.variants },
      light: { ...look.light, ...layer.light },
    }),
    BASE_LOOK,
  );
}

/**
 * Returns the ids of the nodes that a step of any story asks the player to use.
 */
export function listUsedNodes({ stories }: Catalog): string[] {
  const steps = Object.values(stories).flatMap(({ chapters }) => chapters.flatMap((chapter) => chapter.steps));
  return steps.flatMap((step) => (step.kind === 'use' ? [step.node] : []));
}

/**
 * Returns the ids of the nodes that a chapter, a step, an answer, a season or a day event can change, so that the city draws each of them on its own.
 */
export function listChangeableNodes(catalog: Catalog): Set<string> {
  const chapters = Object.values(catalog.stories).flatMap((story) => story.chapters);
  const steps = chapters.flatMap((chapter) => chapter.steps);
  const options = steps.flatMap((step) => (step.kind === 'choose' ? step.options : []));
  const changes = [...chapters, ...steps, ...options].flatMap((source) => source.changes ?? []);
  const layers = [...Object.values(catalog.seasons), ...Object.values(catalog.days)].map(({ layer }) => layer);
  return new Set([...changes.map(({ node }) => node), ...layers.flatMap(({ variants }) => Object.keys(variants ?? {}))]);
}
