import { useEffect, useState } from 'preact/hooks';
import type { RefObject } from 'preact';
import { startingQuality } from '../scene/quality';
import { createWorld, type World } from '../scene/world';
import type { Game } from './game';

export interface WorldLoading {
  world: World | null;
  progress: { done: number; total: number };
  failure: 'undrawable' | 'broken' | null;
}

/**
 * Builds the city on the canvas and keeps it as large as the canvas, until the component goes away.
 * `progress` starts again from 0 when the city is rebuilt after a lost graphics context; `failure` tells that the city was never drawn (`undrawable`) or that it could not be rebuilt (`broken`).
 */
export function useWorld(canvasRef: RefObject<HTMLCanvasElement | null>, game: Game, movesOnRoadTap: boolean): WorldLoading {
  const [world, setWorld] = useState<World | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 1 });
  const [failure, setFailure] = useState<WorldLoading['failure']>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    let isGone = false;
    let close = () => {};

    function open(opened: World): void {
      if (isGone) {
        opened.dispose();
        return;
      }
      const watcher = new ResizeObserver(() => {
        opened.resize();
        opened.frame(0);
      });
      close = () => {
        watcher.disconnect();
        opened.dispose();
      };
      opened.on(({ type }) => {
        if (type !== 'failed') return;
        close();
        close = () => {};
        setWorld(null);
        setFailure('broken');
      });
      watcher.observe(canvas);
      if (import.meta.env.DEV) Object.assign(window, { topPop: { game, world: opened } });
      setWorld(opened);
    }

    createWorld(
      canvas,
      game,
      startingQuality(window.devicePixelRatio),
      (done, total) => {
        if (!isGone) setProgress({ done, total });
      },
      movesOnRoadTap,
    ).then(open, () => {
      if (!isGone) setFailure('undrawable');
    });

    return () => {
      isGone = true;
      close();
    };
  }, [game]);

  return { world, progress, failure };
}
