import { render, screen, within } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { addCatch, listCatches } from '../core/fishing';
import { newGame } from '../core/state';
import { CatchesPage } from './CatchesPage';

const catalog = loadCatalog();
const { texts } = catalog;
const sheets = listCatches(newGame(), catalog).map(({ sheet }) => sheet);

function show(count: number) {
  const state = sheets.slice(0, count).reduce((before, { id }) => addCatch(before, id), newGame());
  const { container } = render(<CatchesPage catalog={catalog} state={state} />);
  return { container, boxes: screen.getAllByRole('listitem') };
}

describe('CatchesPage', () => {
  it.each([0, 1, sheets.length])('with %i caught shows them with name and sentence, and only the outline of the others', (count) => {
    const { container, boxes } = show(count);

    expect(boxes).toHaveLength(sheets.length);
    expect(screen.getByText(`${count} di ${sheets.length}`)).toBeTruthy();
    expect(screen.queryAllByRole('heading').map(({ textContent }) => textContent)).toEqual(sheets.slice(0, count).map(({ name }) => name));
    sheets.forEach(({ name, text }, index) => {
      const isCaught = index < count;
      expect(boxes[index].textContent).toBe(isCaught ? name + text : texts['not-caught']);
      expect(container.innerHTML.includes(name)).toBe(isCaught);
    });
  });

  it('says where to fish only while it is empty', () => {
    show(0);
    expect(screen.getByText(texts['no-catches'])).toBeTruthy();
  });

  it('says it no longer after the first catch', () => {
    show(1);
    expect(screen.queryByText(texts['no-catches'])).toBeNull();
  });

  it('draws a caught thing differently from its outline, which a screen reader does not name', () => {
    const outline = show(0).boxes[0].querySelector('svg')!.outerHTML;
    const drawing = show(1).boxes.at(-sheets.length)!;

    expect(drawing.querySelector('svg')!.outerHTML).not.toBe(outline);
    expect(within(drawing).queryByRole('img')).toBeNull();
  });
});
