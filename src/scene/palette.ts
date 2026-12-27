import { BackSide, Color, DataTexture, MathUtils, MeshBasicMaterial, MeshToonMaterial, RedFormat, SRGBColorSpace } from 'three';
import { SLOT_NAMES } from '../core/names';
import type { SlotName } from '../core/sheets';

export interface Palette {
  material: MeshToonMaterial;
  apply(colors: Record<SlotName, string>, glow: Record<SlotName, number>): void;
}

export const DAY_COLORS: Record<SlotName, string> = {
  grass: '#7ccf4f',
  'grass-dark': '#5fb53f',
  asphalt: '#5a5f73',
  kerb: '#d9dde6',
  white: '#ffffff',
  sand: '#f0d9a4',
  red: '#e5342b',
  blue: '#2f7fd6',
  yellow: '#ffc629',
  green: '#2f9e4f',
  ink: '#23264d',
  wood: '#a8663a',
  leaves: '#3fa34d',
  'leaves-dark': '#2f8f46',
  'leaves-light': '#58b84a',
  window: '#9fdcf2',
  lamp: '#fff3b0',
  sign: '#ffffff',
  'sign-yellow': '#ffc629',
  glass: '#bfe9f7',
  screen: '#8fd3e8',
  water: '#4fbfe6',
  cream: '#ffe9c2',
  butter: '#ffd76a',
  orange: '#f08c3a',
  coral: '#ef4f3c',
  'coral-dark': '#d23c2b',
  teal: '#16918d',
  'teal-dark': '#0f6f6c',
  'teal-light': '#1ba8a2',
  purple: '#6a48b8',
  'purple-dark': '#4d3192',
  pink: '#ff9ec4',
};

/**
 * The slots meant to give light at night: windows, lamps, signs and screens.
 */
export const LIGHT_SLOTS: readonly SlotName[] = ['window', 'lamp', 'sign', 'sign-yellow', 'screen'];

const NO_GLOW = Object.fromEntries(SLOT_NAMES.map((slot) => [slot, 0])) as Record<SlotName, number>;
/**
 * The own light of the slots by day: only the screen of the home shines a little.
 */
export const DAY_GLOW: Record<SlotName, number> = { ...NO_GLOW, screen: 0.25 };
const OUTLINE_PER_DISTANCE = 0.0016;
const MIN_OUTLINE = 0.06;
const MAX_OUTLINE = 0.16;

export const toonGradient = new DataTexture(new Uint8Array([135, 205, 255]), 3, 1, RedFormat);
toonGradient.needsUpdate = true;

const outlineWidth = { value: MIN_OUTLINE };

export const outlineMaterial = new MeshBasicMaterial({ color: DAY_COLORS.ink, side: BackSide });
outlineMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.outlineWidth = outlineWidth;
  shader.vertexShader = `uniform float outlineWidth;\n${shader.vertexShader.replace(
    '#include <begin_vertex>',
    'vec3 transformed = position + normalize(normal) * outlineWidth;',
  )}`;
};

/**
 * Sets the thickness of every outline from the distance between the camera and the point it looks at.
 */
export function updateOutlineWidth(cameraDistance: number): void {
  outlineWidth.value = MathUtils.clamp(cameraDistance * OUTLINE_PER_DISTANCE, MIN_OUTLINE, MAX_OUTLINE);
}

/**
 * Returns the horizontal texture coordinate of the texel that holds the colour of a slot.
 */
export function slotCoordinate(slot: SlotName): number {
  return (SLOT_NAMES.indexOf(slot) + 0.5) / SLOT_NAMES.length;
}

/**
 * Creates the only material of the scenery, with the daytime colours: `apply` rewrites its two small textures, one texel for each slot. A glow goes from 0 (no own light) to 1 (full colour in the dark).
 */
export function createPalette(): Palette {
  const createSlotTexture = () => {
    const pixels = new Uint8ClampedArray(SLOT_NAMES.length * 4);
    const texture = new DataTexture(pixels, SLOT_NAMES.length, 1);
    texture.colorSpace = SRGBColorSpace;
    return { pixels, texture };
  };
  const colorSlots = createSlotTexture();
  const glowSlots = createSlotTexture();
  const color = new Color();
  const channels = { r: 0, g: 0, b: 0 };

  function writeColor(pixels: Uint8ClampedArray, index: number) {
    const { r, g, b } = color.getRGB(channels, SRGBColorSpace);
    pixels.set([r * 255, g * 255, b * 255, 255], index * 4);
  }

  const palette: Palette = {
    material: new MeshToonMaterial({
      map: colorSlots.texture,
      emissive: '#ffffff',
      emissiveMap: glowSlots.texture,
      gradientMap: toonGradient,
    }),
    apply(colors, glow) {
      SLOT_NAMES.forEach((slot, index) => {
        color.set(colors[slot]);
        writeColor(colorSlots.pixels, index);
        color.multiplyScalar(glow[slot]);
        writeColor(glowSlots.pixels, index);
      });
      colorSlots.texture.needsUpdate = true;
      glowSlots.texture.needsUpdate = true;
    },
  };
  palette.apply(DAY_COLORS, NO_GLOW);
  return palette;
}
