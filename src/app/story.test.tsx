import { act, fireEvent, render, screen, within } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listZones } from '../core/areas';
import { playUntil } from '../core/playthrough';
import type { Step } from '../core/sheets';
import { unrollPiece } from '../core/rules';
import { newGame, type GameState } from '../core/state';
import { activeChanges, sceneOf } from '../core/story';
import { DEFAULT_LOOK } from '../scene/avatar';
import type { World } from '../scene/world';
import { FakeStorage } from '../test/fake-storage';
import { SLOW_TEST_TIMEOUT_MS } from '../test/slow-test';
import { App } from './App';
import { loadCatalog } from './catalog';
import { createGame, type Game } from './game';

vi.mock('../scene/sign-texture', async () => {
  const { Texture } = await import('three');
  return { createSignTexture: async () => new Texture() };
});
vi.mock('../scene/stage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../scene/stage')>()),
  createStage: () => ({ prepare: async () => {}, draw() {}, refreshShadows() {}, resize() {}, cost: { calls: 1, triangles: 1 }, dispose() {} }),
}));

const SETTLED = 420;
const LOOK = 200;
const LONGEST_TRIP = 60_000;
const STORY_TIMEOUT_MS = 5 * SLOW_TEST_TIMEOUT_MS;
const MOST_TURNS = 20;
const SCREEN = { width: 1440, height: 900 };
const catalog = loadCatalog();
const { texts } = catalog;
const areas = [...Object.values(catalog.pieces), ...Object.values(catalog.places).flatMap(listZones)];

let game: Game;
const world = () => (window as unknown as { topPop: { world: World } }).topPop.world;
const stepNow = (story: string) => sceneOf(game.state, catalog, story)?.step;
const panel = () => screen.queryByRole('dialog');
const pass = (time: number) => act(async () => void (await vi.advanceTimersByTimeAsync(time)));

async function repeatWhile(isNeeded: () => unknown, action: () => Promise<void>) {
  for (let turn = 0; turn < MOST_TURNS && isNeeded(); turn += 1) await action();
}

async function press(button: HTMLElement) {
  await act(async () => void fireEvent.click(button));
  await pass(SETTLED);
}

async function tapCanvas(left: number, top: number) {
  const canvas = document.querySelector('canvas')!;
  await act(async () => {
    for (const type of ['pointerdown', 'pointerup']) {
      canvas.dispatchEvent(Object.assign(new MouseEvent(type, { clientX: left, clientY: top, bubbles: true }), { pointerId: 1 }));
    }
  });
}

async function arrive() {
  let last = '';
  let looksWithoutMoving = 0;
  for (let time = 0; time < LONGEST_TRIP && !panel() && looksWithoutMoving < 4; time += LOOK) {
    await pass(LOOK);
    const { where, view } = world().status;
    const now = JSON.stringify([where, view]);
    looksWithoutMoving = now === last ? looksWithoutMoving + 1 : 0;
    last = now;
  }
  await pass(SETTLED);
}

async function takeMeThere(heading: string) {
  await press(screen.getByRole('button', { name: texts.missions }));
  const note = screen.getByRole('heading', { name: (name) => name.startsWith(heading) }).closest('li')!;
  await press(within(note).getByRole('button', { name: texts['take-me-there'] }));
  await arrive();
}

async function answerPanel(dialog: HTMLElement, step?: Step) {
  const piece = (text: string) => within(dialog).queryByRole('button', { name: (name) => name.endsWith(text) });
  if (step?.kind === 'order' && piece(step.pieces[0].text)) {
    for (const { text } of step.pieces) await press(piece(text)!);
    return;
  }
  await press(within(dialog).getAllByRole('button')[0]);
}

async function touchObject({ area, x, z }: { area: string; x: number; z: number }) {
  const { left, top } = world().project({ area, x, z }, 0.5);
  await tapCanvas(left, top);
  await arrive();
}

function spotOfNode(id: string) {
  const area = areas.find(({ nodes }) => nodes.some((node) => node.id === id))!;
  const { x, z } = area.nodes.find((node) => node.id === id)!;
  return { area: area.id, x, z };
}

async function play(story: string, step: Step) {
  const dialog = panel();
  if (dialog) return answerPanel(dialog, step);
  await takeMeThere(catalog.residents[catalog.stories[story].leader].name);
  if (panel() || stepNow(story)?.id !== step.id) return;
  if (step.kind === 'find') await touchObject(step.at);
  if (step.kind === 'use') await touchObject(spotOfNode(step.node));
}

