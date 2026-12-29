import { BufferGeometry, Float32BufferAttribute, Shape, ShapeGeometry, ShapeUtils, Vector2 } from 'three';
import { distanceBetween, smoothOutline } from '../core/geometry';
import type { PieceSheet, PlaceSheet, Point, SlotName } from '../core/sheets';
import { sampleStreet, type Street, type StreetPoint } from '../core/streets';
import { extrude, mat, part, type Part } from './kit';

type Pool = NonNullable<PieceSheet['water']>[number];

const STREET_WIDTH = 5.4;
const KERB_WIDTH = STREET_WIDTH + 0.9;
export const CARPET_THICKNESS = 2;
const CARPET_BEVEL = 0.5;
const STREET_SPACING = 0.5;
export const HEIGHTS = { sand: 0.01, path: 0.02, water: 0.03, foam: 0.05, kerb: 0.03, asphalt: 0.07, marking: 0.11 };
const DASH = { every: 6, length: 3, width: 0.28 };
const JUNCTION_REACH = 1.6;
const JUNCTION_CLEARANCE = 4;
const CROSSING_CLEARANCE = 2.6;
const CROSSING_STRIPES = [-2, -1, 0, 1, 2];
const TOP_TOLERANCE = 0.01;
const FLAT = { flat: true };
const LYING: [number, number, number] = [-Math.PI / 2, 0, 0];

function ribbon(points: StreetPoint[], width: number, height: number): BufferGeometry {
  const edge = ({ x, z, tx, tz }: StreetPoint, side: number) => [x - (tz * side * width) / 2, height, z + (tx * side * width) / 2];
  const positions = points.slice(1).flatMap((point, index) => {
    const previous = points[index];
    const [startLeft, startRight, endLeft, endRight] = [edge(previous, -1), edge(previous, 1), edge(point, -1), edge(point, 1)];
    return [...startLeft, ...startRight, ...endLeft, ...startRight, ...endRight, ...endLeft];
  });
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('normal', new Float32BufferAttribute(positions.map((_, index) => (index % 3 === 1 ? 1 : 0)), 3));
}

const nearestOf = (points: StreetPoint[], spot: Point) =>
  points.reduce((best, point) => (distanceBetween(point, spot) < distanceBetween(best, spot) ? point : best));

function carpet(edge: Vector2[], slot: SlotName, isJoined: boolean): Part {
  const ground = part(extrude(new Shape(edge), CARPET_THICKNESS, CARPET_BEVEL), slot, [0, -CARPET_THICKNESS / 2, 0], { rotation: LYING });
  if (isJoined) flattenJoint(ground.geometry);
  if (slot !== 'grass') ground.geometry.translate(0, HEIGHTS.sand, 0);
  return ground;
}

function flatTop(edge: Vector2[]): Vector2[] {
  const inward = Math.sign(ShapeUtils.area(edge)) * CARPET_BEVEL;
  return edge.map(({ x, y }, index) => {
    const along = edge[(index + 1) % edge.length].clone().sub(edge.at(index - 1)!).normalize();
    return new Vector2(x - along.y * inward, y + along.x * inward);
  });
}

function cutAlong(points: Vector2[], depthInside: (point: Vector2) => number): Vector2[] {
  return points.flatMap((point, index) => {
    const previous = points.at(index - 1)!;
    const [before, now] = [depthInside(previous), depthInside(point)];
    const crossing = before >= 0 === now >= 0 ? [] : [previous.clone().lerp(point, before / (before - now))];
    return now >= 0 ? [...crossing, point] : crossing;
  });
}

function outlinePool({ x, z, halfWidth, halfDepth }: Pool, top: Vector2[]): Vector2[] {
  const sides = [
    (point: Vector2) => point.x - (x - halfWidth),
    (point: Vector2) => x + halfWidth - point.x,
    (point: Vector2) => point.y + z + halfDepth,
    (point: Vector2) => halfDepth - z - point.y,
  ];
  return sides.reduce(cutAlong, top);
}

const edgeOf = ({ outline }: Pick<PieceSheet, 'outline'>) => smoothOutline(outline).map(([x, z]) => new Vector2(x, -z));

/**
 * Returns the outline of each rectangle of water of a piece, cut along the flat top of its carpet, as points (x, -z).
 */
export function waterOutlines(piece: Pick<PieceSheet, 'outline' | 'water'>): Vector2[][] {
  const top = flatTop(edgeOf(piece));
  return (piece.water ?? []).map((pool) => outlinePool(pool, top));
}

function layWater(outline: Vector2[]): Part {
  return part(new ShapeGeometry(new Shape(outline)), 'water', [0, HEIGHTS.water, 0], { ...FLAT, rotation: LYING });
}

function flattenJoint(geometry: BufferGeometry): void {
  const [positions, normals] = [geometry.getAttribute('position'), geometry.getAttribute('normal')];
  for (let index = 0; index < positions.count; index += 1) {
    if (positions.getX(index) > 0 || positions.getY(index) < -CARPET_THICKNESS / 2) continue;
    positions.setY(index, 0);
    normals.setXYZ(index, 0, 1, 0);
  }
}

