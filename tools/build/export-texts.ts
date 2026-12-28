import type { Catalog, Line, ResidentSheet, SceneNode, Step } from '../../src/core/sheets';

const MOMENTS: Record<string, string> = {
  day: 'di giorno',
  night: 'di notte',
  spring: 'primavera',
  summer: 'estate',
  autumn: 'autunno',
  winter: 'inverno',
};

const item = (label: string, text: string | undefined) => (text ? [`- ${label}: ${text}`] : []);
const items = (label: string, texts: string[]) => texts.flatMap((text) => item(label, text));

function lineItem(label: string, { text, when = {} }: Line): string {
  const { time, season, day, storyDone, stars } = when;
  const moments = [
    ...[time, season].flatMap((moment) => (moment ? [MOMENTS[moment]] : [])),
    ...(day ? [`giorno ${day}`] : []),
    ...(storyDone ? [`dopo la storia ${storyDone}`] : []),
    ...(stars ? [`da ${stars.atLeast} stelle con ${stars.resident}`] : []),
  ];
  return `- ${label}${moments.length > 0 ? ` (${moments.join(', ')})` : ''}: ${text}`;
}

const nodeItems = ({ id, name, label, lines = [] }: SceneNode) => [
  ...item(`\`${id}\`, nome`, name),
  ...item(`\`${id}\`, scritta`, label),
  ...lines.map((line) => lineItem(`\`${id}\`, frase`, line)),
];

function stepItems(step: Step, residents: Record<string, ResidentSheet>): string[] {
  const nameOf = (id: string) => residents[id]?.name ?? id;
  switch (step.kind) {
    case 'talk':
    case 'deliver':
      return items(nameOf(step.resident), step.lines);
    case 'find':
    case 'use':
      return item('Frase', step.line);
    case 'choose':
      return [
        ...item(nameOf(step.resident), step.question),
        ...step.options.flatMap(({ id, text, reply }) => [...item(`Risposta \`${id}\``, text), ...item(nameOf(step.resident), reply)]),
      ];
    case 'order':
      return [...item('Richiesta', step.prompt), ...step.pieces.flatMap(({ text }, index) => item(`Pezzo ${index + 1}`, text))];
  }
}

const section = (title: string, lines: string[]) => (lines.length > 0 ? [title, lines.join('\n')] : []);

/**
 * Returns a Markdown page with every text of the game, sheet by sheet, for reading and correcting the texts together.
 */
export function exportTexts(catalog: Catalog): string {
  const { stories, residents, places, pieces, surprises, days, catches, items: prizes, texts } = catalog;
  const blocks = [
    '# Testi di Top Pop Ville',
    'Pagina creata da `npm run texts`. Le correzioni vanno nelle schede di `src/sheets`, non qui.',
    ...Object.values(stories).flatMap(({ id, leader, chapters }) => [
      `## Storia di ${residents[leader]?.name ?? leader} (\`stories/${id}\`)`,
      ...chapters.flatMap(({ title, steps }, index) => [
        `### ${index + 1}. ${title}`,
        ...steps.flatMap((step) =>
          section(`#### \`${step.id}\``, [...item('Obiettivo', step.goal), ...items('Aiuto', step.hints), ...stepItems(step, residents)]),
        ),
      ]),
    ]),
    ...Object.values(residents).flatMap(({ id, name, lines, boardNotes }) =>
      section(`## ${name} (\`residents/${id}\`)`, [
        ...lines.map((line) => lineItem('Frase', line)),
        ...boardNotes.map((note) => lineItem('Biglietto in bacheca', note)),
      ]),
    ),
    ...Object.values(places).flatMap(({ id, name, lockedLine, lines, boardNote, interior }) =>
      section(`## ${name} (\`places/${id}\`)`, [
        ...item('Quando è chiuso', lockedLine),
        ...lines.map((line) => lineItem('Frase', line)),
        ...item('Biglietto in bacheca', boardNote),
        ...[...(interior?.nodes ?? []), ...(interior?.balcony?.nodes ?? [])].flatMap(nodeItems),
      ]),
    ),
    ...Object.values(pieces).flatMap(({ id, name, lockedLine, readyLine, nodes }) =>
      section(`## ${name} (\`pieces/${id}\`)`, [
        ...item('Quando è arrotolato', lockedLine),
        ...item('Quando è pronto', readyLine),
        ...nodes.flatMap(nodeItems),
      ]),
    ),
    ...Object.values(surprises).flatMap(({ id, node, lines, boardNote }) =>
      section(`## Sorpresa (\`surprises/${id}\`)`, [...items('Frase', lines), ...item('Biglietto in bacheca', boardNote), ...nodeItems(node)]),
    ),
    ...Object.values(days).flatMap(({ id, name, boardNote }) =>
      section(`## ${name} (\`days/${id}\`)`, item('Biglietto in bacheca', boardNote)),
    ),
    ...section('## Animaletti e scoperte', Object.values(catches).flatMap(({ id, name, text }) => item(`\`${id}\`, ${name}`, text))),
    ...section('## Premi', Object.values(prizes).flatMap(({ id, name }) => item(`\`${id}\``, name))),
    ...section('## Scritte dello schermo', Object.entries(texts).flatMap(([id, text]) => item(`\`${id}\``, text))),
  ];
  return `${blocks.join('\n\n')}\n`;
}
