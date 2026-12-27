import { render } from '@testing-library/preact';
import { expect, it } from 'vitest';
import { Curtain } from './Curtain';

it('closes and opens without a word for who listens to the page', () => {
  const { container, rerender } = render(<Curtain isClosed={false} />);
  const curtain = container.firstElementChild!;
  expect(curtain.className).toBe('curtain');
  expect(curtain.getAttribute('aria-hidden')).toBe('true');

  rerender(<Curtain isClosed />);
  expect(curtain.className).toBe('curtain closed');
});
