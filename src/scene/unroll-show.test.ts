import { Mesh } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { woodPiece } from '../test/wood-piece';
import { createPalette } from './palette';
import { createFlock } from './particles';
import { createRoll } from './roll';
import { createUnrollShow } from './unroll-show';

describe('createUnrollShow', () => {
  const LENGTH = 36;
  const STEP = 0.05;

  function build({ hasFlock = true } = {}) {
    const reveal = { setFront: vi.fn(), setRise: vi.fn() };
    const show = createUnrollShow(LENGTH, createRoll(woodPiece(), createPalette(), 'ready'), reveal, hasFlock ? createFlock({ x: 0, z: 0 }) : null);
    const play = (seconds: number) => Array.from({ length: Math.round(seconds / STEP) }, () => show.advance(STEP)).filter(Boolean).length;
    return { reveal, show, play };
  }

  it('unties, unrolls, brings up the contents and lets the birds go, in this order', () => {
    const { show, play } = build();
    play(0.6);
    expect(show.front).toBe(0);
    play(1.5);
    expect(show.front).toBeGreaterThan(0);
    expect(show.front).toBeLessThan(LENGTH);
    expect(show.hasContentsUp).toBe(false);
    play(1.8);
    expect(show).toMatchObject({ front: LENGTH, hasContentsUp: true, isOver: false });
    play(2.6);
    expect(show.isOver).toBe(true);
  });

  it('is over with the contents up when there are no birds, and goes to the end in one step when asked', () => {
    const { show, reveal } = build({ hasFlock: false });
    show.advance(Infinity);
    expect(show).toMatchObject({ hasContentsUp: true, isOver: true });
    expect(reveal.setFront).toHaveBeenLastCalledWith(Infinity);
    expect(reveal.setRise).toHaveBeenLastCalledWith(1);
  });

  it('asks for new shadows while something moves on the ground, not at every frame and not for the birds', () => {
    const { play } = build();
    const asked = play(3.9);
    expect(asked).toBeGreaterThan(30);
    expect(asked).toBeLessThan(3.9 / STEP);
    expect(play(2)).toBe(0);
  });

  it('ends with any finale: it plays from the first moment to the last, and is freed when the show finishes', () => {
    const finale = { mesh: new Mesh(), fly: vi.fn(), dispose: vi.fn() };
    const show = createUnrollShow(LENGTH, createRoll(woodPiece(), createPalette(), 'ready'), { setFront: vi.fn(), setRise: vi.fn() }, finale);
    show.advance(STEP);
    expect(finale.fly).toHaveBeenLastCalledWith(0);
    expect(show.isOver).toBe(false);
    show.advance(Infinity);
    expect(finale.fly).toHaveBeenLastCalledWith(1);
    expect(show.isOver).toBe(true);
    expect(finale.dispose).not.toHaveBeenCalled();
    show.finish();
    expect(finale.dispose).toHaveBeenCalledOnce();
  });

  it('leaves the piece complete also when it is stopped halfway', () => {
    const { show, reveal, play } = build();
    play(2);
    show.finish();
    expect(reveal.setFront).toHaveBeenLastCalledWith(Infinity);
    expect(reveal.setRise).toHaveBeenLastCalledWith(1);
  });
});
