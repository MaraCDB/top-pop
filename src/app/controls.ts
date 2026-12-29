import type { Point } from '../core/sheets';
import { onPageLeft } from './device';

const ARROWS = {
  ArrowUp: { x: 0, z: -1 },
  ArrowDown: { x: 0, z: 1 },
  ArrowLeft: { x: -1, z: 0 },
  ArrowRight: { x: 1, z: 0 },
};

type Arrow = keyof typeof ARROWS;
export type ControlKey = Arrow | 'Enter' | 'Escape';

export interface Commands {
  steer(direction: Point | null): void;
  confirm(): void;
  cancel(): void;
  key?(key: ControlKey, isDown: boolean): void;
}

export interface Controls {
  press(key: ControlKey): void;
  release(key: ControlKey): void;
  point(direction: Point | null): void;
  releaseAll(): void;
  connect(commands: Commands): () => void;
  listenToKeyboard(): () => void;
}

const isArrow = (key: string): key is Arrow => Object.hasOwn(ARROWS, key);
const isControlKey = (key: string): key is ControlKey => isArrow(key) || key === 'Enter' || key === 'Escape';
const isOnButtonOrLink = ({ target }: Event) => target instanceof Element && target.closest('button, a[href]') !== null;

/**
 * Creates the only place that turns the keyboard, the drawn pad and the joystick into commands: arrows and joystick steer, Enter (A) confirms and Escape (B) cancels.
 * The commands go to whoever is connected; what is held down passes on to the next one, and a disconnected one is told to stop.
 * Commands with `key` receive every key as it goes down and up instead, and are never told to steer, confirm or cancel: nothing held passes on to them, and what they hold is released when they are disconnected.
 * Everything held down is released when the player leaves the page, or with `releaseAll`: a key still down counts again only after a new press.
 */
export function createControls(): Controls {
  const held = new Set<ControlKey>();
  let pointed: Point | null = null;
  let commands: Commands | null = null;

  function direction(): Point | null {
    if (pointed) return pointed;
    const sum = { x: 0, z: 0 };
    for (const key of held) {
      if (!isArrow(key)) continue;
      sum.x += ARROWS[key].x;
      sum.z += ARROWS[key].z;
    }
    const length = Math.hypot(sum.x, sum.z);
    return length === 0 ? null : { x: sum.x / length, z: sum.z / length };
  }

  function steer(): void {
    if (!commands?.key) commands?.steer(direction());
  }

  function press(key: ControlKey): void {
    held.add(key);
    if (commands?.key) commands.key(key, true);
    else if (isArrow(key)) steer();
    else if (key === 'Enter') commands?.confirm();
    else commands?.cancel();
  }

  function release(key: ControlKey): void {
    if (!held.delete(key)) return;
    if (commands?.key) commands.key(key, false);
    else if (isArrow(key)) steer();
  }

  function releaseAll(): void {
    const released = [...held];
    held.clear();
    pointed = null;
    if (commands?.key) for (const key of released) commands.key(key, false);
    else steer();
  }

  return {
    press,
    release,
    releaseAll,
    point(next) {
      pointed = next;
      steer();
    },
    connect(next) {
      if (next.key) {
        held.clear();
        pointed = null;
      }
      commands = next;
      steer();
      return () => {
        if (!next.key) next.steer(null);
        else if (commands === next) releaseAll();
        if (commands === next) commands = null;
      };
    },
    listenToKeyboard() {
      const listening = new AbortController();
      const { signal } = listening;
      const stopWatchingPage = onPageLeft(releaseAll);
      window.addEventListener(
        'keydown',
        (event) => {
          const { key } = event;
          if (!isControlKey(key) || event.altKey || event.ctrlKey || event.metaKey) return;
          if (key === 'Enter' && !event.repeat && isOnButtonOrLink(event)) return;
          event.preventDefault();
          if (!event.repeat) press(key);
        },
        { signal },
      );
      window.addEventListener(
        'keyup',
        ({ key }) => {
          if (isControlKey(key)) release(key);
        },
        { signal },
      );
      return () => {
        listening.abort();
        stopWatchingPage();
        releaseAll();
      };
    },
  };
}
