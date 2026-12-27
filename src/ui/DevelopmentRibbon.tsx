import type { Catalog } from '../core/sheets';
import { keepFocus } from './keep-focus';

const COPIES = 7;
const READ_COPY = 1;

const showWhole = ({ currentTarget }: { currentTarget: HTMLElement }) => currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' });

/**
 * The ribbon at the top of the page: it says that the game is in development and where to ask about it. The sentence is repeated to fill the ribbon while it scrolls, but screen readers and the keyboard find only one copy: the second, because the first one slides out of the page.
 */
export function DevelopmentRibbon({ texts }: { texts: Catalog['texts'] }) {
  const site = texts['development-site'];
  return (
    <aside class="ribbon">
      <div class="track" style={{ '--copies': COPIES }}>
        {Array.from({ length: COPIES }, (_, copy) => {
          const isRead = copy === READ_COPY;
          return (
            <p key={copy} aria-hidden={isRead ? undefined : true}>
              {texts['development-notice']}{' '}
              <a
                href={`https://${site}/`}
                target="_blank"
                rel="noopener"
                tabIndex={isRead ? undefined : -1}
                onMouseDown={keepFocus}
                onFocus={showWhole}
              >
                {site}
              </a>
            </p>
          );
        })}
      </div>
    </aside>
  );
}
