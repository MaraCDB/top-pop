import { findZone } from './areas';
import { seasonOf } from './calendar';
import { dayEventOf } from './look';
import { isNextRollLocked, isStoryOver, nextChapter, starsOf } from './rules';
import type { Catalog, Line } from './sheets';
import { canEnter, type Visitable } from './spots';
import type { GameState } from './state';
import { finaleStarts } from './story';

export interface Visit {
  label: string;
  title: string;
  line: string | null;
}

const DAY_MS = 86_400_000;

const dayNumber = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;

function chooseByRule(lines: Line[], state: GameState, catalog: Catalog, date: Date) {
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
    return answers.every(Boolean) ? [{ text, conditions: answers.length, isOfToday: day !== undefined }] : [];
  });
  const most = Math.max(...fitting.map(({ conditions }) => conditions));
  const ofToday = fitting.filter(({ isOfToday }) => isOfToday);
  const best = fitting.filter(({ conditions }) => conditions === most);
  const others = fitting.filter(({ conditions }) => conditions < most);
  const days = dayNumber(date);
  const isSpecial = ofToday.length > 0;
  const turn = isSpecial || others.length === 0 ? days : Math.floor(days / 2);
  const group = isSpecial ? ofToday : others.length > 0 && days % 2 !== 0 ? others : best;
  return { text: group[turn % group.length]?.text ?? '', texts: fitting.map(({ text }) => text), isSpecial };
}

/**
 * Returns the line to say now, the same for the whole day, among the ones whose conditions are all met: one day a line with the most conditions, the next day one of the others, and in turn inside each group, so that all of them are said. When all have the same number of conditions they simply take turns.
 * A line tied to the special day of today always wins. Where a season or a special day changes what fits, a line that would be said two days in a row gives way to another one, if there is one. It returns an empty string when no line fits.
 */
export function pickLine(lines: Line[], state: GameState, catalog: Catalog, date: Date): string {
  const [yesterday, today, tomorrow] = [-1, 0, 1].map((shift) =>
    chooseByRule(lines, state, catalog, new Date(date.getFullYear(), date.getMonth(), date.getDate() + shift)),
  );
  const isRepeated =
    (today.text === yesterday.text && today.texts.length >= yesterday.texts.length) ||
    (today.text === tomorrow.text && today.texts.length > tomorrow.texts.length);
  if (today.isSpecial || !isRepeated) return today.text;
  return today.texts.find((text) => text !== yesterday.text && text !== tomorrow.text) ?? today.text;
}

/**
 * Returns the texts of a thing to visit: the label of its button, and the title and the sentence of its panel. The sentence of a closed door comes before the others; an object to take, a node to use, a thing that opens a guest game or a panel of a room, the wardrobe, a door or a staircase, a puzzle to try again, the fishing rod and the board of the catches have none.
 */
export function describeVisit({ kind, id, front, isNeeded, leadsTo, playsGame, changesLook, opensPanel }: Visitable, state: GameState, catalog: Catalog, date: Date): Visit {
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
    case 'node': {
      if (finaleStarts(state, catalog).some(({ node }) => node === id)) return { label: texts['start-finale'], title: texts['start-finale'], line: null };
      const { name, lines = [] } = findZone(front.area, catalog)?.nodes.find((node) => node.id === id) ?? {};
      if (isNeeded || !name) return { label: texts.use, title: texts.use, line: null };
      if (playsGame) return { label: withName(texts['play-with'], name), title: name, line: null };
      if (changesLook) return { label: texts['open-wardrobe'], title: name, line: null };
      if (opensPanel) return { label: texts[`open-${opensPanel}`], title: name, line: null };
      if (leadsTo) return { label: name, title: name, line: null };
      return { label: withName(texts['look-at'], name), title: name, line: pickLine(lines, state, catalog, date) };
    }
    case 'order': {
      const title = nextChapter(state, catalog, id)?.title ?? '';
      return { label: texts['try-again'].replace('{title}', () => title), title, line: null };
    }
    case 'fishing':
      return { label: texts.fish, title: texts.fish, line: null };
    case 'catches': {
      const title = texts['catches-board'];
      return { label: withName(texts['look-at'], title), title, line: null };
    }
    case 'roll':
      return { label: texts['look-at-roll'], title: texts['rolled-zone'], line: pieces[id].lockedLine };
    case 'next-roll':
      return isNextRollLocked(state, catalog)
        ? { label: texts['look-at-roll'], title: texts['next-part'], line: texts['next-part-locked'] }
        : { label: texts['look-at-roll'], title: texts['rolled-zone'], line: texts['next-roll'] };
    default: {
      const { lines = [] } = pieces[front.area].nodes.find((node) => node.id === id)!;
      const title = texts['friend-house'];
      return { label: withName(texts['look-at'], title), title, line: pickLine(lines, state, catalog, date) };
    }
  }
}
