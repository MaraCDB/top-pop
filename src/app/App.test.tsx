import { render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('shows the game name as the heading', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Top Pop Ville' })).toBeTruthy();
  });
});
