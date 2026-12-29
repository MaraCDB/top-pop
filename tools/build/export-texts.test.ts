import { describe, expect, it } from 'vitest';
import { exportTexts } from './export-texts';
import { readCatalog } from './read-catalog';

const TEXT_FIELDS = ['title', 'text', 'reply', 'goal', 'hints', 'lines', 'line', 'question', 'prompt', 'label', 'name', 'lockedLine', 'readyLine', 'boardNote'];

function textsIn(value: unknown, isText = false): string[] {
  if (typeof value === 'string') return isText ? [value] : [];
  if (Array.isArray(value)) return value.flatMap((entry) => textsIn(entry, isText));
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([field, entry]) => textsIn(entry, TEXT_FIELDS.includes(field)));
}

const catalog = readCatalog();
const page = exportTexts(catalog);

describe('exportTexts', () => {
  it('writes every line of the first chapter of Nilo, in the order of the steps', () => {
    const lines = textsIn(catalog.stories.nilo.chapters[0]);
    const [chapter] = page.slice(page.indexOf('### 1. Il barattolo viola')).split(/\n#{2,3} /);

    expect(lines.length).toBeGreaterThan(20);
    expect(lines.filter((line) => !chapter.includes(line))).toEqual([]);
    expect(chapter.indexOf('`jar-nilo`')).toBeLessThan(chapter.indexOf('`jar-back`'));
  });

  it('leaves out no text of any sheet', () => {
    const { texts, ...sheets } = catalog;

    expect([...textsIn(sheets), ...Object.values(texts)].filter((text) => !page.includes(text))).toEqual([]);
  });

  it('says who speaks and when a line is said', () => {
    expect(page).toContain('- Nilo: Ciao, io sono Nilo! Faccio i gelati qui al parco.');
    expect(page).toMatch(/- Frase \(estate\): /);
    expect(page).toMatch(/- `house-1`, frase \(dopo la storia nilo\): /);
  });

  it('writes surprises, special days and catches, and skips the sheets without texts', () => {
    const [node] = catalog.pieces.town.nodes;
    const small = exportTexts({
      ...catalog,
      stories: {},
      residents: { nilo: { ...catalog.residents.nilo, lines: [], boardNotes: [{ text: 'Cerco un cucchiaio.', when: { time: 'night', day: 'party', stars: { resident: 'nilo', atLeast: 2 } } }] } },
      places: { park: { ...catalog.places.park, lines: [], interior: undefined } },
      pieces: {},
      surprises: { snail: { id: 'snail', at: { area: 'town', x: 0, z: 0 }, time: 'day', node: { ...node, label: 'Lumaca' }, lines: ['Vado piano.'], sticker: 'snail', boardNote: 'Chi ha visto una scia?' } },
      days: { party: { id: 'party', name: 'Festa', date: '01-01', firstDate: '2027-01-01', layer: {}, story: 'party', boardNote: 'Oggi si balla.' } },
      catches: { butterfly: { id: 'butterfly', number: 1, name: 'Farfalla', drawing: 'pajama-fish', text: 'Ha le ali gialle.' } },
      items: {},
      texts: {},
    });

    expect(small).not.toContain('places/park');
    expect(small).not.toContain('## Premi');
    expect(small).toContain('- Biglietto in bacheca (di notte, giorno party, da 2 stelle con nilo): Cerco un cucchiaio.');
    for (const text of ['Vado piano.', 'Lumaca', 'Chi ha visto una scia?', '## Festa', 'Oggi si balla.', '`butterfly`, Farfalla: Ha le ali gialle.']) expect(small).toContain(text);
  });
});
