import { Mesh, Scene, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import type { PieceSheet } from '../core/sheets';
import { groundWork, HEIGHTS } from './ground';
import { createPalette, slotCoordinate } from './palette';
import { createFoam, createWave, foamBands } from './sea';

const { beach, wood } = loadCatalog().pieces;
const palette = createPalette();
const BANDS = 3;
const TIMES = Array.from({ length: 60 }, (_, index) => index * 0.37);

function pointsOf(mesh: Mesh): Vector3[] {
  mesh.updateMatrixWorld();
  const positions = mesh.geometry.getAttribute('position');
  return Array.from({ length: positions.count }, (_, index) => new Vector3().fromBufferAttribute(positions, index).applyMatrix4(mesh.matrixWorld));
}

function isCovered({ x, z }: Vector3, triangles: Vector3[]): boolean {
  const side = (from: Vector3, to: Vector3) => (to.x - from.x) * (z - from.z) - (to.z - from.z) * (x - from.x);
  return triangles.some((first, index) => {
    if (index % 3 !== 0) return false;
    const [second, third] = [triangles[index + 1], triangles[index + 2]];
    const sides = [side(first, second), side(second, third), side(third, first)];
    return sides.every((value) => value >= 0) || sides.every((value) => value <= 0);
  });
}

function waterTrianglesOf(piece: PieceSheet): Vector3[] {
  return groundWork(piece, [])
    .flatMap((work) => work())
    .filter(({ slot }) => slot === 'water')
    .flatMap(({ geometry }) => pointsOf(new Mesh(geometry.index ? geometry.toNonIndexed() : geometry)));
}

describe('foamBands', () => {
  it('gives one share from 0 to 1 for each band, the same for the same time', () => {
    for (const time of TIMES) {
      const bands = foamBands(time, BANDS);
      expect(bands).toHaveLength(BANDS);
      expect(bands.every((share) => share >= 0 && share <= 1)).toBe(true);
      expect(foamBands(time, BANDS)).toEqual(bands);
    }
  });

  it('moves every band by a wide stretch, a little at a time also when it turns back', () => {
    const FRAME = 1 / 60;
    const frames = Array.from({ length: 3600 }, (_, index) => foamBands(index * FRAME, BANDS));

    for (let band = 0; band < BANDS; band += 1) {
      const shares = frames.map((bands) => bands[band]);
      const steps = shares.slice(1).map((share, index) => Math.abs(share - shares[index]));
      expect(Math.max(...shares) - Math.min(...shares)).toBeGreaterThan(0.9);
      expect(Math.max(...steps)).toBeLessThan(0.02);
    }
  });
});

describe('createFoam', () => {
  it('stays over the water of the beach at every moment', () => {
    const { mesh, animate } = createFoam(beach, palette)!;
    const water = waterTrianglesOf(beach);

    for (const time of TIMES) {
      animate(time);
      const points = pointsOf(mesh);
      expect(points.filter((point) => !isCovered(point, water))).toEqual([]);
      expect(points.every(({ y }) => y > HEIGHTS.water && y < 0.1)).toBe(true);
    }
  });

  it('moves with the time, near the shore on both sides of the pier, and is white and light to draw', () => {
    const { mesh, animate } = createFoam(beach, palette)!;
    animate(1);
    const before = pointsOf(mesh);
    animate(2.5);
    const after = pointsOf(mesh);
    const slots = mesh.geometry.getAttribute('uv');

    expect(after).not.toEqual(before);
    expect(after.some(({ z }) => z > 8) && after.some(({ z }) => z < -8)).toBe(true);
    expect(Math.max(...after.map(({ x }) => x))).toBeLessThan(30);
    expect(Array.from({ length: slots.count }, (_, index) => slots.getX(index)).every((value) => Math.abs(value - slotCoordinate('white')) < 0.001)).toBe(true);
    expect(after.length / 3).toBeLessThan(400);
  });

  it('is there from the start, for a game that stands still, and only where there is water', () => {
    const { mesh } = createFoam(beach, palette)!;
    const widths = pointsOf(mesh).map(({ x }) => x);

    expect(Math.max(...widths) - Math.min(...widths)).toBeGreaterThan(2);
    expect(createFoam(wood, palette)).toBeNull();
  });
});

describe('createWave', () => {
  const farthestWest = (mesh: Mesh) => Math.min(...pointsOf(mesh).map(({ x }) => x));
  const heightOf = (mesh: Mesh) => Math.max(...pointsOf(mesh).map(({ y }) => y));
  const shore = beach.anchor.x - 23;

  it('is out of sight at both ends and comes to the shore once in between', () => {
    const { mesh, fly } = createWave(beach, palette);
    const nearest = (share: number) => {
      fly(share);
      return Math.max(...pointsOf(mesh).map(({ x }) => x));
    };
    expect(mesh.visible).toBe(false);
    const way = [0.2, 0.4, 0.6, 0.8, 0.95].map(nearest);

    expect(mesh.visible).toBe(true);
    expect(way[1]).toBeGreaterThan(way[0]);
    expect(way[2]).toBeGreaterThan(way[1]);
    expect(way[3]).toBeLessThan(way[2]);
    expect(way[4]).toBeLessThan(way[3]);
    expect(way[2]).toBeLessThanOrEqual(shore);
    expect(way[2]).toBeGreaterThan(shore - 1);
    fly(1);
    expect(mesh.visible).toBe(false);
  });

  it('rises out of the water and never goes past the carpet', () => {
    const { mesh, fly } = createWave(beach, palette);
    fly(0.25);
    expect(heightOf(mesh)).toBeGreaterThan(0.8);

    const water = waterTrianglesOf(beach).map((point) => point.applyAxisAngle(new Vector3(0, 1, 0), Math.PI).add(new Vector3(beach.anchor.x, 0, beach.anchor.z)));
    for (const share of [0.05, 0.25, 0.5, 0.6, 0.75, 0.95]) {
      fly(share);
      expect(pointsOf(mesh).filter((point) => !isCovered(point, water))).toEqual([]);
    }
    expect(farthestWest(mesh)).toBeGreaterThan(beach.anchor.x - 36);
  });

  it('leaves the scene and frees its drawing, but not the material of the city', () => {
    const { mesh, dispose } = createWave(beach, palette);
    const scene = new Scene().add(mesh);
    const [freed, freedMaterial] = [vi.fn(), vi.fn()];
    mesh.geometry.addEventListener('dispose', freed);
    palette.material.addEventListener('dispose', freedMaterial);
    dispose();

    expect(freed).toHaveBeenCalledOnce();
    expect(freedMaterial).not.toHaveBeenCalled();
    expect(scene.children).toEqual([]);
  });
});
