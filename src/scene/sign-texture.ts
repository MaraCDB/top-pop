import { CanvasTexture, SRGBColorSpace } from 'three';
import { DAY_COLORS } from '../core/look';
import type { Sign } from './kit';

const CANVAS_WIDTH = 512;
const FONT_FAMILY = '"Bagel Fat One"';
const MAX_TEXT_WIDTH = CANVAS_WIDTH * 0.92;

/**
 * Draws the text of a sign on a transparent background, once its font is ready: the board behind it gives the colour, so the material needs `transparent: true`.
 */
export async function createSignTexture({ text, width, height }: Sign): Promise<CanvasTexture> {
  await document.fonts.load(`64px ${FONT_FAMILY}`, text).catch(() => []);
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = Math.round((CANVAS_WIDTH * height) / width);
  const context = canvas.getContext('2d')!;
  const setFontSize = (size: number) => (context.font = `${size}px ${FONT_FAMILY}, sans-serif`);
  const fullSize = canvas.height * 0.74;
  setFontSize(fullSize);
  setFontSize(Math.min(fullSize, (fullSize * MAX_TEXT_WIDTH) / context.measureText(text).width));
  context.fillStyle = DAY_COLORS.ink;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, canvas.width / 2, canvas.height * 0.53);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
