import type { BufferAttribute, BufferGeometry } from 'three';
import type { Point } from '../core/sheets';
import { overshoot } from './easing';
import { LAST_POP, popTimes } from './roll';

export interface RisingVertices {
  id: string;
  at: Point;
  geometry: BufferGeometry;
  start: number;
  count: number;
}

export interface Reveal {
  setFront(front: number): void;
  setRise(rise: number): void;
}

export const POP_LENGTH = 1 - LAST_POP;
const OUT_OF_SIGHT = -5000;

const positionsOf = (geometry: BufferGeometry) => geometry.getAttribute('position') as BufferAttribute;

/**
 * Prepares a piece already drawn to come out of its roll, and hides it: its geometries change in place, so that the show needs no other drawing.
 * `setFront` shows the ground up to a distance from the anchor. `setRise` goes from 0 to 1 and brings up what stands on the ground: the ids in `pop` one after another, the rest at once. With `Infinity` and 1 every geometry is again as it was.
 */
export function createReveal(grounds: BufferGeometry[], contents: RisingVertices[], pop: string[]): Reveal {
  const carpets = grounds.map((geometry) => ({ positions: positionsOf(geometry), finalX: Float32Array.from(positionsOf(geometry).array.filter((_, index) => index % 3 === 0)) }));
  const starts = popTimes(pop.length);
  const startOf = new Map(pop.map((id, index) => [id, starts[index]]));
  const risers = contents.map(({ id, at, geometry, start, count }) => {
    const positions = positionsOf(geometry);
    return { at, positions, start, final: positions.array.slice(start * 3, (start + count) * 3), pop: startOf.get(id) ?? 0, share: -1 };
  });
  let shownFront = -1;
  for (const geometry of [...grounds, ...new Set(contents.map((content) => content.geometry))]) geometry.computeBoundingSphere();

  function setFront(front: number) {
    if (front === shownFront) return;
    shownFront = front;
    for (const { positions, finalX } of carpets) {
      finalX.forEach((x, index) => positions.setX(index, Math.min(x, front)));
      positions.needsUpdate = true;
    }
  }

  function setRise(rise: number) {
    for (const riser of risers) {
      const share = Math.min(1, Math.max(0, (rise - riser.pop) / POP_LENGTH));
      if (share === riser.share) continue;
      riser.share = share;
      const { at, positions, start, final } = riser;
      const scale = share === 0 ? 0 : overshoot(share);
      const base = share === 0 ? OUT_OF_SIGHT : 0;
      const target = positions.array;
      for (let index = 0; index < final.length; index += 3) {
        const place = start * 3 + index;
        target[place] = at.x + (final[index] - at.x) * scale;
        target[place + 1] = base + final[index + 1] * scale;
        target[place + 2] = at.z + (final[index + 2] - at.z) * scale;
      }
      positions.addUpdateRange(start * 3, final.length);
      positions.needsUpdate = true;
    }
  }

  setFront(0);
  setRise(0);
  return { setFront, setRise };
}
