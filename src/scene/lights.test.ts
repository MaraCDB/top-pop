import { Box3, Color, DirectionalLight, HemisphereLight, Scene, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { smoothOutline, toWorld } from '../core/geometry';
import { DAY_LIGHT } from '../core/look';
import { addLights, createLampHalos } from './lights';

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

  it('covers with its shadows the whole city with the beach and the wood open', () => {
    const scene = new Scene();
    addLights(scene, DAY_LIGHT);
    scene.updateMatrixWorld();
    const sun = scene.children.flatMap(({ children }) => children).find((node) => node instanceof DirectionalLight)!;
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.updateMatrices(sun);
    const edges = Object.values(loadCatalog().pieces).flatMap(({ anchor, outline }) => smoothOutline(outline).map(([x, z]) => toWorld(anchor, { x, z })));
    const points = [{ x: -86, z: 0 }, { x: 86, z: 0 }, ...edges];

    expect(points.filter(({ x, z }) => !sun.shadow.getFrustum().containsPoint(new Vector3(x, 0, z)))).toEqual([]);
  });

  it('moves from the light of the day to the one of the night', () => {
    const scene = new Scene();
    const { setLight } = addLights(scene, DAY_LIGHT);
    const lights = scene.children.flatMap(({ children }) => children);
    const sun = lights.find((node) => node instanceof DirectionalLight)!;
    const diffuse = lights.find((node) => node instanceof HemisphereLight)!;
    const strengths = () => [(scene.background as Color).getHexString(), diffuse.intensity, sun.intensity, sun.color.getHexString()];
    expect(strengths()).toEqual(['bfe6ee', 1.7, 1.9, 'fff4dc']);

    setLight({ sky: '#27305f', hemisphere: 0.9, sun: 0.5, sunColor: '#a9b8ff' });

    expect(strengths()).toEqual(['27305f', 0.9, 0.5, 'a9b8ff']);
  });
});

describe('createLampHalos', () => {
  it('draws in one mesh, still hidden, a pool of light under every lamp', () => {
    const halos = createLampHalos([
      { x: 10, z: 0 },
      { x: -20, z: 5 },
    ]);
    const { min, max } = new Box3().setFromObject(halos);

    expect(halos.visible).toBe(false);
    expect([min.x, max.x, min.z, max.z]).toEqual([-24, 14, -4, 9]);
    expect(min.y).toBeCloseTo(max.y);
  });
});
