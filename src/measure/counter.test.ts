import { fireEvent, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { World } from '../scene/world';
import { measureCity } from './counter';

const FRAME = 16;

describe('measureCity', () => {
  let status: World['status'];
  let pending: Map<number, FrameRequestCallback>;
  let requests: number;
  let time: number;
  let stop: () => void;
  let isHidden: boolean;

  const canvas = document.createElement('canvas');
  const box = () => screen.getByRole('button', { name: 'Ricomincia la misura' });
  const lines = () => box().textContent!.split('\n');

  function pass(frames: number, milliseconds = FRAME) {
    for (let frame = 0; frame < frames; frame++) {
      const run = [...pending.values()];
      pending.clear();
      time += milliseconds;
      run.forEach((callback) => callback(time));
    }
  }

  function setHidden(hidden: boolean) {
    isHidden = hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  }

  beforeEach(() => {
    pending = new Map();
    requests = 0;
    time = 0;
    isHidden = false;
    status = { quality: { pixelRatio: 2, shadows: 'static', trees: 95, outlines: 'all' }, isReady: true, calls: 54, triangles: 263874 } as World['status'];
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => (pending.set(++requests, run), requests));
    vi.stubGlobal('cancelAnimationFrame', (request: number) => pending.delete(request));
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => isHidden);
    vi.spyOn(performance, 'now').mockReturnValue(2140);
    vi.spyOn(canvas, 'getContext').mockReturnValue({
      RENDERER: 1,
      getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 2 }),
      getParameter: (name: number) => (name === 2 ? 'Mali-G57' : 'WebKit WebGL'),
    } as unknown as null);
    stop = measureCity({ get status() { return status; } } as World, canvas);
  });

  afterEach(() => {
    stop();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shows the frame times, the render counts, the quality, the loading time and the graphics card', () => {
    pass(1, 100);
    pass(30);

    expect(lines()).toEqual([
      'fotogrammi 21',
      'media 16.0 ms',
      'p95 16.0 ms',
      'peggiore 16.0 ms',
      'draw call 54',
      'triangoli 263874',
      'pixel ratio 2',
      'ombre calcolate',
      'alberi 95',
      'contorni tutti',
      'caricamento 2.1 s',
      'Mali-G57',
    ]);
  });

  it('tells the quality in use at the moment', () => {
    status = { ...status, quality: { pixelRatio: 1, shadows: 'drawn', trees: 30, outlines: 'near' } };
    pass(30);

    expect(lines()).toEqual(expect.arrayContaining(['pixel ratio 1', 'ombre disegnate', 'alberi 30', 'contorni vicini']));
  });

  it('writes the box at most three times a second', async () => {
    let writes = 0;
    const watching = new MutationObserver((changes) => (writes += changes.length));
    watching.observe(box(), { childList: true });

    pass(125, 8);
    await Promise.resolve();
    watching.disconnect();

    expect(writes).toBeLessThanOrEqual(3);
    expect(writes).toBeGreaterThan(0);
  });

  it('starts again with a tap on the box', () => {
    pass(30);

    fireEvent.click(box());

    expect(lines().slice(0, 2)).toEqual(['fotogrammi 0', 'media -']);
  });

  it('does not count the time the page was hidden', () => {
    pass(22);
    setHidden(true);
    setHidden(false);
    pass(1, 60_000);
    pass(30);

    expect(lines()).toContain('peggiore 16.0 ms');
  });

  it('does not count the frames while the city is built again', () => {
    pass(22);
    status = { ...status, isReady: false };
    pass(5, 500);
    status = { ...status, isReady: true };
    pass(30);

    expect(lines()).toContain('peggiore 16.0 ms');
  });

  it('leaves nothing behind when it stops', () => {
    stop();

    expect(screen.queryByRole('button')).toBeNull();
    expect(pending.size).toBe(0);
  });
});
