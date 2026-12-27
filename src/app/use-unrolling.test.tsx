import { act, renderHook } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { World, WorldEvent } from '../scene/world';
import { useUnrolling } from './use-unrolling';

describe('useUnrolling', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('is on during the show, then has news for a few seconds', () => {
    let send!: (event: WorldEvent) => void;
    const world = { on: (listener: typeof send) => ((send = listener), () => {}) } as Pick<World, 'on'> as World;
    const { result } = renderHook(() => useUnrolling(world));
    expect(result.current).toEqual({ isUnrolling: false, hasNews: false });

    act(() => send({ type: 'unrolling', piece: 'wood' }));
    expect(result.current).toEqual({ isUnrolling: true, hasNews: false });
    act(() => send({ type: 'changed' }));
    expect(result.current.isUnrolling).toBe(true);
    act(() => send({ type: 'unrolled', piece: 'wood' }));
    expect(result.current).toEqual({ isUnrolling: false, hasNews: true });
    act(() => void vi.advanceTimersByTime(6000));
    expect(result.current).toEqual({ isUnrolling: false, hasNews: false });
  });
});
