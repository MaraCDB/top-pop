import { describe, expect, it } from 'vitest';
import { FakeStorage } from '../test/fake-storage';
import { FRAME_KEY, loadFrame, saveFrame } from './frame-choice';

describe('the choice of the frame', () => {
  it('is kept under its own key', () => {
    const storage = new FakeStorage();
    saveFrame(storage, 'phone');
    expect(storage.writes).toEqual(['top-pop:frame']);
    expect(loadFrame(storage)).toBe('phone');
    saveFrame(storage, 'console');
    expect(loadFrame(storage)).toBe('console');
  });

  it.each([[{}], [{ [FRAME_KEY]: '' }], [{ [FRAME_KEY]: 'telefono' }]])('is the console with %o', (entries) => {
    expect(loadFrame(new FakeStorage(entries))).toBe('console');
  });

  it('is the console, without errors, when the storage is missing, blocked or full', () => {
    const blocked = new FakeStorage({ [FRAME_KEY]: 'phone' });
    blocked.isBlocked = true;
    const full = new FakeStorage();
    full.isFull = true;

    for (const storage of [null, blocked, full]) {
      saveFrame(storage, 'phone');
      expect(loadFrame(storage)).toBe('console');
    }
  });
});
