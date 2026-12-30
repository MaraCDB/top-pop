import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSignTexture } from './sign-texture';

const LETTER_WIDTH = 0.6;

function stubDrawing(load: () => Promise<unknown>) {
  const context = {
    font: '',
    measureText: (text: string) => ({ width: text.length * LETTER_WIDTH * Number.parseFloat(context.font) }),
    fillText: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as null);
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load: vi.fn(load) } });
  return context;
}

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, 'fonts');
});

describe('createSignTexture', () => {
  it('draws the text only when the font is ready', async () => {
    let finishLoading = () => {};
    const context = stubDrawing(() => new Promise<void>((resolve) => (finishLoading = resolve)));

    const drawing = createSignTexture({ text: 'Forno', width: 5, height: 1 });
    await Promise.resolve();
    expect(context.fillText).not.toHaveBeenCalled();

    finishLoading();
    const texture = await drawing;
    expect(context.fillText).toHaveBeenCalledWith('Forno', expect.any(Number), expect.any(Number));
    expect(context.font).toContain('Bagel Fat One');
    expect(texture.version).toBeGreaterThan(0);
  });

  it('shrinks a long text until it fits the board', async () => {
    const context = stubDrawing(() => Promise.resolve());
    const text = 'Il prossimo pezzo è ancora in lavorazione';

    const { image } = await createSignTexture({ text, width: 5, height: 1 });

    expect(context.measureText(text).width).toBeLessThanOrEqual((image as HTMLCanvasElement).width);
  });

  it('gives each sign its own texture and canvas', async () => {
    stubDrawing(() => Promise.resolve());
    const sign = { text: 'Forno', width: 5, height: 1 };

    const [first, second] = await Promise.all([createSignTexture(sign), createSignTexture(sign)]);

    expect(first).not.toBe(second);
    expect(first.image).not.toBe(second.image);
  });

  it('still draws the text when the font cannot load', async () => {
    const context = stubDrawing(() => Promise.reject(new Error('offline')));

    await createSignTexture({ text: 'Forno', width: 5, height: 1 });

    expect(context.fillText).toHaveBeenCalledOnce();
  });
});

describe('createSignTexture with a font that is late', () => {
  const sign = { text: 'Forno', width: 5, height: 1 };
  const never = () => new Promise<never>(() => {});

  async function openPage() {
    vi.resetModules();
    return (await import('./sign-texture')).createSignTexture;
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('draws the sign after 3 seconds when the request never ends', async () => {
    const context = stubDrawing(never);
    const draw = await openPage();

    const drawing = draw(sign);
    await vi.advanceTimersByTimeAsync(2999);
    expect(context.fillText).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await drawing;
    expect(context.fillText).toHaveBeenCalledOnce();
  });

  it('draws at once when the request fails, without a timer left behind', async () => {
    const context = stubDrawing(() => Promise.reject(new Error('offline')));
    const draw = await openPage();

    await draw(sign);

    expect(context.fillText).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not wait for the limit when the font arrives', async () => {
    const context = stubDrawing(() => Promise.resolve());
    const draw = await openPage();

    await draw(sign);

    expect(context.fillText).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('waits once for many signs drawn together', async () => {
    const context = stubDrawing(never);
    const draw = await openPage();

    const drawings = Promise.all([draw(sign), draw(sign), draw(sign)]);
    await vi.advanceTimersByTimeAsync(3000);
    await drawings;

    expect(context.fillText).toHaveBeenCalledTimes(3);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('waits once for many signs drawn one after the other', async () => {
    const context = stubDrawing(never);
    const draw = await openPage();

    const drawings = (async () => {
      await draw(sign);
      await draw(sign);
      await draw(sign);
    })();
    await vi.advanceTimersByTimeAsync(3010);

    expect(context.fillText).toHaveBeenCalledTimes(3);
    await drawings;
  });

  it('leaves a later sign only what remains of the 3 seconds', async () => {
    const context = stubDrawing(never);
    const draw = await openPage();
    const first = draw(sign);
    await vi.advanceTimersByTimeAsync(3000);
    await first;

    await vi.advanceTimersByTimeAsync(10_000);
    const later = draw(sign);
    await vi.advanceTimersByTimeAsync(1);

    expect(context.fillText).toHaveBeenCalledTimes(2);
    await later;
  });
});
