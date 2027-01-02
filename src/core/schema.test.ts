import { describe, expect, it } from 'vitest';
import { tinyCatalog } from '../test/tiny-catalog';
import { checkCatalog } from './check-catalog';
import { parseSheets } from './schema';
import type { Catalog, SheetFolder } from './sheets';

function toFiles(catalog: Catalog): Record<string, unknown> {
  return Object.fromEntries(
    (Object.keys(catalog) as SheetFolder[])
      .filter((folder) => folder !== 'texts')
      .flatMap((folder) => Object.entries(catalog[folder]).map(([id, sheet]) => [`${folder}/${id}.json`, sheet])),
  );
}

describe('parseSheets', () => {
  it('groups valid sheets by folder and merges the texts', () => {
    const { catalog, errors } = parseSheets({
      ...toFiles(tinyCatalog()),
      'texts/interface.json': { play: 'Gioca' },
      'texts/board.json': { board: 'Bacheca' },
    });

    expect(errors).toEqual([]);
    expect(catalog).toEqual({ ...tinyCatalog(), texts: { play: 'Gioca', board: 'Bacheca' } });
  });

  it('accepts the sheet types that have no sheets yet', () => {
    const layer = { palette: { grass: '#8fd65a' }, glow: { window: 1 }, variants: { 'bench-1': 'hidden' }, light: { sun: 0.5 } };
    const { catalog, errors } = parseSheets({
      'seasons/spring.json': { id: 'spring', layer },
      'days/fair.json': { id: 'fair', name: 'Fiera', date: '05-01', firstDate: '2027-05-01', layer: {}, story: 'fair', boardNote: 'Fiera!' },
      'surprises/kite.json': {
        id: 'kite',
        at: { area: 'town', x: 1, z: 1 },
        time: 'always',
        node: { id: 'kite-node', shape: 'flower', x: 1, z: 1 },
        lines: ['Un aquilone!'],
        sticker: 'Aquilone',
        boardNote: 'Guarda su.',
      },
      'catches/boot.json': { id: 'boot', number: 1, name: 'Stivale', drawing: 'pajama-fish', text: 'Uno stivale.' },
      'items/vase.json': {
        id: 'vase',
        name: 'Vaso',
        shape: 'flower',
        footprint: { width: 1, depth: 1 },
        surface: 'floor',
        earnedBy: { surprise: 'kite' },
      },
    });

    expect(errors).toEqual([]);
    expect(catalog.seasons.spring.layer).toEqual(layer);
  });

  it('reports wrong fields in Italian with file and field', () => {
    expect(parseSheets({ 'pieces/a.json': { id: 'b' } }).errors).not.toEqual([]);

    const town = { ...tinyCatalog().pieces.town, anchor: { x: 0, z: 0, angle: 45 }, nodez: [] };
    const { errors } = parseSheets({ 'pieces/town.json': town });

    expect(errors.join('\n')).toContain('pieces/town.json, campo anchor.angle: ');
    expect(errors.join('\n')).toContain('nodez');
  });

  it('accepts sand and rectangles of water on a piece, and refuses another ground and round water', () => {
    const errorsOf = (changes: object) => parseSheets({ 'pieces/town.json': { ...tinyCatalog().pieces.town, ...changes } }).errors;

    expect(errorsOf({ ground: 'beach-sand', water: [{ x: 1, z: 2, halfWidth: 3, halfDepth: 4 }] })).toEqual([]);
    expect(errorsOf({ ground: 'sand' })).toEqual([expect.stringContaining('pieces/town.json, campo ground: ')]);
    expect(errorsOf({ water: [{ x: 1, z: 2, radius: 3 }] }).join()).toContain('pieces/town.json, campo water.0');
  });

  it('accepts the changes of a step and who turns in it, and refuses an unknown field of it', () => {
    const errorsOf = (fields: object) => {
      const story = structuredClone(tinyCatalog().stories.nilo);
      Object.assign(story.chapters[0].steps[0], fields);
      return parseSheets({ 'stories/nilo.json': story }).errors;
    };

    expect(errorsOf({ changes: [{ node: 'bench-1', variant: 'hidden' }] })).toEqual([]);
    expect(errorsOf({ cast: [{ resident: 'nilo', at: { area: 'town', x: 0, z: 3 }, isTurned: true }] })).toEqual([]);
    expect(errorsOf({ cast: [{ resident: 'nilo', at: { area: 'town', x: 0, z: 3 }, isTurned: false }] })).toEqual([expect.stringContaining('stories/nilo.json, campo chapters.0.steps.0.cast.0.isTurned: ')]);
    expect(errorsOf({ change: [] })).toEqual([expect.stringContaining('stories/nilo.json, campo chapters.0.steps.0')]);
    expect(errorsOf({ changes: [{ node: 'bench-1' }] })).toEqual([expect.stringContaining('stories/nilo.json, campo chapters.0.steps.0.changes.0.variant: ')]);
  });

  it('accepts a room at least as large as the usual one, and refuses a smaller size', () => {
    const errorsOf = (width: number, depth: number) => {
      const home = tinyCatalog().places.home;
      return parseSheets({ 'places/home.json': { ...home, interior: { ...home.interior!, size: { width, depth } } } }).errors;
    };

    expect(errorsOf(16, 11)).toEqual([]);
    expect(errorsOf(20, 14)).toEqual([]);
    for (const [width, depth, field] of [
      [0, 0, 'width'],
      [-4, 14, 'width'],
      [2, 1, 'depth'],
      [15.9, 11, 'width'],
    ] as const) {
      expect(errorsOf(width, depth)).toContainEqual(expect.stringContaining(`places/home.json, campo interior.size.${field}: `));
    }
  });

  it('accepts a node that opens a panel of a room, and refuses an unknown panel', () => {
    const errorsWith = (opensPanel: string) => {
      const { places } = tinyCatalog();
      const interior = { ...places.home.interior!, nodes: [{ id: 'easel', shape: 'bush', x: 0, z: 0, opensPanel }] };
      return parseSheets({ ...toFiles(tinyCatalog()), 'places/home.json': { ...places.home, interior } }).errors;
    };

    expect(errorsWith('pictures')).toEqual([]);
    expect(errorsWith('shop')).toEqual([expect.stringContaining('places/home.json, campo interior.nodes.0.opensPanel')]);
  });

  it('leaves a missing sign object and missing hints to the catalog check', () => {
    const story = structuredClone(tinyCatalog().stories.nilo) as unknown as Record<string, unknown> & {
      chapters: { steps: Record<string, unknown>[] }[];
    };
    delete story.signObject;
    delete story.chapters[0].steps[0].hints;

    const { catalog, errors } = parseSheets({ ...toFiles(tinyCatalog()), 'stories/nilo.json': story });

    expect(errors).toEqual([]);
    expect(checkCatalog(catalog).join('\n')).toContain('signObject');
    expect(checkCatalog(catalog).join('\n')).toContain('due hint');
  });

  it('accepts a resident look without shapes or with them, and refuses a wrong shape or hair style', () => {
    const { nilo } = tinyCatalog().residents;
    const errorsOf = (look: object) => parseSheets({ 'residents/nilo.json': { ...nilo, look: { ...nilo.look, ...look } } }).errors;

    expect(errorsOf({})).toEqual([]);
    expect(errorsOf({ topShape: 'shirt', bottomShape: 'dungarees', hairStyle: 'long' })).toEqual([]);
    expect(errorsOf({ topShape: 'cape' })).toEqual([expect.stringContaining('residents/nilo.json, campo look.topShape: ')]);
    expect(errorsOf({ bottomShape: 'tshirt' })).toEqual([expect.stringContaining('residents/nilo.json, campo look.bottomShape: ')]);
    expect(errorsOf({ hairStyle: 'mullet' })).toEqual([expect.stringContaining('residents/nilo.json, campo look.hairStyle: ')]);
  });

  it('accepts a resident look without costume pieces or with them, and refuses an unknown animal', () => {
    const { nilo } = tinyCatalog().residents;
    const errorsOf = (look: object) => parseSheets({ 'residents/nilo.json': { ...nilo, look: { ...nilo.look, ...look } } }).errors;

    expect(nilo.look).not.toHaveProperty('headPiece');
    expect(errorsOf({})).toEqual([]);
    expect(errorsOf({ headPiece: 'cat' })).toEqual([]);
    expect(errorsOf({ headPiece: 'none', bodyPiece: 'cat', backPiece: 'cat' })).toEqual([]);
    for (const field of ['headPiece', 'bodyPiece', 'backPiece']) {
      expect(errorsOf({ [field]: 'dragon' })).toEqual([expect.stringContaining(`residents/nilo.json, campo look.${field}: `)]);
    }
  });

  it('reports a text key defined twice and an unknown folder', () => {
    const { errors } = parseSheets({
      'texts/a.json': { play: 'Gioca' },
      'texts/b.json': { play: 'Via' },
      'monsters/c.json': {},
    });

    expect(errors[0]).toContain('doppia');
    expect(errors[1]).toContain('monsters');
  });

  it('reports a folder named like an object member instead of throwing', () => {
    const { errors } = parseSheets({ 'constructor/a.json': {}, '__proto__/b.json': {} });

    expect(errors).toEqual([
      'constructor/a.json: cartella di schede sconosciuta "constructor"',
      '__proto__/b.json: cartella di schede sconosciuta "__proto__"',
    ]);
  });
});
