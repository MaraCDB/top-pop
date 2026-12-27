import { BufferAttribute, BufferGeometry } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Part } from './kit';
import { slotCoordinate } from './palette';

const WELD_DISTANCE = 0.001;

function copyWith(geometry: BufferGeometry, attributes: string[]): BufferGeometry {
  const copy = new BufferGeometry();
  copy.setIndex(geometry.index);
  for (const name of attributes) copy.setAttribute(name, geometry.getAttribute(name));
  return copy;
}

function toFill({ geometry, slot }: Part): BufferGeometry {
  const source = copyWith(geometry, ['position', 'normal']);
  const fill = source.index ? source.toNonIndexed() : source;
  const coordinates = new Float32Array(fill.getAttribute('position').count * 2).fill(0.5);
  const slotPosition = slotCoordinate(slot);
  for (let index = 0; index < coordinates.length; index += 2) coordinates[index] = slotPosition;
  return fill.setAttribute('uv', new BufferAttribute(coordinates, 2));
}

function toOutline({ geometry }: Part): BufferGeometry {
  const outline = mergeVertices(copyWith(geometry, ['position']), WELD_DISTANCE);
  outline.computeVertexNormals();
  return outline;
}

const merge = (geometries: BufferGeometry[]) => (geometries.length > 0 ? mergeGeometries(geometries) : new BufferGeometry());

/**
 * Merges the parts into one geometry for the palette material and one for the outline material, leaving out the signs, which need their own texture. The parts stay unchanged.
 */
export function bakeParts(parts: Part[]): { fill: BufferGeometry; outline: BufferGeometry } {
  const solids = parts.filter(({ sign }) => !sign);
  return {
    fill: merge(solids.map(toFill)),
    outline: merge(solids.filter(({ outline }) => outline).map(toOutline)),
  };
}
