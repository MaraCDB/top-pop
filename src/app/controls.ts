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
 * Everything held down is released when the player leaves the page, or with `releaseAll`: an arrow still down counts again only after a new press.
 */
export function createControls(): Controls {
  const held = new Set<Arrow>();
  let pointed: Point | null = null;
  let commands: Commands | null = null;

  function direction(): Point | null {
    if (pointed) return pointed;
    const sum = { x: 0, z: 0 };
    for (const arrow of held) {
      sum.x += ARROWS[arrow].x;
      sum.z += ARROWS[arrow].z;
    }
    const length = Math.hypot(sum.x, sum.z);
    return length === 0 ? null : { x: sum.x / length, z: sum.z / length };
  }

  function steer(): void {
    commands?.steer(direction());
  }

  function press(key: ControlKey): void {
    if (isArrow(key)) {
      held.add(key);
      steer();
    } else if (key === 'Enter') commands?.confirm();
    else commands?.cancel();
  }

  function release(key: ControlKey): void {
    if (isArrow(key) && held.delete(key)) steer();
  }

  function releaseAll(): void {
    held.clear();
    pointed = null;
    steer();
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
      commands = next;
      steer();
      return () => {
        next.steer(null);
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
