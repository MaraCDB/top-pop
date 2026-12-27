import { describe, expect, it } from 'vitest';
import { tinyCatalog } from '../test/tiny-catalog';
import { checkCatalog } from './check-catalog';
import type { Catalog, ItemSheet, ShapeName, SlotName, Step } from './sheets';

function changed(change: (catalog: Catalog) => void): Catalog {
  const catalog = tinyCatalog();
  change(catalog);
  return catalog;
}

const stepsOf = (catalog: Catalog) => catalog.stories.nilo.chapters[0].steps;
const talkStep = (catalog: Catalog) => stepsOf(catalog)[0] as Extract<Step, { kind: 'talk' }>;
const findStep = (catalog: Catalog) => stepsOf(catalog)[1] as Extract<Step, { kind: 'find' }>;

const withGuideAt = (distance: number) =>
  changed((catalog) => {
    findStep(catalog).guide = { area: 'town', x: 10 - distance, z: -3 };
  });

const withLineOf = (length: number) =>
  changed((catalog) => {
    catalog.residents.nilo.lines = [{ text: 'a'.repeat(length) }];
  });

const flowerItem = (earnedBy: ItemSheet['earnedBy']): ItemSheet => ({
  id: 'vase',
  name: 'Vaso',
  shape: 'flower',
  footprint: { width: 1, depth: 1 },
  surface: 'floor',
  earnedBy,
});

describe('checkCatalog', () => {
  it('accepts the tiny catalog', () => {
    expect(checkCatalog(tinyCatalog())).toEqual([]);
  });

  it('reports a duplicate node id with file and field', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        catalog.places.home.interior!.nodes[0].id = 'bench-1';
      }),
    );

    expect(errors[0]).toContain('doppio');
    expect(errors[0]).toContain('places/home.json, campo interior.nodes.0.id');
  });

  it('reports a step id used twice in one story', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        findStep(catalog).id = 'ask';
      }),
    );

    expect(errors[0]).toContain('campo chapters.0.steps.1.id');
    expect(errors[0]).toContain('doppio');
  });

  it('reports a sheet whose id differs from its file name', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        catalog.places.home.id = 'house';
      }),
    );

    expect(errors[0]).toContain('diverso dal nome del file');
  });

  it('reports references to missing sheets, nodes, shapes and colours without throwing', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        talkStep(catalog).resident = 'nobody';
        catalog.pieces.town.nodes[0].shape = 'spaceship' as ShapeName;
        catalog.pieces.town.nodes[0].color = 'gold' as SlotName;
        catalog.stories.nilo.chapters[0].changes = [{ node: 'ghost', variant: 'hidden' }];
        catalog.places.home.at.area = 'moon';
        catalog.residents.nilo.home = 'house-9';
      }),
    ).join('\n');

    for (const missing of ['nobody', 'spaceship', 'gold', 'ghost', 'moon', 'house-9']) expect(errors).toContain(`"${missing}"`);
  });

  it('copes with a catalog where the referenced sheets are gone', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        catalog.pieces = {};
        catalog.residents = {};
      }),
    );

    expect(errors.join('\n')).toContain('"nilo" non esiste');
  });

  it('accepts the hidden variant', () => {
    const catalog = changed((changedCatalog) => {
      changedCatalog.stories.nilo.chapters[0].changes = [{ node: 'bench-1', variant: 'hidden' }];
    });

    expect(checkCatalog(catalog)).toEqual([]);
  });

  it('limits every text to 140 characters and rejects empty ones', () => {
    expect(checkCatalog(withLineOf(140))).toEqual([]);
    expect(checkCatalog(withLineOf(141))[0]).toContain('140');
    expect(checkCatalog(withLineOf(0))[0]).toContain('testo vuoto');
  });

  it('wants an interior for rooms and a line for closed places', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        delete catalog.places.home.interior;
        catalog.places.park = { ...catalog.places.home, id: 'park', kind: 'closed' };
      }),
    );

    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain('campo interior');
    expect(errors[1]).toContain('campo lockedLine');
  });

  it('wants two hints and a sign object', () => {
    const errors = checkCatalog(
      changed((catalog) => {
        talkStep(catalog).hints = ['Solo uno.'] as unknown as [string, string];
        catalog.stories.nilo.signObject = undefined as unknown as ShapeName;
      }),
    );

    expect(errors[0]).toContain('campo signObject');
    expect(errors[1]).toContain('due hint');
  });

  it('keeps the guide of a find step at least 3 units from the object', () => {
    expect(checkCatalog(withGuideAt(3))).toEqual([]);
    expect(checkCatalog(withGuideAt(2.9))[0]).toContain('guide');
  });

  it('accepts a reward only from the chapter the item declares', () => {
    const rewarding = (earnedBy: ItemSheet['earnedBy']) =>
      changed((catalog) => {
        catalog.items.vase = flowerItem(earnedBy);
        catalog.stories.nilo.chapters[0].rewards = ['vase'];
      });

    expect(checkCatalog(rewarding({ chapter: 'nilo-1' }))).toEqual([]);
    expect(checkCatalog(rewarding({ surprise: 'kite' })).join('\n')).toContain("un'altra provenienza");
  });

  it('reports a released id that disappeared', () => {
    expect(checkCatalog(tinyCatalog(), ['pieces/gone'])[0]).toContain('pieces/gone');
    expect(checkCatalog(tinyCatalog(), ['pieces/town'])).toEqual([]);
  });
});
