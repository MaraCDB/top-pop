import { Matrix4, Scene, Vector3, type Material, type MeshBasicMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createFlock } from './particles';

describe('createFlock', () => {
  const { mesh, fly } = createFlock({ x: 66, z: 0 });
  const matrix = new Matrix4();
  const birds = () =>
    Array.from({ length: mesh.count }, (_, index) => {
      mesh.getMatrixAt(index, matrix);
      return { at: new Vector3().setFromMatrixPosition(matrix), size: matrix.getMaxScaleOnAxis() };
    });
  const seen = () => birds().filter(({ size }) => size > 0.01);
  const averageHeight = () => birds().reduce((sum, { at }) => sum + at.y, 0) / mesh.count;

  it('takes off from the middle of the piece and is out of sight before and after', () => {
    expect(seen()).toEqual([]);
    fly(0.2);
    const low = averageHeight();
    expect(seen().length).toBeGreaterThan(0);
    fly(0.6);
    expect(seen()).toHaveLength(mesh.count);
    expect(averageHeight()).toBeGreaterThan(low);
    fly(1);
    expect(seen()).toEqual([]);
  });

  it('is the yellow flock of the wood, unless another colour is asked', () => {
    const colorOf = ({ mesh: flock }: ReturnType<typeof createFlock>) => (flock.material as MeshBasicMaterial).color.getHexString();

    expect(mesh.count).toBe(16);
    expect(colorOf(createFlock({ x: 0, z: 0 }))).toBe('ffb020');
    expect(colorOf(createFlock({ x: 0, z: 0 }, '#7f93b2'))).toBe('7f93b2');
  });

  it('leaves the scene and frees what it has on the graphics card', () => {
    const flock = createFlock({ x: 0, z: 0 });
    const scene = new Scene().add(flock.mesh);
    const freed = vi.fn();
    flock.mesh.addEventListener('dispose', freed);
    flock.mesh.geometry.addEventListener('dispose', freed);
    (flock.mesh.material as Material).addEventListener('dispose', freed);
    flock.dispose();

    expect(freed).toHaveBeenCalledTimes(3);
    expect(scene.children).toEqual([]);
  });
});
