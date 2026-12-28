import { describe, expect, it } from 'vitest';
import { playUntil } from '../core/playthrough';
import type { Catalog } from '../core/sheets';
import { newGame } from '../core/state';
import { threeStoriesCatalog } from '../test/three-stories';
import { loadCatalog } from './catalog';
import { interactWithStory } from './interactions';
import { mixPieces, panelsAfter, type Panel } from './panels';

const catalog: Catalog = { ...threeStoriesCatalog(), texts: loadCatalog().texts };
const { texts } = catalog;
const reach = (story: string, chapter: string, step?: string) => playUntil(catalog, newGame(), { story, chapter, step });

describe('mixPieces', () => {
  const pieces = ['a', 'b', 'c', 'd'].map((id) => ({ id, text: id }));

  it('never gives the solution, keeps every piece and mixes the same way every time', () => {
    for (let index = 0; index < 200; index += 1) {
      const stepId = `step-${index}`;
      const pair = pieces.slice(0, 2);
      expect(mixPieces(stepId, pieces)).not.toEqual(pieces);
      expect(mixPieces(stepId, pair)).toEqual([pair[1], pair[0]]);
      expect([...mixPieces(stepId, pieces)].sort((first, second) => first.id.localeCompare(second.id))).toEqual(pieces);
      expect(mixPieces(stepId, pieces)).toEqual(mixPieces(stepId, pieces));
    }
  });
});

describe('panelsAfter', () => {
  const talk: Panel = { kind: 'talk', title: 'Nilo', lines: ['Ciao.'], action: null };

  it('opens the first talk of a chapter that begins', () => {
    const state = reach('nilo', 'nilo-1', 'talk-to-nilo');
    expect(panelsAfter([], { type: 'chapterStarted', story: 'nilo', id: 'nilo-1' }, state, catalog)).toMatchObject([{ kind: 'talk', lines: ['Ciao.'] }]);
  });

  it('counts a wrong order on the open puzzle, and turns it into a confirmation when it is right', () => {
    const state = reach('nilo', 'nilo-2', 'sort-morning');
    const { panel } = interactWithStory('nilo', state, catalog)!;
    const [wrong] = panelsAfter([panel!], { type: 'wrongOrder', story: 'nilo' }, state, catalog);
    expect(wrong).toEqual({ ...panel, wrongAnswers: 1 });

    const done = reach('nilo', 'nilo-2');
    expect(panelsAfter([wrong], { type: 'stepDone', story: 'nilo', id: 'sort-morning' }, done, catalog)).toEqual([
      { kind: 'talk', title: 'Un capitolo', lines: [texts['right-order']], action: null },
    ]);
  });

  it('closes the chapter in one panel, with what was won and what has opened, after the panels still to read', () => {
    const state = reach('nilo', 'nilo-3');
    const events = [
      { type: 'chapterDone', story: 'nilo', id: 'nilo-3' },
      { type: 'reward', item: 'ice-cream-lamp' },
      { type: 'storyDone', story: 'nilo', id: 'nilo' },
      { type: 'rollReady', piece: 'wood' },
      { type: 'rollReady', piece: 'beach' },
    ] as const;
    const panels = events.reduce<Panel[]>((queue, event) => panelsAfter(queue, event, state, catalog), [talk]);

    expect(panels).toEqual([
      talk,
      {
        kind: 'closing',
        title: 'Evviva!',
        lines: ['Hai finito «Un capitolo».', 'Hai vinto: Lampada gelato!', 'La storia di Nilo è completa!', texts['roll-ready']],
      },
    ]);
  });
});