async function closeAndRetryPuzzle(step: Extract<Step, { kind: 'order' }>) {
  await repeatWhile(() => panel() && !screen.queryByText(step.prompt), () => answerPanel(panel()!));
  await press(screen.getByRole('button', { name: texts.close }));
  expect(panel(), `the puzzle "${step.id}" is closed`).toBeNull();
  await press(screen.getByRole('button', { name: /^Riprova: / }));
  expect(screen.queryByText(step.prompt), `the puzzle "${step.id}" is open again`).not.toBeNull();
}

async function openGame(storage: FakeStorage) {
  game = createGame(catalog, storage, () => new Date());
  game.change((state) => ({ ...state, player: { name: 'Pia', look: DEFAULT_LOOK } }));
  render(<App game={game} storage={storage} />);
  await repeatWhile(() => screen.queryByRole('progressbar'), () => pass(SETTLED));
  await pass(SETTLED);
}

async function playStory(story: string, chapters = catalog.stories[story].chapters) {
  const steps = chapters.flatMap((chapter) => chapter.steps);

  expect(stepNow(story)?.id, 'the first step').toBe(steps[0].id);
  for (const [index, step] of steps.entries()) {
    try {
      if (step.kind === 'order') await closeAndRetryPuzzle(step);
      await repeatWhile(() => stepNow(story)?.id === step.id, () => play(story, step));
    } catch (cause) {
      throw new Error(`The step "${step.id}" cannot be played`, { cause });
    }
    expect(stepNow(story)?.id, `the step after "${step.id}"`).toBe(steps[index + 1]?.id);
  }
  await repeatWhile(panel, () => answerPanel(panel()!));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 28, 15));
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(SCREEN.width);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(SCREEN.height);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, SCREEN.width, SCREEN.height));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function unrollReadyPiece() {
  await takeMeThere(texts['rolled-zone']);
  await press(screen.getByRole('button', { name: texts.unroll }));
  await repeatWhile(() => world().status.view === 'show', () => pass(1000));
}

it("plays the story of Nilo from the first talk to the open wood, with the real city", { timeout: STORY_TIMEOUT_MS }, async () => {
  await openGame(new FakeStorage());
  await playStory('nilo');
  expect(game.state.stories.nilo.done).toEqual(['nilo-1', 'nilo-2', 'nilo-3']);
  expect([...game.state.items].sort()).toEqual(['flavour-poster', 'ice-cream-lamp', 'mini-kiosk']);
  expect(game.state.unrolled).toEqual([]);

  await unrollReadyPiece();
  expect(game.state.unrolled).toEqual(['wood']);
  expect(world().status.view).toBe('city');
  expect(console.error).not.toHaveBeenCalled();
});

it.each(['ines', 'nilo'])('plays the two chapters of Ines while the story of Nilo waits, with the real city and %s followed', { timeout: STORY_TIMEOUT_MS }, async (followed) => {
  const storage = new FakeStorage();
  const niloHalfway = playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-2', step: 'taste-order' });
  createGame(catalog, storage, () => new Date()).change(() => ({ ...niloHalfway, followed }));
  await openGame(storage);
  await playStory('ines', catalog.stories.ines.chapters.slice(0, 2));

  expect(game.state.stories.ines.done).toEqual(['ines-1', 'ines-2']);
  expect([...game.state.items].sort()).toEqual(['city-poster', 'ice-cream-lamp', 'tape-stack']);
  expect(stepNow('nilo')?.id).toBe('taste-order');
  expect(world().status.where.area).toBe('video-shop');
  expect(console.error).not.toHaveBeenCalled();
});

it('plays the last chapter of Ines from her shop to the open beach, with the real city', { timeout: STORY_TIMEOUT_MS }, async () => {
  const storage = new FakeStorage();
  const start = playUntil(catalog, playUntil(catalog, newGame(), { story: 'ines', chapter: 'ines-2' }), { story: 'teo', chapter: 'teo-3' });
  createGame(catalog, storage, () => new Date()).change(() => ({ ...start, time: 'day', followed: null }));
  await openGame(storage);
  await playStory('ines', catalog.stories.ines.chapters.slice(2));

  expect(game.state.stories.ines.done).toEqual(['ines-1', 'ines-2', 'ines-3']);
  expect(game.state.items).toEqual([...start.items, 'video-recorder']);
  expect(game.state.time).toBe('day');
  expect(world().status.where.area).toBe('home');
  expect(game.state.unrolled).toEqual(['wood']);

  await unrollReadyPiece();
  expect(game.state.unrolled).toEqual(['wood', 'beach']);
  expect(world().status.view).toBe('city');
  expect(console.error).not.toHaveBeenCalled();
});

