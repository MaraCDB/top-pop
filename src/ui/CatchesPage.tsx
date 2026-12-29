import { countCatches, listCatches } from '../core/fishing';
import type { Catalog } from '../core/sheets';
import type { GameState } from '../core/state';
import { CatchDrawing } from './CatchDrawing';

interface CatchesPageProps {
  catalog: Catalog;
  state: GameState;
}

/**
 * What is on the board of the catches: how many there are, and a box for each one. What is still in the sea shows its outline and never its name. It has no panel of its own.
 */
export function CatchesPage({ catalog, state }: CatchesPageProps) {
  const { texts } = catalog;
  const catches = listCatches(state, catalog);
  const isEmpty = catches.every(({ isCaught }) => !isCaught);

  return (
    <>
      <p class="catches-count">{countCatches(texts['catches-count'], state, catalog)}</p>
      {isEmpty && <p>{texts['no-catches']}</p>}
      <ul class="catches">
        {catches.map(({ sheet, isCaught }) => (
          <li key={sheet.id} class={isCaught ? 'caught' : undefined}>
            <CatchDrawing name={sheet.drawing} isOutline={!isCaught} />
            {isCaught && <h3>{sheet.name}</h3>}
            <p>{isCaught ? sheet.text : texts['not-caught']}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
