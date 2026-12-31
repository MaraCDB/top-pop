import { describe, expect, it } from 'vitest';
import { cleanName } from './state';

const CONTROL_CHARACTERS = /\p{Cc}/u;

describe('cleanName', () => {
  it('collapses runs of spaces, trims the ends and cuts to 12 characters', () => {
    expect(cleanName('  Anna   Maria Rossi')).toBe('Anna Maria R');
    expect(cleanName('  Mia  ')).toBe('Mia');
  });

  it.each(['', '   ', '\t\n', '\u0000\u0007'])('turns %j into Pop', (text) => {
    expect(cleanName(text)).toBe('Pop');
  });

  it('removes control characters and keeps words that were split by a tab or a line break', () => {
    expect(cleanName('A\u0000B\tC')).not.toMatch(CONTROL_CHARACTERS);
    expect(cleanName('A\u0000B\tC')).toBe('AB C');
    expect(cleanName('Anna\nMaria\u007f')).toBe('Anna Maria');
  });

  it('removes invisible formatting characters, so a name of only those becomes Pop', () => {
    expect(cleanName('\u200b\u2060\u202e')).toBe('Pop');
    expect(cleanName('An\u200bna\u202e')).toBe('Anna');
  });

  it('does not touch angle brackets, which are shown as text and never as HTML', () => {
    expect(cleanName('<b>Ciao</b>')).toBe('<b>Ciao</b>'.slice(0, 12));
    expect(cleanName('<i>')).toBe('<i>');
  });

  it('cuts by whole characters, so an emoji is never split', () => {
    const emoji = '😀'.repeat(13);

    expect(cleanName(emoji)).toBe('😀'.repeat(12));
    expect(Array.from(cleanName(emoji))).toHaveLength(12);
  });

  it('trims again after the cut', () => {
    expect(cleanName('Annamariasi X')).toBe('Annamariasi');
  });

  it('gives a name that cleaning does not change', () => {
    expect(cleanName(cleanName('  Zoe   <3  '))).toBe('Zoe <3');
  });
});
