import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import type { World } from '../scene/world';

const NEWS_MS = 6000;

/**
 * Follows the show of a piece that unrolls: `isUnrolling` lasts as long as the show, then `hasNews` is true for a few seconds, the time to read that the piece is there.
 */
export function useUnrolling(world: World | null): { isUnrolling: boolean; hasNews: boolean } {
  const [stage, setStage] = useState<'unrolling' | 'unrolled' | null>(null);

  useLayoutEffect(
    () =>
      world?.on(({ type }) => {
        if (type === 'unrolling' || type === 'unrolled') setStage(type);
      }),
    [world],
  );

  useEffect(() => {
    if (stage !== 'unrolled') return;
    const timer = setTimeout(() => setStage(null), NEWS_MS);
    return () => clearTimeout(timer);
  }, [stage]);

  return { isUnrolling: stage === 'unrolling', hasNews: stage === 'unrolled' };
}
