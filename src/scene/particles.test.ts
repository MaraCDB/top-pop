import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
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
});
