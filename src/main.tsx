import './app/fonts.css';
import './ui/frame.css';
import './ui/interface.css';
import { render, type ComponentProps } from 'preact';
import { App } from './app/App';
import { dropLeftoverEntry } from './app/back-button';
import { loadCatalog } from './app/catalog';
import { prefersLessMotion } from './app/device';
import { createGame, type Game } from './app/game';
import { createInstaller } from './app/install';
import { openStorage } from './save/storage';

const installer = createInstaller();

function startGame(storage: Storage | null, now: () => Date, extras: Pick<ComponentProps<typeof App>, 'installer' | 'onCity' | 'withTitle'> = { installer }): Game {
  const game = createGame(loadCatalog(), storage, now, prefersLessMotion());
  render(<App game={game} storage={storage} {...extras} />, document.getElementById('app')!);
  return game;
}

dropLeftoverEntry();

const query = new URLSearchParams(window.location.search);

if (import.meta.env.DEV && query.has('preview')) {
  void import('./preview').then(({ openPreview, previewClock, previewStorage }) => openPreview(startGame(previewStorage(openStorage()), previewClock)));
} else if (query.has('fps')) {
  void import('./measure').then(({ measureCity, measureStorage }) => startGame(measureStorage(loadCatalog()), () => new Date(), { installer: null, onCity: measureCity }));
} else {
  startGame(openStorage(), () => new Date(), { installer, withTitle: true });
}
