import './preview.css';
import { h, render } from 'preact';
import type { Game } from '../app/game';
import { PreviewPanel } from './PreviewPanel';

export { previewClock, previewStorage } from './session';

/**
 * Puts the panel of the author on the page, for a game created with `previewStorage` and `previewClock`.
 */
export function openPreview(game: Game): void {
  const host = document.createElement('div');
  host.className = 'preview';
  document.body.prepend(host);
  render(h(PreviewPanel, { game }), host);
}
