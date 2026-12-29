import type { Catalog } from '../core/sheets';
import type { GameState } from '../core/state';
import { advanceStory, type GameEvent, type StoryAction } from '../core/story';
import { loadGame, replaceFlowerShopCopy, saveGame, type SaveStatus } from '../save/storage';

const POSITION_SAVE_DELAY = 5000;

export interface Game {
  readonly catalog: Catalog;
  readonly state: GameState;
  readonly saveStatus: SaveStatus;
  readonly isCalm: boolean;
  now(): Date;
  change(update: (state: GameState) => GameState): void;
  story(action: StoryAction): void;
  restartFlowerShop(): void;
  continueHere(): void;
  subscribe(listener: () => void): () => void;
  onEvent(listener: (event: GameEvent) => void): () => void;
}

function isOnlyMoved(before: GameState, after: GameState): boolean {
  return (Object.keys(after) as (keyof GameState)[]).every((key) => key === 'where' || after[key] === before[key]);
}

/**
 * Creates the running game from the progress on the device and saves every change.
 * `isCalm` is the choice of the player or, until there is one, `asksForLessMotion`, which comes from the device.
 * A change of position alone is written within 5 seconds, or as soon as the page is hidden.
 * `continueHere` takes the progress on the device after another tab has saved it.
 * `restartFlowerShop` empties the flowers and keeps the seeds; once this is saved, also the second copy of the flowers forgets the old ones.
 * `story` applies an action of the player to the stories; the listeners of `onEvent` hear its events after the save. When one of them calls `story` again, the new events come after the ones still to send.
 * It listens to the page for as long as the page lives: create it once.
 */
export function createGame(catalog: Catalog, storage: Storage | null, now: () => Date, asksForLessMotion = false): Game {
  const loaded = loadGame(storage);
  let state = loaded.state;
  let saveStatus: SaveStatus = storage !== null && loaded.canOverwrite ? 'saved' : 'failed';
  let hasUnsavedChanges = false;
  let positionTimer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const eventListeners = new Set<(event: GameEvent) => void>();
  const pendingEvents: GameEvent[] = [];

  function notify(): void {
    listeners.forEach((listener) => listener());
  }

  function sendEvent(event: GameEvent): void {
    [...eventListeners].forEach((listener) => {
      if (eventListeners.has(listener)) listener(event);
    });
  }

  function settle(status: SaveStatus): void {
    clearTimeout(positionTimer);
    positionTimer = undefined;
    saveStatus = status;
    hasUnsavedChanges = status !== 'saved';
  }

  function save(): void {
    const status = saveGame(storage, state);
    if (status === 'saved') state = { ...state, revision: state.revision + 1 };
    settle(status);
  }

  function saveInBackground(): void {
    const statusBefore = saveStatus;
    save();
    if (saveStatus !== statusBefore) notify();
  }

  function change(update: (state: GameState) => GameState): void {
    const updated = update(state);
    if (updated === state) return;
    const before = state;
    state = { ...updated, revision: before.revision };
    hasUnsavedChanges = true;
    if (isOnlyMoved(before, state)) positionTimer ??= setTimeout(saveInBackground, POSITION_SAVE_DELAY);
    else save();
    notify();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && hasUnsavedChanges) saveInBackground();
  });

  return {
    catalog,
    get state() {
      return state;
    },
    get saveStatus() {
      return saveStatus;
    },
    get isCalm() {
      return state.settings.calm ?? asksForLessMotion;
    },
    now,
    change,
    story(action) {
      const { state: advanced, events } = advanceStory(state, catalog, action);
      const isAlreadySending = pendingEvents.length > 0;
      pendingEvents.push(...events);
      try {
        change(() => advanced);
        if (isAlreadySending) return;
        for (const event of pendingEvents) sendEvent(event);
      } finally {
        if (!isAlreadySending) pendingEvents.length = 0;
      }
    },
    restartFlowerShop() {
      change((before) => ({ ...before, flowerShop: { ...before.flowerShop, state: null } }));
      if (storage && saveStatus === 'saved') replaceFlowerShopCopy(storage, state.flowerShop);
    },
    continueHere() {
      const onDevice = loadGame(storage);
      if (onDevice.status === 'ok') {
        state = onDevice.state;
        settle('saved');
      } else {
        save();
      }
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    onEvent(listener) {
      eventListeners.add(listener);
      return () => {
        eventListeners.delete(listener);
      };
    },
  };
}
