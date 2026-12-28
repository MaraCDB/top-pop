import { act, fireEvent, render, screen } from '@testing-library/preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { canGoFullScreen, goFullScreen, onFullScreenChange } from '../app/device';
import { FullScreenButton } from './FullScreenButton';

vi.mock('../app/device', () => ({ canGoFullScreen: vi.fn(), goFullScreen: vi.fn(), onFullScreenChange: vi.fn() }));

const { texts } = loadCatalog();

describe('FullScreenButton', () => {
  let change: (canGo: boolean) => void;
  const stop = vi.fn();
  const button = () => screen.queryByRole('button', { name: 'Schermo intero' });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(canGoFullScreen).mockReturnValue(true);
    vi.mocked(onFullScreenChange).mockImplementation((listener) => {
      change = (canGo) => act(() => listener(canGo));
      return stop;
    });
  });

  it('asks for full screen with a tap, also of a second finger', () => {
    render(<FullScreenButton texts={texts} />);
    fireEvent.click(button()!);
    expect(goFullScreen).toHaveBeenCalledTimes(1);
    fireEvent.touchEnd(button()!, { touches: [] });
    expect(goFullScreen).toHaveBeenCalledTimes(1);
    fireEvent.touchEnd(button()!, { touches: [{ identifier: 1 }] });
    expect(goFullScreen).toHaveBeenCalledTimes(2);
  });

  it('goes away in full screen and comes back after it', () => {
    const { unmount } = render(<FullScreenButton texts={texts} />);
    change(false);
    expect(button()).toBeNull();
    change(true);
    expect(button()).toBeTruthy();
    unmount();
    expect(stop).toHaveBeenCalledOnce();
  });

  it('is not there where it has nothing to do', () => {
    vi.mocked(canGoFullScreen).mockReturnValue(false);
    render(<FullScreenButton texts={texts} />);
    expect(button()).toBeNull();
  });

  it('does not take the focus with the mouse, but can be reached with Tab', () => {
    render(<FullScreenButton texts={texts} />);
    expect(fireEvent.mouseDown(button()!)).toBe(false);
    expect(button()!.tabIndex).toBe(0);
  });
});
