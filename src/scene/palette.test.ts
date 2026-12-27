import { ShaderLib, type DataTexture, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';
import { SLOT_NAMES } from '../core/names';
import type { SlotName } from '../core/sheets';
import { createPalette, DAY_COLORS, outlineMaterial, slotCoordinate, updateOutlineWidth } from './palette';

const NO_GLOW = Object.fromEntries(SLOT_NAMES.map((slot) => [slot, 0])) as Record<SlotName, number>;

function pixelsOf(texture: unknown): Record<string, number[]> {
  const pixels = Array.from((texture as DataTexture).image.data as Uint8ClampedArray);
  return Object.fromEntries(
    SLOT_NAMES.map((slot) => {
      const start = Math.floor(slotCoordinate(slot) * SLOT_NAMES.length) * 4;
      return [slot, pixels.slice(start, start + 4)];
    }),
  );
}

describe('createPalette', () => {
  it('starts with the daytime colours and no glow', () => {
    const { material } = createPalette();

    expect(pixelsOf(material.map).grass).toEqual([0x7c, 0xcf, 0x4f, 255]);
    expect(pixelsOf(material.map).ink).toEqual([0x23, 0x26, 0x4d, 255]);
    expect(Object.values(pixelsOf(material.emissiveMap))).toEqual(SLOT_NAMES.map(() => [0, 0, 0, 255]));
  });

  it.each(SLOT_NAMES)('changes the colour of %s and nothing else in the two textures', (slot) => {
    const { material, apply } = createPalette();
    const [colors, glow] = [pixelsOf(material.map), pixelsOf(material.emissiveMap)];

    apply({ ...DAY_COLORS, [slot]: '#123456' }, NO_GLOW);

    expect(pixelsOf(material.map)).toEqual({ ...colors, [slot]: [0x12, 0x34, 0x56, 255] });
    expect(pixelsOf(material.emissiveMap)).toEqual(glow);
  });

  it.each(SLOT_NAMES)('lights %s with its own colour and nothing else in the two textures', (slot) => {
    const { material, apply } = createPalette();
    const [colors, glow] = [pixelsOf(material.map), pixelsOf(material.emissiveMap)];

    apply(DAY_COLORS, { ...NO_GLOW, [slot]: 1 });

    expect(pixelsOf(material.emissiveMap)).toEqual({ ...glow, [slot]: colors[slot] });
    expect(pixelsOf(material.map)).toEqual(colors);
  });

  it('keeps the same material and textures, and asks to send them again', () => {
    const { material, apply } = createPalette();
    const { map, emissiveMap } = material;
    const versions = [map!.version, emissiveMap!.version];

    apply(DAY_COLORS, NO_GLOW);

    expect(material.map).toBe(map);
    expect(material.emissiveMap).toBe(emissiveMap);
    expect([map!.version, emissiveMap!.version]).toEqual(versions.map((version) => version + 1));
  });
});

describe('outlineMaterial', () => {
  it('pushes the vertices out by a width that follows the camera distance within its limits', () => {
    const { uniforms, vertexShader, fragmentShader } = ShaderLib.basic;
    const shader = { uniforms: { ...uniforms }, vertexShader, fragmentShader } as WebGLProgramParametersWithUniforms;
    outlineMaterial.onBeforeCompile(shader, {} as WebGLRenderer);

    expect(shader.vertexShader).toContain('normalize(normal) * outlineWidth');
    const widths = [10, 60, 500].map((distance) => {
      updateOutlineWidth(distance);
      return shader.uniforms.outlineWidth.value;
    });
    expect(widths).toEqual([0.06, expect.closeTo(0.096), 0.16]);
  });
});
