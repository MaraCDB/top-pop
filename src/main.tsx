import './app/fonts.css';
import './ui/frame.css';
import './ui/interface.css';
import { render } from 'preact';
import { App } from './app/App';
import { loadCatalog } from './app/catalog';
import { prefersLessMotion } from './app/device';
import { createGame } from './app/game';
import { openStorage } from './save/storage';

const game = createGame(loadCatalog(), openStorage(), () => new Date(), prefersLessMotion());

render(<App game={game} />, document.getElementById('app')!);
