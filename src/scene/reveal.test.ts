import { BufferGeometry, Float32BufferAttribute } from 'three';
import { describe, expect, it } from 'vitest';
import { createReveal } from './reveal';

const geometryOf = (numbers: number[]) => new BufferGeometry().setAttribute('position', new Float32BufferAttribute(numbers, 3));
const numbersOf = (geometry: BufferGeometry) => Array.from(geometry.getAttribute('position').array);

describe('createReveal', () => {
  const GROUND = [0, 0, 0, 10, 0, 0, 30, 0, 5];
  const PLANTS = [4, 0, 1, 5, 2, 1, 20, 0, 1, 21, 2, 1];
  const build = () => {
    const ground = geometryOf(GROUND);
    const plants = geometryOf(PLANTS);
    const contents = [
      { id: 'near', at: { x: 4, z: 1 }, geometry: plants, start: 0, count: 2 },
      { id: 'far', at: { x: 20, z: 1 }, geometry: plants, start: 2, count: 2 },
    ];
    return { ground, plants, reveal: createReveal([ground], contents, ['near', 'far']) };
  };

  it('hides everything at first', () => {
    const { ground, plants } = build();

    expect(numbersOf(ground).filter((_, index) => index % 3 === 0)).toEqual([0, 0, 0]);
    expect(numbersOf(plants).filter((_, index) => index % 3 === 1).every((height) => height < -1000)).toBe(true);
  });

  it('shows the ground up to the front', () => {
    const { ground, reveal } = build();
    reveal.setFront(12);

    expect(numbersOf(ground)).toEqual([0, 0, 0, 10, 0, 0, 12, 0, 5]);
  });

  it('brings up the contents one after another', () => {
    const { plants, reveal } = build();
    reveal.setRise(0.2);
    const heights = numbersOf(plants).filter((_, index) => index % 3 === 1);

    expect(heights[1]).toBeGreaterThan(0);
    expect(heights[3]).toBeLessThan(-1000);
  });

  it('leaves everything exactly as it was drawn', () => {
    const { ground, plants, reveal } = build();
    reveal.setFront(15);
    reveal.setRise(0.5);
    reveal.setFront(Infinity);
    reveal.setRise(1);

    expect(numbersOf(ground)).toEqual(GROUND);
    expect(numbersOf(plants)).toEqual(PLANTS);
  });
});
