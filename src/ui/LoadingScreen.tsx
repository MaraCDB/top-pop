import type { Catalog } from '../core/sheets';

interface LoadingScreenProps {
  texts: Catalog['texts'];
  progress: { done: number; total: number };
}

/**
 * Covers the screen while the city is being built, with the name of the game and a bar that fills up.
 */
export function LoadingScreen({ texts, progress: { done, total } }: LoadingScreenProps) {
  const percent = Math.round((done / total) * 100);
  return (
    <div class="loading">
      <h1>{texts['game-name']}</h1>
      <p id="loading-text">{texts.loading}</p>
      <div class="bar" role="progressbar" aria-labelledby="loading-text" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <div style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
