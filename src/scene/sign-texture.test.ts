import { afterEach, describe, expect, it, vi } from 'vitest';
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
