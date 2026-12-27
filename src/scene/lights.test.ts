import { DirectionalLight, HemisphereLight, Scene } from 'three';
import { describe, expect, it } from 'vitest';
import { addLights, DAY_LIGHT } from './lights';

describe('addLights', () => {
  it('lights the scene and turns the computed shadows on and off', () => {
    const scene = new Scene();
    const { useShadows } = addLights(scene, DAY_LIGHT);
    const lights = scene.children.flatMap(({ children }) => children);
    const sun = lights.find((node) => node instanceof DirectionalLight)!;

    expect(lights.some((node) => node instanceof HemisphereLight)).toBe(true);
    expect(sun.shadow.mapSize.width).toBe(2048);
    useShadows(false);
    expect(sun.castShadow).toBe(false);
    useShadows(true);
    expect(sun.castShadow).toBe(true);
  });
});
