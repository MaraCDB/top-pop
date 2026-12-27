import { seasonOf } from './calendar';
import { dayEventOf } from './look';
import { isStoryOver, starsOf } from './rules';
import type { Catalog, Line } from './sheets';
import { canEnter, type Visitable } from './spots';
import type { GameState } from './state';

export interface Visit {
  label: string;
  title: string;
  line: string | null;
}

const DAY_MS = 86_400_000;

const dayNumber = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;

/**
 * Returns the line to say now: among the ones whose conditions are all met it keeps those with the most conditions, and takes a different one every day. It returns an empty string when no line fits.
 */
export function pickLine(lines: Line[], state: GameState, catalog: Catalog, date: Date): string {
  const today = dayEventOf(state, catalog, date)?.id;
  const fitting = lines.flatMap(({ text, when = {} }) => {
    const { time, season, day, storyDone, stars } = when;
    const answers = [
      time && time === state.time,
      season && season === seasonOf(date),
      day && day === today,
      storyDone && isStoryOver(state, catalog, storyDone),
      stars && starsOf(state, catalog, stars.resident) >= stars.atLeast,
    ].filter((answer) => answer !== undefined);
    return answers.every(Boolean) ? [{ text, conditions: answers.length }] : [];
  });
  const most = Math.max(...fitting.map(({ conditions }) => conditions));
  const best = fitting.filter(({ conditions }) => conditions === most);
  return best[dayNumber(date) % best.length]?.text ?? '';
}

/**
 * Returns the texts of a thing to visit: the label of its button, and the title and the sentence of its panel. The sentence of a closed door comes before the others; an object to take and a node to use have none.
 */
export function describeVisit({ kind, id, front }: Visitable, state: GameState, catalog: Catalog, date: Date): Visit {
  const { pieces, places, residents, texts } = catalog;
  const withName = (text: string, name: string) => text.replace('{name}', () => name);
  switch (kind) {
    case 'place': {
      const { name, lockedLine, lines } = places[id];
      const label = withName(texts[canEnter(state, catalog, id) ? 'enter' : 'look-at'], name);
      return { label, title: name, line: lockedLine ?? pickLine(lines, state, catalog, date) };
    }
    case 'resident': {
      const { name, lines } = residents[id];
      return { label: withName(texts['talk-to'], name), title: name, line: pickLine(lines, state, catalog, date) };
    }
    case 'object':
      return { label: texts['pick-up'], title: texts['pick-up'], line: null };
    case 'node':
      return { label: texts.use, title: texts.use, line: null };
    default: {
      const { lines = [] } = pieces[front.area].nodes.find((node) => node.id === id)!;
      const isRoll = kind === 'roll';
      const title = texts[isRoll ? 'rolled-zone' : 'friend-house'];
      return { label: isRoll ? texts['look-at-roll'] : withName(texts['look-at'], title), title, line: pickLine(lines, state, catalog, date) };
    }
  }
}
