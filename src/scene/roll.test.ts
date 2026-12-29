import { Mesh, Scene, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { woodPiece } from '../test/wood-piece';
import { createPalette } from './palette';
import { createRoll, popTimes, rollPose } from './roll';

describe('rollPose', () => {
  it('begins as a thick roll and ends flat, with the contents up', () => {
    expect(rollPose(0, 36)).toEqual({ front: 0, radius: 2.6, turn: 0, rise: 0 });
    const end = rollPose(1, 36);
    expect(end.front).toBe(36);
    expect(end.radius).toBeCloseTo(2.6 * 0.3);
    expect(end.rise).toBe(1);
  });

  it('rolls for three quarters of the time, and only then brings up the contents', () => {
    expect(rollPose(0.74, 36).rise).toBe(0);
    expect(rollPose(0.75, 36)).toMatchObject({ front: 36, rise: 0 });
    expect(rollPose(0.875, 36)).toMatchObject({ front: 36, rise: 0.5 });
  });

  it('always goes forward, and turns as much as it moves', () => {
    const poses = Array.from({ length: 76 }, (_, index) => rollPose(index / 100, 36));
    for (const [index, pose] of poses.slice(1).entries()) {
      const before = poses[index];
      const step = pose.front - before.front;
      expect(step).toBeGreaterThan(0);
      expect(pose.radius).toBeLessThan(before.radius);
      expect((pose.turn - before.turn) * ((pose.radius + before.radius) / 2)).toBeCloseTo(step, 2);
    }
  });
});

describe('popTimes', () => {
  it('starts at once and goes up, always under 1', () => {
    const times = popTimes(5);

    expect(times).toHaveLength(5);
    expect(times[0]).toBe(0);
    expect(times.every((time, index) => index === 0 || time > times[index - 1])).toBe(true);
    expect(times.at(-1)).toBeLessThan(1);
    expect(popTimes(0)).toEqual([]);
  });
});

describe('createRoll', () => {
  const meshesOf = ({ root }: ReturnType<typeof createRoll>) => {
    const meshes: Mesh[] = [];
    root.traverse((node) => {
      if (node instanceof Mesh) meshes.push(node);
    });
    return meshes;
  };
  const sizeOf = (roll: ReturnType<typeof createRoll>) => meshesOf(roll).reduce((sum, { geometry }) => sum + geometry.getAttribute('position').count, 0);

  it('stands at the anchor of its piece and can be tapped with the id of the piece', () => {
    const { root, body } = createRoll(woodPiece({ x: -50, z: 4, angle: 180 }), createPalette(), 'locked');

    expect(root.position.toArray()).toEqual([-50, 0, 4]);
    expect(root.rotation.y).toBeCloseTo(Math.PI);
    expect(body.id).toBe('wood');
  });

  it('turns the padlock to the camera on both sides of the city', () => {
    const frontOf = (angle: 0 | 180) => {
      const roll = createRoll(woodPiece({ x: 0, z: 0, angle }), createPalette(), 'locked');
      const [mesh] = meshesOf(roll);
      const highest = new Vector3();
      const corner = new Vector3();
      const positions = mesh.geometry.getAttribute('position');
      for (let index = 0; index < positions.count; index += 1) {
        corner.fromBufferAttribute(positions, index).applyMatrix4(mesh.matrixWorld);
        if (corner.y > highest.y) highest.copy(corner);
      }
      return highest.z;
    };

    expect(frontOf(0)).toBeGreaterThan(2);
    expect(frontOf(180)).toBeCloseTo(frontOf(0));
  });

  it('loses the padlock when it is ready, and only then its ribbon moves', () => {
    const roll = createRoll(woodPiece(), createPalette(), 'locked');
    const locked = sizeOf(roll);
    expect(meshesOf(roll)).toHaveLength(2);

    roll.setStatus('ready');
    expect(sizeOf(roll)).toBeLessThan(locked);
    expect(meshesOf(roll)).toHaveLength(4);
    const [ribbon] = roll.root.children[0].children;
    roll.animate(0.4);
    expect(ribbon.rotation.z).not.toBe(0);
    roll.untie(1);
    expect(ribbon.visible).toBe(false);
  });

  it('has neither padlock nor ribbon when it is plain', () => {
    const plain = createRoll(woodPiece(), createPalette(), 'plain');

    expect(meshesOf(plain)).toHaveLength(2);
    expect(sizeOf(plain)).toBeLessThan(sizeOf(createRoll(woodPiece(), createPalette(), 'ready')));
    expect(sizeOf(plain)).toBeLessThan(sizeOf(createRoll(woodPiece(), createPalette(), 'locked')));
    expect(() => plain.animate(0.4)).not.toThrow();
  });

  it('goes away once the contents are up', () => {
    const roll = createRoll(woodPiece(), createPalette(), 'ready');
    const [axis] = roll.root.children;

    roll.setPose(rollPose(0.5, 36));
    expect(axis.visible).toBe(true);
    expect(axis.position.x).toBeGreaterThan(10);
    roll.setPose(rollPose(1, 36));
    expect(axis.visible).toBe(false);
  });

  it('leaves the scene and frees its drawings', () => {
    const roll = createRoll(woodPiece(), createPalette(), 'ready');
    const scene = new Scene().add(roll.root);
    const freed = vi.fn();
    meshesOf(roll).forEach(({ geometry }) => geometry.addEventListener('dispose', freed));
    roll.dispose();

    expect(freed).toHaveBeenCalledTimes(4);
    expect(scene.children).toEqual([]);
  });
});
