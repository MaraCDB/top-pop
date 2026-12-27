import { act, render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { tinyCatalog } from '../test/tiny-catalog';
import { createGame } from './game';
import { useGameValue } from './use-game-value';

describe('useGameValue', () => {
  it('draws again only when the part shown changes', () => {
    const game = createGame(tinyCatalog(), null, () => new Date());
    let drawings = 0;
    function Riding() {
      drawings++;
      return <p>{useGameValue(game, ({ state }) => state.riding) ? 'riding' : 'walking'}</p>;
    }
    render(<Riding />);
    expect(screen.getByText('riding')).toBeTruthy();
    const drawingsBefore = drawings;

    for (let x = 0; x < 20; x++) act(() => game.change((state) => ({ ...state, where: { ...state.where, x } })));
    expect(drawings).toBe(drawingsBefore);

    act(() => game.change((state) => ({ ...state, riding: false })));
    expect(screen.getByText('walking')).toBeTruthy();
  });
});
