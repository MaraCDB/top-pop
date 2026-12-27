import { BufferGeometry, Float32BufferAttribute, Shape, Vector2 } from 'three';
import { distanceBetween, smoothOutline } from '../core/geometry';
import type { PieceSheet, PlaceSheet, Point } from '../core/sheets';
import { sampleStreet, type Street, type StreetPoint } from '../core/streets';
import { extrude, mat, part, type Part } from './kit';

const STREET_WIDTH = 5.4;
const KERB_WIDTH = STREET_WIDTH + 0.9;
export const CARPET_THICKNESS = 2;
const CARPET_BEVEL = 0.5;
const STREET_SPACING = 0.5;
const HEIGHTS = { path: 0.02, kerb: 0.03, asphalt: 0.07, marking: 0.11 };
const DASH = { every: 6, length: 3, width: 0.28 };
const JUNCTION_REACH = 1.6;
const JUNCTION_CLEARANCE = 4;
const CROSSING_CLEARANCE = 2.6;
const CROSSING_STRIPES = [-2, -1, 0, 1, 2];
const FLAT = { flat: true };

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

function carpet(outline: PieceSheet['outline']): Part {
  const shape = new Shape(smoothOutline(outline).map(([x, z]) => new Vector2(x, -z)));
  return part(extrude(shape, CARPET_THICKNESS, CARPET_BEVEL), 'grass', [0, -CARPET_THICKNESS / 2, 0], { rotation: [-Math.PI / 2, 0, 0] });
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
 * Returns the pieces of work that build the ground of a carpet: the carpet itself, one street at a time, then crossings and paths to the doors. A place that is not a shop has a path as long as the way to the street, and a crossing there.
 */
export function groundWork({ outline, streets }: PieceSheet, places: PlaceSheet[]): (() => Part[])[] {
  const samples = streets.map((street) => sampleStreet(street, STREET_SPACING));
  const streetPoints = samples.flat();
  const junctions = findJunctions(streets, samples);
  const hasStreets = streetPoints.length > 0;
  const crossings = hasStreets ? places.filter((place) => !isShopHouse(place)).map(({ door }) => nearestOf(streetPoints, door)) : [];
  return [
    () => [carpet(outline)],
    ...samples.filter((points) => points.length > 0).map((points) => () => paveStreet(points, junctions, crossings)),
    () => [...crossings.flatMap(paintCrossing), ...(hasStreets ? places.map((place) => layPath(place, streetPoints)) : [])],
  ];
}
