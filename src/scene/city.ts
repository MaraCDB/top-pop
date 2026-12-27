import { Box3, Group, Mesh, MeshBasicMaterial, Vector3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { openPieces } from '../core/movement';
import type { Catalog, PieceSheet, Point, SceneNode, ShapeName } from '../core/sheets';
import { frontOf } from '../core/spots';
import { bakeParts } from './bake';
import type { BuildStep } from './build-steps';
import { groundWork } from './ground';
import { placement, placeParts, type Part, type Triple } from './kit';
import { outlineMaterial, type Palette } from './palette';
import type { TapTarget } from './pick';
import type { Quality } from './quality';
import { shapes } from './shapes';
import { WINDMILL_HUB } from './shapes/props';
import { createSignTexture } from './sign-texture';

export interface City {
  root: Group;
  targets: TapTarget[];
  groups: BuildStep[][];
  pieceRoot(id: string): Group;
  animate(seconds: number): void;
  showPlants(count: number): void;
  showOutlines(outlines: Quality['outlines'], at: Point): void;
}

interface Mover {
  still: string;
  moving: string;
  pivot: Triple;
  turn(pivot: Group, seconds: number): void;
}

interface Baked {
  fill: BufferGeometry;
  outline: BufferGeometry;
}

interface Cell {
  parent: Group;
  scenery: Baked[];
  plants: (Baked & { order: number })[];
}

interface DrawnCell {
  fill: Mesh;
  outline: Mesh | null;
  bounds: Box3;
  stops: { order: number; fill: number; outline: number }[];
}

type Item = Pick<SceneNode, 'id' | 'shape' | 'color' | 'label' | 'variant' | 'angle' | 'scale'> & Point;

const MOVERS: Partial<Record<ShapeName, Mover>> = {
  windmill: { still: 'mast', moving: 'blades', pivot: WINDMILL_HUB, turn: ({ rotation }, seconds) => (rotation.z = -seconds * 0.9) },
  'roundabout-star': {
    still: 'base',
    moving: 'star',
    pivot: [0, 0, 0],
    turn: ({ rotation }, seconds) => (rotation.y = Math.sin(seconds * 0.8) * 0.3),
  },
};
const CROWN = 'green';
const PLANT_ID = /^(tree|pine|bush|flower)-\d+$/;
const CELL_WIDTH = 25;
const CELL_DEPTH = 24;
const NEAR_OUTLINES = 10;

/**
 * Returns the ids of the plants of the open pieces, in the order in which a lower quality keeps them.
 */
export function listPlants(pieces: PieceSheet[]): string[] {
  return pieces.flatMap(({ nodes }) => nodes.map(({ id }) => id).filter((id) => PLANT_ID.test(id)));
}

const itemMatrix = ({ x, z, angle = 0, scale = 1 }: Item) => placement([x, 0, z], [0, angle, 0], [scale, scale, scale]);
const buildItem = ({ shape, color, label, variant }: Item): Part[] => shapes[shape]({ color, label, variant, crown: CROWN });
const vertexCount = (geometry: BufferGeometry) => geometry.index?.count ?? geometry.getAttribute('position').count;
const withVertices = (geometries: BufferGeometry[]) => geometries.filter((geometry) => geometry.hasAttribute('position'));

function boundsOf(parts: Part[]): Box3 {
  return parts.reduce((bounds, { geometry }) => {
    geometry.computeBoundingBox();
    return geometry.boundingBox ? bounds.union(geometry.boundingBox) : bounds;
  }, new Box3());
}

function addFill(parent: Group, geometry: BufferGeometry, palette: Palette): Mesh {
  const mesh = new Mesh(geometry, palette.material);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addOutline(parent: Group, geometry: BufferGeometry): Mesh {
  const mesh = new Mesh(geometry, outlineMaterial);
  parent.add(mesh);
  return mesh;
}

function drawCell({ parent, scenery, plants }: Cell, palette: Palette): DrawnCell | null {
  const sorted = [...plants].sort((first, second) => first.order - second.order);
  const content = [...scenery, ...sorted];
  if (content.length === 0) return null;
  const outlines = withVertices(content.map(({ outline }) => outline));
  const fill = addFill(parent, mergeGeometries(content.map((baked) => baked.fill)), palette);
  const outline = outlines.length > 0 ? addOutline(parent, mergeGeometries(outlines)) : null;
  const stop = { order: -1, fill: 0, outline: 0 };
  const count = (baked: Baked) => {
    stop.fill += vertexCount(baked.fill);
    if (baked.outline.hasAttribute('position')) stop.outline += vertexCount(baked.outline);
  };
  scenery.forEach(count);
  const stops = [{ ...stop }];
  for (const plant of sorted) {
    count(plant);
    stops.push({ ...stop, order: plant.order });
  }
  return { fill, outline, stops, bounds: new Box3().setFromObject(fill) };
}

/**
 * Prepares the drawing of the open pieces of the city. Nothing is built until the `groups` of steps run, in order: ground, buildings, plants, objects, then the merge into square cells, which keeps few draw calls and lets the camera skip what it does not see.
 * `targets` fills up while the buildings are made. When the signal stops the work, the signs still being drawn are thrown away.
 */
export function createCity(catalog: Catalog, unrolled: string[], palette: Palette, signal: AbortSignal): City {
  const root = new Group();
  const pieces = openPieces(catalog, unrolled);
  const pieceRoots = new Map<string, Group>();
  const targets: TapTarget[] = [];
  const cells = new Map<string, Cell>();
  const drawnCells: DrawnCell[] = [];
  const turning: { pivot: Group; turn: Mover['turn'] }[] = [];
  const plantOrder = new Map(listPlants(pieces).map((id, order) => [id, order]));
  const ground: BuildStep[] = [];
  const buildings: BuildStep[] = [];
  const plants: BuildStep[] = [];
  const objects: BuildStep[] = [];

  function cellAt(piece: PieceSheet, { x, z }: Point): Cell {
    const key = [piece.id, Math.floor(x / CELL_WIDTH), Math.floor(z / CELL_DEPTH + 0.5)].join();
    const cell = cells.get(key) ?? { parent: pieceRoots.get(piece.id)!, scenery: [], plants: [] };
    cells.set(key, cell);
    return cell;
  }

  async function addSign(parent: Group, { geometry, sign }: Part) {
    const map = await createSignTexture(sign!);
    if (signal.aborted) map.dispose();
    else parent.add(new Mesh(geometry, new MeshBasicMaterial({ map, transparent: true })));
  }

  async function addItem(cell: Cell, piece: PieceSheet, item: Item, front?: Point, kind: 'place' | 'node' = 'node') {
    const { parent } = cell;
    const mover = MOVERS[item.shape];
    const parts = placeParts(buildItem(mover ? { ...item, variant: mover.still } : item), itemMatrix(item));
    if (parts.length === 0) return;
    const order = plantOrder.get(item.id);
    if (order === undefined) cell.scenery.push(bakeParts(parts));
    else cell.plants.push({ ...bakeParts(parts), order });
    if (front) {
      const bounds = boundsOf(parts).applyMatrix4(parent.matrixWorld);
      targets.push({ target: { kind, id: item.id }, bounds, front: { area: piece.id, x: front.x, z: front.z } });
    }
    if (mover) addMover(parent, item, mover);
    for (const part of parts) if (part.sign) await addSign(parent, part);
  }

  function addMover(parent: Group, item: Item, { moving, pivot: [x, y, z], turn }: Mover) {
    const { fill, outline } = bakeParts(placeParts(buildItem({ ...item, variant: moving }), placement([-x, -y, -z])));
    const holder = new Group();
    holder.applyMatrix4(itemMatrix(item));
    const pivot = new Group();
    pivot.position.set(x, y, z);
    addFill(pivot, fill, palette);
    addOutline(pivot, outline);
    parent.add(holder.add(pivot));
    turning.push({ pivot, turn });
  }

  for (const piece of pieces) {
    const pieceRoot = new Group();
    pieceRoot.position.set(piece.anchor.x, 0, piece.anchor.z);
    pieceRoot.rotation.y = (piece.anchor.angle * Math.PI) / 180;
    pieceRoot.updateMatrixWorld();
    pieceRoots.set(piece.id, pieceRoot);
    root.add(pieceRoot);

    const places = Object.values(catalog.places).filter(({ at }) => at.area === piece.id);
    const groundParts: Baked[] = [];
    ground.push(
      ...groundWork(piece, places).map((work) => () => void groundParts.push(bakeParts(work()))),
      () => {
        addFill(pieceRoot, mergeGeometries(groundParts.map(({ fill }) => fill)), palette);
        addOutline(pieceRoot, mergeGeometries(withVertices(groundParts.map(({ outline }) => outline))));
      },
    );
    buildings.push(
      ...places.map(({ id, name, shape, variant, at, door }) => {
        const cell = cellAt(piece, at);
        return () => addItem(cell, piece, { id, shape, variant, label: name, x: at.x, z: at.z }, door, 'place');
      }),
    );
    for (const node of piece.nodes) {
      const { block, lines, variant } = node;
      const front = block && lines && variant !== 'hidden' ? frontOf({ ...node, block }) : undefined;
      const cell = cellAt(piece, node);
      const group = plantOrder.has(node.id) ? plants : node.shape === 'friend-house' ? buildings : objects;
      group.push(() => addItem(cell, piece, node, front));
    }
  }

  const merges = [...cells.values()].map((cell) => () => {
    const drawn = drawCell(cell, palette);
    if (drawn) drawnCells.push(drawn);
  });

  return {
    root,
    targets,
    groups: [ground, buildings, plants, objects, merges],
    pieceRoot: (id) => pieceRoots.get(id)!,
    animate(seconds) {
      for (const { pivot, turn } of turning) turn(pivot, seconds);
    },
    showPlants(count) {
      for (const { fill, outline, stops } of drawnCells) {
        const stop = stops.findLast(({ order }) => order < count)!;
        fill.geometry.setDrawRange(0, stop.fill);
        outline?.geometry.setDrawRange(0, stop.outline);
      }
    },
    showOutlines(outlines, { x, z }) {
      const player = new Vector3(x, 0, z);
      outlineMaterial.visible = outlines !== 'none';
      for (const { outline, bounds } of drawnCells) {
        if (outline) outline.visible = outlines === 'all' || (outlines === 'near' && bounds.distanceToPoint(player) < NEAR_OUTLINES);
      }
    },
  };
}
