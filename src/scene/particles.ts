import { BufferGeometry, DoubleSide, Float32BufferAttribute, InstancedMesh, MeshBasicMaterial, Object3D, type ColorRepresentation } from 'three';
import type { Point } from '../core/sheets';

export interface Flock {
  mesh: InstancedMesh;
  fly(share: number): void;
  dispose(): void;
}

const BIRDS = 16;
const BIRD_COLOR = '#ffb020';
const FLAPS = 9;
const FLIGHT = { x: -16, y: 20, z: -20 };
const LATEST_START = 0.3;

function birdGeometry(): BufferGeometry {
  const half = (side: number) => [
    ...[0, 0, 0.3, side * 0.8, 0.4, 0.2, 0, 0, -0.3],
    ...[side * 0.8, 0.4, 0.2, side * 1.7, 0.15, -0.35, 0, 0, -0.3],
    ...[0, 0, 0.85, side * 0.2, 0, 0.2, 0, 0, -0.5],
    ...[0, 0, -0.4, side * 0.3, 0, -1, 0, 0, -0.85],
  ];
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute([...half(-1), ...half(1)], 3));
}

/**
 * Creates the flock that takes off from the middle of a new piece; `fly` goes from 0 to 1 and the birds are out of sight at both ends. One drawing for all of them, in one colour.
 */
export function createFlock({ x, z }: Point, color: ColorRepresentation = BIRD_COLOR): Flock {
  const geometry = birdGeometry();
  const material = new MeshBasicMaterial({ color, side: DoubleSide });
  const mesh = new InstancedMesh(geometry, material, BIRDS);
  mesh.frustumCulled = false;
  const bird = new Object3D();

  function fly(share: number) {
    for (let index = 0; index < BIRDS; index += 1) {
      const start = (index / BIRDS) * LATEST_START;
      const flown = Math.min(1, Math.max(0, (share - start) / (1 - LATEST_START)));
      const angle = index * 2.4;
      const spread = 3 + (index % 5) * 1.7;
      const size = Math.min(1, flown * 6, (1 - flown) * 6) * (0.95 + (index % 3) * 0.15);
      bird.position.set(
        x + Math.cos(angle) * spread + FLIGHT.x * flown ** 1.6,
        2 + FLIGHT.y * flown + (index % 4) * 0.8,
        z + Math.sin(angle) * spread + FLIGHT.z * flown ** 1.6 + Math.sin(flown * 5 + index) * 0.8,
      );
      bird.rotation.set(0, Math.atan2(FLIGHT.x, FLIGHT.z) + Math.sin(angle) * 0.25, Math.sin(flown * 6 + index) * 0.2);
      bird.scale.set(size, size * (0.35 + 0.75 * Math.sin(flown * FLAPS * Math.PI * 2 + index)), size);
      bird.updateMatrix();
      mesh.setMatrixAt(index, bird.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
    mesh.dispose();
    mesh.removeFromParent();
  }

  fly(0);
  return { mesh, fly, dispose };
}
