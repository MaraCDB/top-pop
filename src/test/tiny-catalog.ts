import type { Catalog } from '../core/sheets';

/**
 * Builds a fresh, valid catalog with one piece, one place, one resident and one story of two steps.
 */
export function tinyCatalog(): Catalog {
  return {
    pieces: {
      town: {
        id: 'town',
        name: 'Centro',
        anchor: { x: 0, z: 0, angle: 0 },
        outline: [
          [-20, -15],
          [20, -15],
          [20, 15],
          [-20, 15],
        ],
        streets: [
          {
            id: 'main-street',
            points: [
              [-18, 0],
              [18, 0],
            ],
          },
        ],
        nodes: [{ id: 'bench-1', shape: 'bench', x: 0, z: -6 }],
        opens: {},
        lockedLine: 'Ancora arrotolato.',
      },
    },
    places: {
      home: {
        id: 'home',
        name: 'Casa',
        kind: 'room',
        at: { area: 'town', x: -10, z: -6 },
        door: { x: -10, z: -3 },
        shape: 'television',
        opens: {},
        lines: [{ text: 'Casa dolce casa.' }],
        interior: { nodes: [{ id: 'home-plant', shape: 'bush', x: 3, z: 3 }], entry: { x: 0, z: 5 } },
      },
    },
    residents: {
      nilo: {
        id: 'nilo',
        name: 'Nilo',
        look: { skin: '#f0c19c', hairStyle: 'curly', hairColor: '#3a2420', top: '#ffc629', bottom: '#2f6fd0', accessory: 'cap' },
        presence: 'always',
        home: null,
        at: { area: 'town', x: 0, z: 3 },
        lines: [{ text: 'Ciao!' }],
        boardNotes: [],
      },
    },
    stories: {
      nilo: {
        id: 'nilo',
        kind: 'resident',
        leader: 'nilo',
        signObject: 'flower',
        chapters: [
          {
            id: 'nilo-1',
            title: 'Il fiore perduto',
            condition: {},
            steps: [
              {
                id: 'ask',
                kind: 'talk',
                resident: 'nilo',
                goal: 'Parla con Nilo',
                hints: ['Cercalo vicino alla strada.', 'È al centro.'],
                guide: { area: 'town', x: 0, z: 3 },
                lines: ['Ho perso un fiore.'],
              },
              {
                id: 'search',
                kind: 'find',
                object: 'lost-flower',
                shape: 'flower',
                goal: 'Trova il fiore',
                hints: ['Guarda a est.', 'Oltre la panchina.'],
                guide: { area: 'town', x: 4, z: -3 },
                at: { area: 'town', x: 10, z: -3 },
                line: 'Eccolo!',
              },
            ],
            changes: [],
            rewards: [],
          },
        ],
      },
    },
    seasons: {},
    days: {},
    surprises: {},
    catches: {
      'shy-squid': { id: 'shy-squid', number: 9, name: 'Calamaro timido', drawing: 'music-tape', text: 'Si nasconde dietro un dito.' },
      'old-comb': { id: 'old-comb', number: 2, name: 'Pettine vecchio', drawing: 'pajama-fish', text: 'Gli manca un dente.' },
      'left-boot': { id: 'left-boot', number: 5, name: 'Stivale sinistro', drawing: 'sideways-crab', text: 'Il destro è a casa.' },
    },
    items: {},
    texts: {},
  };
}