/**
 * Takes out of the outline of a piece the side where it joins the city, so that no line shows between the two, and the top, which is never seen and would show while the piece unrolls.
 */
export function openJoint(outline: BufferGeometry): BufferGeometry {
  const positions = outline.getAttribute('position');
  const corners = Array.from(outline.index!.array);
  const isOnJoint = (corner: number) => positions.getX(corner) <= 0;
  const isOnTop = (corner: number) => positions.getY(corner) > -TOP_TOLERANCE;
  const isLeftOut = (triangle: number[]) => triangle.every(isOnJoint) || triangle.every(isOnTop);
  return outline.setIndex(corners.filter((_, index) => !isLeftOut(corners.slice(index - (index % 3), index - (index % 3) + 3))));
}

function findJunctions(streets: Street[], samples: StreetPoint[][]): Point[] {
  return streets.flatMap(({ closed }, street) =>
    closed
      ? []
      : [samples[street][0], samples[street][samples[street].length - 1]].filter((end) =>
          samples.some((points, other) => other !== street && points.some((point) => distanceBetween(point, end) < JUNCTION_REACH)),
        ),
  );
}

function paveStreet(points: StreetPoint[], junctions: Point[], crossings: Point[]): Part[] {
  const dashes: Part[] = [];
  for (let start = 2; start + DASH.length < points.length; start += DASH.every) {
    const middle = points[start + 1];
    const isFree =
      junctions.every((junction) => distanceBetween(junction, middle) >= JUNCTION_CLEARANCE) &&
      crossings.every((crossing) => distanceBetween(crossing, middle) >= CROSSING_CLEARANCE);
    if (isFree) dashes.push(part(ribbon(points.slice(start, start + DASH.length + 1), DASH.width, HEIGHTS.marking), 'white', [0, 0, 0], FLAT));
  }
  return [
    part(ribbon(points, KERB_WIDTH, HEIGHTS.kerb), 'kerb', [0, 0, 0], FLAT),
    part(ribbon(points, STREET_WIDTH, HEIGHTS.asphalt), 'asphalt', [0, 0, 0], FLAT),
    ...dashes,
  ];
}

function paintCrossing({ x, z, tx, tz }: StreetPoint): Part[] {
  return CROSSING_STRIPES.map((stripe) => {
    const ends = [-1, 1].map((side) => ({ x: x - tz * stripe + tx * side, z: z + tx * stripe + tz * side, tx, tz }));
    return part(ribbon(ends, 0.55, HEIGHTS.marking), 'white', [0, 0, 0], FLAT);
  });
}

/**
 * Tells whether a piece waits rolled up for a condition, instead of being open from the start.
 */
export const isRolledAtFirst = ({ opens }: Pick<PieceSheet, 'opens'>): boolean => Object.keys(opens).length > 0;

const isShopHouse = ({ shape }: PlaceSheet) => shape === 'house';

function layPath(place: PlaceSheet, streetPoints: StreetPoint[]): Part {
  const { at, door } = place;
  if (isShopHouse(place)) return part(mat(2, 2.6, 0.6), 'sand', [at.x, HEIGHTS.path, at.z + 3.2], FLAT);
  const start = at.z + 1;
  const end = nearestOf(streetPoints, door).z;
  const length = Math.abs(end - start);
  return part(mat(3, length, Math.min(0.6, length / 2.01)), 'sand', [at.x, HEIGHTS.path, (start + end) / 2], FLAT);
}

/**
 * Returns the pieces of work that build the ground of a carpet: the carpet itself with its water, one street at a time, then crossings and paths to the doors. A street marked `isTrail` only guides the player and is not drawn. A place that is not a shop has a path as long as the way to the street, and a crossing there. A piece that opens later is flat on the side of its anchor, where it meets the city, and one that is not grass lies just above the grass of the city, under its streets.
 */
export function groundWork(piece: PieceSheet, places: PlaceSheet[]): (() => Part[])[] {
  const { opens, ground = 'grass' } = piece;
  const streets = piece.streets.filter(({ isTrail }) => !isTrail);
  const samples = streets.map((street) => sampleStreet(street, STREET_SPACING));
  const streetPoints = samples.flat();
  const junctions = findJunctions(streets, samples);
  const hasStreets = streetPoints.length > 0;
  const crossings = hasStreets ? places.filter((place) => !isShopHouse(place)).map(({ door }) => nearestOf(streetPoints, door)) : [];
  return [
    () => [carpet(edgeOf(piece), ground, isRolledAtFirst({ opens })), ...waterOutlines(piece).map(layWater)],
    ...samples.filter((points) => points.length > 0).map((points) => () => paveStreet(points, junctions, crossings)),
    () => [...crossings.flatMap(paintCrossing), ...(hasStreets ? places.map((place) => layPath(place, streetPoints)) : [])],
  ];
}
