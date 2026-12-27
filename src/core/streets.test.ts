import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { woodPiece } from '../test/wood-piece';
import { distanceBetween, isInside, smoothOutline } from './geometry';
import { isWayClear, type CityArea } from './movement';
import type { PieceSheet, Point } from './sheets';
import { buildStreetGraph, findDetachedStreets, findRoute, sampleStreet, type StreetGraph } from './streets';

const { town } = loadCatalog().pieces;
const townOnly = buildStreetGraph([town]);
const withWood = buildStreetGraph([town, woodPiece()]);
const home = { x: -25, z: -3.3 };
const nearHome = { x: -20, z: 0 };
const park = { x: 13, z: -1.3 };

const areaOf = (pieces: PieceSheet[], obstacles: CityArea['obstacles'] = []): CityArea => ({
  kind: 'city',
  pieces: pieces.map(({ anchor, outline }) => ({ anchor, outline: smoothOutline(outline) })),
  obstacles,
});
const townArea = areaOf([town]);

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
    expect(findRoute(townOnly, home, nearHome, townArea)).toHaveLength(1);
  });

  it('follows the streets of the open pieces only', () => {
    const route = findRoute(townOnly, home, park, townArea);

    expect(route.length).toBeGreaterThan(5);
    expect(route.at(-1)).toEqual(park);
    expect(route.every((point) => point.x <= 50)).toBe(true);
    expect(findRoute(withWood, home, { x: 74, z: 0 }, areaOf([town, woodPiece()])).filter((point) => point.x > 50).length).toBeGreaterThan(5);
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

    expect(findRoute(graph, point(0, 0), point(20, 0), townArea)).toEqual([point(10, -5), point(20, 0), point(20, 0)]);
  });

  it('does not go back to a node behind the start', () => {
    const start = { x: 45, z: 0 };
    const route = findRoute(townOnly, start, { x: 20, z: -2.5 }, townArea);

    expect(route[0].x).toBeLessThan(start.x);
    expect(lengthOf([start, ...route])).toBeLessThan(30);
  });

  it('goes straight below 9 units and along the streets from there on', () => {
    const start = { x: 20, z: 0 };

    expect(findRoute(townOnly, start, { x: 28.9, z: 0 }, townArea)).toHaveLength(1);
    expect(findRoute(townOnly, start, { x: 29.1, z: 0 }, townArea).length).toBeGreaterThan(1);
  });

  it('goes straight when there are no streets', () => {
    expect(findRoute(buildStreetGraph([]), home, park, townArea)).toEqual([park]);
  });
});

