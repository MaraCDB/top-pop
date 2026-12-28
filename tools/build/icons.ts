import { CHANNELS, type Picture } from './png';

export interface IconShape {
  size: number;
  isMaskable: boolean;
}

interface VisibleLogo {
  centre: { x: number; y: number };
  width: number;
  height: number;
  radius: number;
}

type Colour = readonly [number, number, number];

export const SAFE_RADIUS = 0.4;

const FILLED_PART = 0.9;
const BLUR = 1;
const OPAQUE = 255;

function measureLogo({ width, height, pixels }: Picture): VisibleLogo {
  const visible: { x: number; y: number }[] = [];
  for (let index = 0; index < width * height; index += 1) {
    if (pixels[index * CHANNELS + 3] > 0) visible.push({ x: index % width, y: Math.floor(index / width) });
  }
  if (visible.length === 0) throw new Error('Il logo non ha pixel visibili.');
  const range = (values: number[]) => values.reduce(([low, high], value) => [Math.min(low, value), Math.max(high, value + 1)], [Infinity, -Infinity]);
  const [left, right] = range(visible.map(({ x }) => x));
  const [top, bottom] = range(visible.map(({ y }) => y));
  const centre = { x: (left + right) / 2, y: (top + bottom) / 2 };
  const radius = visible.reduce((farthest, { x, y }) => Math.max(farthest, Math.hypot(Math.abs(x + 0.5 - centre.x) + 0.5, Math.abs(y + 0.5 - centre.y) + 0.5)), 0);
  return { centre, width: right - left, height: bottom - top, radius };
}

function averageOver(logo: Picture, left: number, top: number, side: number, background: Colour): number[] {
  const sums = [0, 0, 0];
  let covered = 0;
  for (let y = Math.max(0, Math.floor(top)); y < Math.min(logo.height, top + side); y += 1) {
    const rowPart = Math.min(y + 1, top + side) - Math.max(y, top);
    for (let x = Math.max(0, Math.floor(left)); x < Math.min(logo.width, left + side); x += 1) {
      const index = (y * logo.width + x) * CHANNELS;
      const weight = (rowPart * (Math.min(x + 1, left + side) - Math.max(x, left)) * logo.pixels[index + 3]) / OPAQUE;
      covered += weight;
      for (let channel = 0; channel < 3; channel += 1) sums[channel] += logo.pixels[index + channel] * weight;
    }
  }
  const area = side * side;
  return sums.map((sum, channel) => Math.round((sum + background[channel] * (area - covered)) / area));
}

/**
 * Draws a square icon with the logo, centred on what is visible of it, on a plain background. Each pixel is the average of the part of the logo it covers, and the transparent parts count as background, whatever colour they hold. In a maskable icon the whole logo stays inside the circle that every phone leaves whole.
 */
export function drawIcon(logo: Picture, { size, isMaskable }: IconShape, background: Colour): Picture {
  const { centre, width, height, radius } = measureLogo(logo);
  const scale = isMaskable ? (size * SAFE_RADIUS - BLUR * Math.SQRT2) / radius : (size * FILLED_PART) / Math.max(width, height);
  const side = 1 / scale;
  const pixels = new Uint8Array(size * size * CHANNELS);
  for (let index = 0; index < size * size; index += 1) {
    const left = centre.x + ((index % size) - size / 2) * side;
    const top = centre.y + (Math.floor(index / size) - size / 2) * side;
    pixels.set([...averageOver(logo, left, top, side, background), OPAQUE], index * CHANNELS);
  }
  return { width: size, height: size, pixels };
}
