import './app/fonts.css';
import './ui/frame.css';
import './ui/interface.css';
import { render } from 'preact';
import { App } from './app/App';
import { dropLeftoverEntry } from './app/back-button';
import { loadCatalog } from './app/catalog';
import { prefersLessMotion } from './app/device';
import { createGame, type Game } from './app/game';
import { createInstaller } from './app/install';
import { openStorage } from './save/storage';

const installer = createInstaller();

function startGame(storage: Storage | null, now: () => Date): Game {
  const game = createGame(loadCatalog(), storage, now, prefersLessMotion());
  render(<App game={game} storage={storage} installer={installer} />, document.getElementById('app')!);
  return game;
}

dropLeftoverEntry();

if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('preview')) {
  void import('./preview').then(({ openPreview, previewClock, previewStorage }) => openPreview(startGame(previewStorage(openStorage()), previewClock)));
} else {
  startGame(openStorage(), () => new Date());
}