describe('findRoute with obstacles', () => {
  const graph = buildStreetGraph([
    piece([
      {
        id: 'around',
        points: [
          [-10, -6],
          [10, -6],
          [10, 6],
          [-10, 6],
        ],
        closed: true,
      },
    ]),
  ]);
  const behind = { x: 0, z: -3 };
  const door = { x: 0, z: 3 };
  const building = { x: 0, z: 0, halfWidth: 4, halfDepth: 2 };
  const everyLegIsClear = (from: Point, route: Point[], obstacles: CityArea['obstacles']) =>
    route.every((point, index) => isWayClear(areaOf([town], obstacles), route[index - 1] ?? from, point));

  it('walks around a building that stands between two near points', () => {
    expect(findRoute(graph, behind, door, townArea)).toEqual([door]);
    const route = findRoute(graph, behind, door, areaOf([town], [building]));

    expect(route.length).toBeGreaterThan(3);
    expect(route.at(-1)).toEqual(door);
    expect(everyLegIsClear(behind, route, [building])).toBe(true);
  });

  it('leaves and reaches the streets where no building is in the way', () => {
    const fences = [
      { x: -7, z: -4.4, halfWidth: 2, halfDepth: 0.2 },
      { x: 7, z: 4.4, halfWidth: 2, halfDepth: 0.2 },
    ];
    const start = { x: -7, z: -3 };
    const target = { x: 7, z: 3 };

    expect(everyLegIsClear(start, findRoute(graph, start, target, townArea), fences)).toBe(false);
    expect(everyLegIsClear(start, findRoute(graph, start, target, areaOf([town], fences)), fences)).toBe(true);
  });

  it('keeps the first node when a building hides the second', () => {
    const nodes = [
      { x: 0, z: -2 },
      { x: 6, z: -2 },
      { x: 20, z: -2 },
    ];
    const links = [[{ to: 1, length: 6 }], [{ to: 0, length: 6 }, { to: 2, length: 14 }], [{ to: 1, length: 14 }]];
    const post = { x: 3, z: -0.4, halfWidth: 0.1, halfDepth: 0.1 };
    const start = { x: 0, z: 0 };

    expect(findRoute({ nodes, links }, start, nodes[2], townArea)[0]).toEqual(nodes[1]);
    expect(findRoute({ nodes, links }, start, nodes[2], areaOf([town], [post]))[0]).toEqual(nodes[0]);
  });

  it('ignores the round obstacles, because the player slides around them', () => {
    expect(findRoute(graph, behind, door, areaOf([town], [{ x: 0, z: 0, radius: 2 }]))).toEqual([door]);
  });

  it('goes as if there were no buildings when it finds no clear way to the streets', () => {
    const around = areaOf([town], [{ ...door, halfWidth: 1, halfDepth: 1 }]);
    const far = { x: -12, z: -8 };

    expect(findRoute(graph, behind, door, around)).toEqual([door]);
    expect(findRoute(graph, far, door, around)).toEqual(findRoute(graph, far, door, townArea));
    expect(findRoute(graph, door, far, around)).toEqual(findRoute(graph, door, far, townArea));
  });
});

describe('findRoute beside the edge of the carpet', () => {
  const outline: [number, number][] = [
    [-20, -12],
    [-4, -12],
    [0, 4],
    [4, -12],
    [20, -12],
    [20, 12],
    [-20, 12],
  ];
  const areaWith = (obstacles: CityArea['obstacles'] = []): CityArea => ({ kind: 'city', pieces: [{ anchor: town.anchor, outline }], obstacles });
  const start = { x: -6, z: -8 };
  const target = { x: 15, z: 8 };
  const across = { x: 6, z: -8 };
  const below = { x: -6, z: 8 };
  const corner = { x: 6, z: 8 };
  const graph: StreetGraph = {
    nodes: [across, below, corner],
    links: [[{ to: 2, length: 16 }], [{ to: 2, length: 12 }], [{ to: 0, length: 16 }, { to: 1, length: 12 }]],
  };
  const onStart = { ...start, halfWidth: 1, halfDepth: 1 };

  it('leaves for a farther node when the nearest is across a gap in the carpet', () => {
    expect(findRoute(graph, start, target, areaWith())).toEqual([below, corner, target]);
  });

  it('reaches a target across a gap from the streets on its side', () => {
    expect(findRoute(graph, target, start, areaWith()).slice(-2)).toEqual([below, start]);
  });

  it('stays on the carpet also when no node is in clear view', () => {
    expect(findRoute(graph, start, target, areaWith([onStart]))).toEqual([below, corner, target]);
  });

  it('takes the nearest node when none can be reached on the carpet', () => {
    expect(findRoute({ nodes: [across], links: [[]] }, start, target, areaWith())).toEqual([across, target]);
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

  it('joins two streets less than 1.6 apart', () => {
    const detachedAt = (distance: number) => {
      const street = (id: string, points: [number, number][]) => ({ id, points });
      const long = street('long', [
        [0, 0],
        [20, 0],
      ]);
      const short = street('short', [
        [10, distance],
        [10, distance + 10],
      ]);
      return findDetachedStreets([piece([long, short])]);
    };

    expect(detachedAt(1.55)).toEqual([]);
    expect(detachedAt(1.65)).toEqual([{ piece: 0, street: 1 }]);
  });
});
