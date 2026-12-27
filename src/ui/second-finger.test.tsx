import { fireEvent, render, screen } from '@testing-library/preact';
import { expect, it, vi } from 'vitest';
import { tapWithSecondFinger } from './second-finger';

it('answers a second finger while the first one is down, and leaves a single finger to the click', () => {
  const onTap = vi.fn();
  render(<button onTouchEnd={tapWithSecondFinger(onTap)} />);
  const button = screen.getByRole('button');

  expect(fireEvent.touchEnd(button, { touches: [] })).toBe(true);
  expect(onTap).not.toHaveBeenCalled();
  expect(fireEvent.touchEnd(button, { touches: [{ identifier: 1, target: document.body }] })).toBe(false);
  expect(onTap).toHaveBeenCalledOnce();
});
