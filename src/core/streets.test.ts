import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { woodPiece } from '../test/wood-piece';
import { distanceBetween, isInside, smoothOutline } from './geometry';
import type { PieceSheet } from './sheets';
import { buildStreetGraph, findDetachedStreets, findRoute, sampleStreet, type StreetGraph } from './streets';

const { town } = loadCatalog().pieces;
const townOnly = buildStreetGraph([town]);
const withWood = buildStreetGraph([town, woodPiece()]);
const home = { x: -25, z: -3.3 };
const nearHome = { x: -20, z: 0 };
const park = { x: 13, z: -1.3 };

const piece = (streets: PieceSheet['streets']): PieceSheet => ({ ...town, streets });

const lengthOf = (points: { x: number; z: number }[]) =>
  points.slice(1).reduce((total, point, index) => total + distanceBetween(points[index], point), 0);

describe('sampleStreet', () => {
  it('spaces the points evenly and gives a direction of length 1', () => {
    const points = sampleStreet(
      {
        id: 'straight',
        points: [
          [0, 0],
          [10, 0],
        ],
      },
      2,
    );

    expect(points.map(({ x }) => Math.round(x * 1000) / 1000)).toEqual([0, 2, 4, 6, 8, 10]);
    for (const { z, tx, tz } of points) {
      expect(z).toBeCloseTo(0);
      expect(tx).toBeCloseTo(1);
      expect(tz).toBeCloseTo(0);
    }
  });

  it('ends a closed street on its first point', () => {
    const points = sampleStreet(town.streets[0], 2);

    expect(distanceBetween(points[0], points.at(-1)!)).toBeCloseTo(0);
  });

  it('returns nothing for a street without two points', () => {
    expect(sampleStreet({ id: 'dot', points: [[0, 0]] }, 2)).toEqual([]);
  });
});

describe('buildStreetGraph', () => {
  it('closes the rings with one node for each place', () => {
    const ring = buildStreetGraph([piece([town.streets[0]])]);

    expect(ring.links.every((links) => links.length === 2)).toBe(true);
    expect(ring.links.flat().every(({ length }) => length > 1.5 && length < 2.5)).toBe(true);
  });

  it('puts the streets of a turned piece in city coordinates', () => {
    const graph = buildStreetGraph([woodPiece({ x: -50, z: 0, angle: 180 })]);

    expect(graph.nodes[0].x).toBeCloseTo(-50);
    expect(graph.nodes.at(-1)!.x).toBeCloseTo(-78);
  });
});

describe('findRoute', () => {
  it('goes straight to a near target', () => {
    expect(findRoute(townOnly, home, nearHome)).toHaveLength(1);
  });

  it('follows the streets of the open pieces only', () => {
    const route = findRoute(townOnly, home, park);

    expect(route.length).toBeGreaterThan(5);
    expect(route.at(-1)).toEqual(park);
    expect(route.every((point) => point.x <= 50)).toBe(true);
    expect(findRoute(withWood, home, { x: 74, z: 0 }).filter((point) => point.x > 50).length).toBeGreaterThan(5);
  });

  it('takes the shorter side', () => {
    const point = (x: number, z: number) => ({ x, z });
    const graph: StreetGraph = {
      nodes: [point(0, 0), point(10, 20), point(20, 0), point(10, -5)],
      links: [[], [], [], []],
    };
    for (const [first, second] of [
      [0, 1],
      [1, 2],
      [0, 3],
      [3, 2],
    ]) {
      const length = distanceBetween(graph.nodes[first], graph.nodes[second]);
      graph.links[first].push({ to: second, length });
      graph.links[second].push({ to: first, length });
    }

    expect(findRoute(graph, point(0, 0), point(20, 0))).toEqual([point(10, -5), point(20, 0), point(20, 0)]);
  });

  it('does not go back to a node behind the start', () => {
    const start = { x: 45, z: 0 };
    const route = findRoute(townOnly, start, { x: 20, z: -2.5 });

    expect(route[0].x).toBeLessThan(start.x);
    expect(lengthOf([start, ...route])).toBeLessThan(30);
  });

  it('goes straight when there are no streets', () => {
    expect(findRoute(buildStreetGraph([]), home, park)).toEqual([park]);
  });
});

describe('the streets of the town', () => {
  it('are all connected, also to a piece that opens later', () => {
    expect(findDetachedStreets([town, woodPiece(), woodPiece({ x: -50, z: 0, angle: 180 })])).toEqual([]);
  });

  it('stay on the carpet', () => {
    const outline = smoothOutline(town.outline);

    for (const street of town.streets) {
      for (const point of sampleStreet(street, 1).slice(1, -1)) expect(isInside(outline, point)).toBe(true);
    }
  });
});

describe('findDetachedStreets', () => {
  it('finds the street that touches no other', () => {
    const lonely = {
      id: 'lonely',
      points: [
        [10, 10],
        [14, 10],
      ] as [number, number][],
    };

    expect(findDetachedStreets([piece([lonely, ...town.streets])])).toEqual([{ piece: 0, street: 0 }]);
    expect(findDetachedStreets([])).toEqual([]);
  });
});
