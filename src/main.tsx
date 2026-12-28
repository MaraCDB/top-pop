import './app/fonts.css';
import './ui/frame.css';
import './ui/interface.css';
import { render } from 'preact';
import { App } from './app/App';
import { loadCatalog } from './app/catalog';
import { prefersLessMotion } from './app/device';
import { createGame, type Game } from './app/game';
import { openStorage } from './save/storage';

function startGame(storage: Storage | null, now: () => Date): Game {
  const game = createGame(loadCatalog(), storage, now, prefersLessMotion());
  render(<App game={game} storage={storage} />, document.getElementById('app')!);
  return game;
}

if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('preview')) {
  void import('./preview').then(({ openPreview, previewClock, previewStorage }) => openPreview(startGame(previewStorage(openStorage()), previewClock)));
} else {
  startGame(openStorage(), () => new Date());
}
