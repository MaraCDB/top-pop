import { act, renderHook } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { newGame, type GameState } from '../core/state';
import type { World } from '../scene/world';
import { FakeStorage } from '../test/fake-storage';
import { threeStoriesCatalog } from '../test/three-stories';
import { loadCatalog } from './catalog';
import { createControls } from './controls';
import { createGame } from './game';
import { useStory } from './use-story';

const catalog = { ...threeStoriesCatalog(), texts: loadCatalog().texts };
const watching: GameState = {
  ...newGame(),
  unrolled: ['wood', 'beach'],
  time: 'night',
  followed: 'finale',
  stories: { finale: { done: [], step: 'watch', hint: 1, choices: {} } },
};

function openStories(storage: FakeStorage) {
  const game = createGame(catalog, storage, () => new Date(2026, 5, 1));
  const holdCast = vi.fn<World['holdCast']>();
  const world = { on: () => () => {}, goTo() {}, holdCast, status: { where: watching.where } as World['status'] } as Partial<World> as World;
  const controls = createControls();
  const { result, unmount } = renderHook(() => useStory(game, world, controls, 'playing'));
  return { game, holdCast, stories: () => result.current, unmount };
}

describe('useStory at the end of a finale', () => {
  function endFinale() {
    const storage = new FakeStorage();
    createGame(catalog, storage, () => new Date(2026, 5, 1)).change(() => watching);
    const opened = openStories(storage);
    act(() => opened.game.story({ type: 'talk', story: 'finale', resident: 'nilo' }));
    return { ...opened, storage };
  }

  it('keeps the people of the last step until the message after the film is closed', () => {
    const { stories, holdCast } = endFinale();
    expect(stories().panel).toMatchObject({ kind: 'closing', title: 'Evviva!' });
    expect(holdCast).toHaveBeenLastCalledWith(true);

    act(() => stories().close());
    expect(stories().panel).toMatchObject({ kind: 'closing', title: 'Complimenti, hai finito il primo capitolo!' });
    expect(holdCast).toHaveBeenLastCalledWith(true);

    act(() => stories().close());
    expect(stories().panel).toBeNull();
    expect(holdCast).toHaveBeenLastCalledWith(false);
  });

  it('shows the message once: neither when the page opens again with it unread, nor at a later chapter', () => {
    const { storage, unmount } = endFinale();
    unmount();
    const { game, stories } = openStories(storage);
    expect(game.state.stories.finale.done).toEqual(['finale-1']);
    expect(stories().panel).toBeNull();

    act(() => game.story({ type: 'start', story: 'nilo' }));
    act(() => stories().close());
    act(() => game.story({ type: 'talk', story: 'nilo', resident: 'nilo' }));
    expect(stories().panel).toMatchObject({ kind: 'closing', title: 'Evviva!' });
    act(() => stories().close());
    expect(stories().panel).toBeNull();
  });
});
