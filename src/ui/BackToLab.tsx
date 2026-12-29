import type { Catalog } from '../core/sheets';
import { keepFocus } from './keep-focus';

/**
 * The way out of the game in a browser: a link to the page with all the games of the Lab. The installed game does not draw it.
 */
export function BackToLab({ texts }: { texts: Catalog['texts'] }) {
  return (
    <a class="btn back" href={`https://${texts['lab-site']}/`} onMouseDown={keepFocus}>
      {texts['back-to-lab']}
    </a>
  );
}