it.each([
  { others: 'the others not begun', prepare: (state: GameState) => state },
  {
    others: 'the story of Ines in progress',
    prepare: (state: GameState) => playUntil(catalog, state, { story: 'ines', chapter: 'ines-1', step: 'tape-order' }),
  },
])('plays the story of Teo from the open wood to his house, with the real city and $others', { timeout: STORY_TIMEOUT_MS }, async ({ prepare }) => {
  const storage = new FakeStorage();
  const niloDone = playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-3' });
  const start = prepare(unrollPiece(niloDone, catalog, 'wood'));
  createGame(catalog, storage, () => new Date()).change(() => ({ ...start, time: 'day', followed: 'teo' }));
  await openGame(storage);
  await playStory('teo');

  expect(game.state.stories.teo.done).toEqual(['teo-1', 'teo-2', 'teo-3']);
  expect(game.state.items).toEqual(expect.arrayContaining(['leaf-rug', 'small-lantern', 'tower-model']));
  expect(game.state.stories.ines).toEqual(start.stories.ines);
  expect(game.state.time).toBe('night');
  expect(world().status.where.area).toBe('tower');
  expect(console.error).not.toHaveBeenCalled();
});

it('goes on with the story of Teo while the ones of Nilo and Ines are open too', { timeout: STORY_TIMEOUT_MS }, async () => {
  const storage = new FakeStorage();
  const inesOpen = playUntil(catalog, newGame(), { story: 'ines', chapter: 'ines-1', step: 'tape-newsstand-piece' });
  const niloOpen = playUntil(catalog, inesOpen, { story: 'nilo', chapter: 'nilo-2', step: 'taste-order' });
  createGame(catalog, storage, () => new Date()).change(() => ({ ...niloOpen, unrolled: ['wood'], time: 'day', followed: 'teo' }));
  await openGame(storage);
  await playStory('teo');

  expect(game.state.stories.teo.done).toEqual(['teo-1', 'teo-2', 'teo-3']);
  expect([stepNow('nilo')?.id, stepNow('ines')?.id]).toEqual(['taste-order', 'tape-newsstand-piece']);
  expect(console.error).not.toHaveBeenCalled();
});

describe('the finale, with the real city', () => {
  const beachOpen = () => unrollPiece(playUntil(catalog, newGame(), { story: 'ines', chapter: 'ines-3' }), catalog, 'beach');
  const looksOf = () => Object.fromEntries(activeChanges(game.state, catalog).map(({ node, variant }) => [node, variant]));

  async function openAt(state: GameState) {
    const storage = new FakeStorage();
    createGame(catalog, storage, () => new Date()).change(() => state);
    await openGame(storage);
  }

  it('is played from the open beach to the lit screen', { timeout: STORY_TIMEOUT_MS }, async () => {
    const start = beachOpen();
    await openAt({ ...start, time: 'day' });
    await playStory('finale');

    expect(game.state.stories.finale.done).toEqual(['finale-1']);
    expect(game.state.items).toEqual([...start.items, 'directors-chair']);
    expect(game.state.time).toBe('night');
    expect(looksOf()).toMatchObject({ 'beach-screen': 'lit', 'beach-projector': 'on', 'beach-chairs': 'rows' });
    expect(world().status.where.area).toBe('beach');
    expect(console.error).not.toHaveBeenCalled();
  });

  it('ends with the line of the film, then the prize, then the message of the first part', { timeout: STORY_TIMEOUT_MS }, async () => {
    const film = catalog.stories.finale.chapters[0].steps.at(-1)!;
    await openAt(playUntil(catalog, beachOpen(), { story: 'finale', chapter: 'finale-1', step: film.id }));
    await repeatWhile(() => stepNow('finale'), () => play('finale', film));

    const readings: string[] = [];
    await repeatWhile(panel, async () => {
      readings.push(panel()!.textContent!);
      await answerPanel(panel()!);
    });

    expect(readings).toHaveLength(3);
    expect(readings[0]).toContain(film.kind === 'use' && film.line);
    expect(readings[1]).toContain(catalog.items['directors-chair'].name);
    for (const key of ['part-done', 'part-done-next', 'part-done-city']) expect(readings[2]).toContain(texts[key]);
    expect(console.error).not.toHaveBeenCalled();
  });
});
