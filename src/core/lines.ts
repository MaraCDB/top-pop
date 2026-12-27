import type { Catalog, Line } from './sheets';
import type { Visitable } from './spots';

export interface Visit {
  label: string;
  title: string;
  line: string;
}

/**
 * Returns the sentence to show in front of something: the one of a closed door when there is one, otherwise the first of its lines.
 */
export function chooseLine({ lockedLine, lines = [] }: { lockedLine?: string; lines?: Line[] }): string {
  return lockedLine ?? lines[0].text;
}

/**
 * Returns the texts of a thing to visit: the label of its button, and the title and the sentence of its panel.
 */
export function describeVisit({ kind, id, front }: Visitable, { pieces, places, texts }: Catalog): Visit {
  const withName = (text: string, name: string) => text.replace('{name}', () => name);
  if (kind === 'place') {
    const place = places[id];
    return { label: withName(texts[place.interior ? 'enter' : 'look-at'], place.name), title: place.name, line: chooseLine(place) };
  }
  const names: Record<typeof kind, Omit<Visit, 'line'>> = {
    'friend-house': { label: withName(texts['look-at'], texts['friend-house']), title: texts['friend-house'] },
    roll: { label: texts['look-at-roll'], title: texts['rolled-zone'] },
  };
  return { ...names[kind], line: chooseLine(pieces[front.area].nodes.find((node) => node.id === id)!) };
}
