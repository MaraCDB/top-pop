import { act, fireEvent, render, screen, within } from '@testing-library/preact';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Step } from '../core/sheets';
import { sceneOf } from '../core/story';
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
const steps = catalog.stories.nilo.chapters.flatMap((chapter) => chapter.steps);

let game: Game;
const world = () => (window as unknown as { topPop: { world: World } }).topPop.world;
const stepNow = () => sceneOf(game.state, catalog, 'nilo')?.step;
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

async function takeMeThere() {
  await press(screen.getByRole('button', { name: texts.missions }));
  await press(screen.getAllByRole('button', { name: texts['take-me-there'] })[0]);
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

async function play(step: Step) {
  const dialog = panel();
  if (dialog) return answerPanel(dialog, step);
  await takeMeThere();
  if (panel() || stepNow()?.id !== step.id) return;
  if (step.kind === 'find') await touchObject(step.at);
  if (step.kind === 'use') await touchObject({ area: 'park', ...catalog.places.park.interior!.nodes.find(({ id }) => id === step.node)! });
}

async function closeAndRetryPuzzle(step: Extract<Step, { kind: 'order' }>) {
  await repeatWhile(() => panel() && !screen.queryByText(step.prompt), () => answerPanel(panel()!));
  await press(screen.getByRole('button', { name: texts.close }));
  expect(panel(), `the puzzle "${step.id}" is closed`).toBeNull();
  await press(screen.getByRole('button', { name: /^Riprova: / }));
  expect(screen.queryByText(step.prompt), `the puzzle "${step.id}" is open again`).not.toBeNull();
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

it("plays the story of Nilo from the first talk to the open wood, with the real city", { timeout: STORY_TIMEOUT_MS }, async () => {
  const storage = new FakeStorage();
  game = createGame(catalog, storage, () => new Date());
  render(<App game={game} storage={storage} />);
  await repeatWhile(() => screen.queryByRole('progressbar'), () => pass(SETTLED));
  await pass(SETTLED);

  expect(stepNow()?.id, 'the first step').toBe(steps[0].id);
  for (const [index, step] of steps.entries()) {
    try {
      if (step.kind === 'order') await closeAndRetryPuzzle(step);
      await repeatWhile(() => stepNow()?.id === step.id, () => play(step));
    } catch (cause) {
      throw new Error(`The step "${step.id}" cannot be played`, { cause });
    }
    expect(stepNow()?.id, `the step after "${step.id}"`).toBe(steps[index + 1]?.id);
  }

  await repeatWhile(panel, () => answerPanel(panel()!));
  expect(game.state.stories.nilo.done).toEqual(['nilo-1', 'nilo-2', 'nilo-3']);
  expect([...game.state.items].sort()).toEqual(['flavour-poster', 'ice-cream-lamp', 'mini-kiosk']);
  expect(game.state.unrolled).toEqual([]);

  await takeMeThere();
  await press(screen.getByRole('button', { name: texts.unroll }));
  await repeatWhile(() => world().status.view === 'show', () => pass(1000));
  expect(game.state.unrolled).toEqual(['wood']);
  expect(world().status.view).toBe('city');
  expect(console.error).not.toHaveBeenCalled();
});
