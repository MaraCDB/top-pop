import { curveThrough, distanceBetween, toWorld } from './geometry';
import { isWayClear, staysOnCarpet, type CityArea } from './movement';
import type { PieceSheet, Point } from './sheets';

export type Street = PieceSheet['streets'][number];

export interface StreetPoint extends Point {
  tx: number;
  tz: number;
}

export interface StreetGraph {
  nodes: Point[];
  links: { to: number; length: number }[][];
}

const NODE_SPACING = 2;
const JUNCTION_DISTANCE = 1.6;
const STRAIGHT_DISTANCE = 9;
const BACKTRACK_TOLERANCE = 1;

/**
 * Returns evenly spaced points of a street with their direction, in the coordinates of its piece; a closed street ends on its first point.
 */
export function sampleStreet(street: Street, spacing: number): StreetPoint[] {
  if (street.points.length < 2) return [];
  const curve = curveThrough(street.points, street.closed ?? false);
  const count = Math.max(2, Math.round(curve.getLength() / spacing));
  return Array.from({ length: count + 1 }, (_, index) => {
    const point = curve.getPointAt(index / count);
    const tangent = curve.getTangentAt(index / count);
    return { x: point.x, z: point.z, tx: tangent.x, tz: tangent.z };
  });
}

/**
 * Builds the network of the streets of the given pieces, in city coordinates; pass only the open pieces to keep routes on them.
 */
export function buildStreetGraph(pieces: PieceSheet[]): StreetGraph {
  const nodes: Point[] = [];
  const links: StreetGraph['links'] = [];

  function connect(first: number, second: number) {
    const length = distanceBetween(nodes[first], nodes[second]);
    links[first].push({ to: second, length });
    links[second].push({ to: first, length });
  }

  for (const { anchor, streets } of pieces) {
    for (const street of streets) {
      const points = sampleStreet(street, NODE_SPACING);
      if (street.closed) points.pop();
      const firstNode = nodes.length;
      points.forEach((point, index) => {
        const node = nodes.push(toWorld(anchor, point)) - 1;
        links.push([]);
        if (index > 0) connect(node - 1, node);
        for (let other = 0; other < firstNode; other++) {
          if (distanceBetween(nodes[other], nodes[node]) < JUNCTION_DISTANCE) connect(other, node);
        }
      });
      if (street.closed && points.length > 2) connect(nodes.length - 1, firstNode);
    }
  }
  return { nodes, links };
}

function nearestNode({ nodes }: StreetGraph, point: Point, isReachable: (node: Point) => boolean = () => true): number {
  const distances = nodes.map((node) => distanceBetween(node, point));
  const byDistance = [...distances.keys()].sort((first, second) => distances[first] - distances[second]);
  return byDistance.find((index) => isReachable(nodes[index])) ?? -1;
}

function shortestPath({ nodes, links }: StreetGraph, start: number, end: number): Point[] {
  const costs = new Map([[start, 0]]);
  const previous = new Map<number, number>();
  const open = new Set([start]);
  while (open.size > 0) {
    let current = -1;
    let lowest = Infinity;
    for (const node of open) {
      const cost = costs.get(node)!;
      if (cost < lowest) {
        lowest = cost;
        current = node;
      }
    }
    if (current === end) break;
    open.delete(current);
    for (const { to, length } of links[current]) {
      const cost = lowest + length;
      if (cost < (costs.get(to) ?? Infinity)) {
        costs.set(to, cost);
        previous.set(to, current);
        open.add(to);
      }
    }
  }
  if (!costs.has(end)) return [];
  const path: Point[] = [];
  for (let node: number | undefined = end; node !== undefined; node = previous.get(node)) path.push(nodes[node]);
  return path.reverse();
}

/**
 * Returns the points to follow along the streets, ending with the target; a near or unconnected target is reached in a straight line. The route leaves and reaches the streets where the way is clear; if there is no such place, at the nearest node that can be reached without leaving the carpet, or at the nearest of all.
 */
export function findRoute(graph: StreetGraph, from: Point, to: Point, area: CityArea): Point[] {
  const target = { x: to.x, z: to.z };
  const isNear = distanceBetween(from, target) < STRAIGHT_DISTANCE;
  if (graph.nodes.length === 0 || (isNear && isWayClear(area, from, target))) return [target];
  const ends = [from, target];
  const nearestOpenNode = (end: Point, isOpen: typeof isWayClear) => nearestNode(graph, end, (node) => isOpen(area, end, node));
  const clearNodes = ends.map((end) => nearestOpenNode(end, isWayClear));
  if (isNear && clearNodes.includes(-1)) return [target];
  const [first, last] = clearNodes.map((clearNode, index) => {
    if (clearNode >= 0) return clearNode;
    const nodeOnCarpet = nearestOpenNode(ends[index], staysOnCarpet);
    return nodeOnCarpet < 0 ? nearestNode(graph, ends[index]) : nodeOnCarpet;
  });
  const route = [...shortestPath(graph, first, last), target];
  const isDetour = (index: number) =>
    distanceBetween(from, route[index + 1]) < distanceBetween(route[index], route[index + 1]) + BACKTRACK_TOLERANCE &&
    isWayClear(area, from, route[index + 1]);
  let start = 0;
  while (start < route.length - 2 && isDetour(start)) start++;
  return route.slice(start);
}

/**
 * Finds the streets that do not touch the largest connected group, as indexes of the given pieces and of their streets.
 */
export function findDetachedStreets(pieces: PieceSheet[]): { piece: number; street: number }[] {
  const graph = buildStreetGraph(pieces);
  const groups: number[] = [];
  const sizes: number[] = [];
  graph.nodes.forEach((_, start) => {
    if (groups[start] !== undefined) return;
    const group = sizes.push(0) - 1;
    const waiting = [start];
    groups[start] = group;
    for (let node = waiting.pop(); node !== undefined; node = waiting.pop()) {
      sizes[group]++;
      for (const { to } of graph.links[node]) {
        if (groups[to] !== undefined) continue;
        groups[to] = group;
        waiting.push(to);
      }
    }
  });
  const mainGroup = sizes.indexOf(Math.max(...sizes));
  return pieces.flatMap(({ anchor, streets }, piece) =>
    streets.flatMap(({ points }, street) => {
      if (points.length < 2) return [];
      const [x, z] = points[0];
      return groups[nearestNode(graph, toWorld(anchor, { x, z }))] === mainGroup ? [] : [{ piece, street }];
    }),
  );
}
