import { BoxGeometry, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { bakeParts } from './bake';
import { ball, box, lettering, part, type Part } from './kit';
import { slotCoordinate } from './palette';

const trianglesOf = ({ geometry }: Part) => (geometry.index ?? geometry.getAttribute('position')).count / 3;

describe('bakeParts', () => {
  it('keeps every triangle and leaves the flat parts out of the outline', () => {
    const solid = part(ball(1), 'red');
    const flat = part(box(1, 1, 1), 'blue', [3, 0, 0], { flat: true });

    const { fill, outline } = bakeParts([solid, flat]);

    expect(fill.getAttribute('position').count / 3).toBe(trianglesOf(solid) + trianglesOf(flat));
    expect(outline.index!.count / 3).toBe(trianglesOf(solid));
  });

  it('points every vertex at the colour of its part', () => {
    const red = part(new BoxGeometry(), 'red');
    const blue = part(new BoxGeometry(), 'blue');

    const coordinates = bakeParts([red, blue]).fill.getAttribute('uv');

    const redVertices = trianglesOf(red) * 3;
    for (let vertex = 0; vertex < coordinates.count; vertex++) {
      expect(coordinates.getX(vertex)).toBeCloseTo(slotCoordinate(vertex < redVertices ? 'red' : 'blue'));
    }
  });

  it('welds the corners, so that the outline of a box has no gaps', () => {
    const { outline } = bakeParts([part(new BoxGeometry(), 'red')]);

    expect(outline.getAttribute('position').count).toBe(8);
  });

  it('gives every corner of the outline a direction that points outwards', () => {
    const { outline } = bakeParts([part(new BoxGeometry(), 'red')]);
    const [corners, directions] = [outline.getAttribute('position'), outline.getAttribute('normal')];

    for (let corner = 0; corner < corners.count; corner++) {
      const direction = new Vector3().fromBufferAttribute(directions, corner);
      expect(direction.length()).toBeCloseTo(1);
      expect(direction.dot(new Vector3().fromBufferAttribute(corners, corner))).toBeGreaterThan(0);
    }
  });

  it('keeps every triangle when only some geometries have an index', () => {
    const parts = [part(new BoxGeometry(), 'red'), part(box(1, 1, 1), 'blue')];
    const total = parts.reduce((sum, item) => sum + trianglesOf(item), 0);

    const { fill, outline } = bakeParts(parts);

    expect(parts.map(({ geometry }) => geometry.index !== null)).toEqual([true, false]);
    expect(fill.getAttribute('position').count / 3).toBe(total);
    expect(outline.index!.count / 3).toBe(total);
  });

  it('leaves the signs out and the parts unchanged', () => {
    const board = part(ball(1), 'sign');
    const text = lettering({ text: 'Forno', width: 4, height: 1 }, 4, 1, 1);
    const attributes = Object.keys(board.geometry.attributes);

    const { fill } = bakeParts([board, text]);

    expect(fill.getAttribute('position').count / 3).toBe(trianglesOf(board));
    expect(Object.keys(board.geometry.attributes)).toEqual(attributes);
    expect(board.geometry.index).not.toBeNull();
  });

  it('gives empty geometries for a hidden shape', () => {
    const { fill, outline } = bakeParts([]);

    expect(fill.getAttribute('position')).toBeUndefined();
    expect(outline.getAttribute('position')).toBeUndefined();
  });
});
