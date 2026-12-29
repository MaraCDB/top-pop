import { Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial, Vector3, type BufferAttribute, type BufferGeometry, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { listChangeableNodes, listUsedNodes } from '../core/look';
import type { Catalog, Look, PieceSheet, Point, SceneNode, ShapeName } from '../core/sheets';
import { isVisitedShape } from '../core/spots';
import { bakeParts } from './bake';
import type { BuildStep } from './build-steps';
import { groundWork, isRolledAtFirst, openJoint } from './ground';
import { placement, placeParts, type Part, type Triple } from './kit';
import { createLampHalos } from './lights';
import { outlineMaterial, type Palette } from './palette';
import { createBody, type Body } from './pick';
import { shownPlants, type Quality } from './quality';
import { createReveal, POP_LENGTH, type Reveal, type RisingVertices } from './reveal';
import { createFoam, type Foam } from './sea';
import { shapes } from './shapes';
import { WINDMILL_HUB } from './shapes/props';
import { LANTERN_FLAME, PARROT_NECK } from './shapes/wood';
import { createSignTexture } from './sign-texture';
import { disposeMaterial } from './stage';

export interface City {
  root: Group;
  bodies: Body[];
  groups: BuildStep[][];
  pieces: PieceSheet[];
  pieceRoot(id: string): Group;
  applyLook(look: Look): boolean;
  animate(seconds: number): void;
  showPlants(quality: Pick<Quality, 'trees'>): void;
  showOutlines(outlines: Quality['outlines'], at: Point): void;
  reveal(pop: string[]): Reveal;
}

interface Mover {
  still: string;
  moving: string;
  pivot: Triple;
  variant?: string;
  isNightOnly?: boolean;
  turn(pivot: Group, seconds: number): void;
}

interface Baked {
  id: string;
  at: Point;
  fill: BufferGeometry;
  outline: BufferGeometry;
}

interface Cell {
  parent: Group;
  plantCount: number;
  scenery: Baked[];
  plants: (Baked & { order: number })[];
}

interface DrawnCell {
  parent: Group;
  fill: Mesh;
  outline: Mesh | null;
  bounds: Box3;
  plantCount: number;
  contents: RisingVertices[];
  stops: { order: number; fill: number; outline: number }[];
}

interface LooseNode {
  piece: PieceSheet;
  node: SceneNode;
  parent: Group;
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
  lantern: {
    variant: 'broken',
    still: 'without-flame',
    moving: 'flame',
    pivot: LANTERN_FLAME,
    isNightOnly: true,
    turn: ({ scale }, seconds) => scale.setScalar(0.7 + Math.cos(seconds * 1.5) * 0.3),
  },
  parrot: {
    variant: 'perched',
    still: 'body',
    moving: 'head',
    pivot: PARROT_NECK,
    turn: ({ rotation }, seconds) => rotation.set(0, Math.sin(seconds * 0.9) * 0.6, Math.sin(seconds * 1.7) * 0.15),
  },
};
const HIDDEN = 'hidden';
const BUILDINGS: readonly ShapeName[] = ['friend-house', 'fishing-shop'];
const PLANT_ID = /^(tree|pine|bush|flower)-\d+$/;
const CELL_WIDTH = 25;
const CELL_DEPTH = 24;
const NEAR_OUTLINES = 10;

/**
 * Returns the ids of the plants of a piece, in the order in which a lower quality keeps them.
 */
export function listPlants({ nodes }: PieceSheet): string[] {
  return nodes.map(({ id }) => id).filter((id) => PLANT_ID.test(id));
}

/**
 * Returns the ids of the plants that a quality leaves out, the last ones of each piece: they are not drawn and they do not stop the player.
 */
export function listHiddenPlants(pieces: PieceSheet[], quality: Pick<Quality, 'trees'>): string[] {
  return pieces.map(listPlants).flatMap((plants) => plants.slice(shownPlants(plants.length, quality)));
}

const isLamp = ({ shape, variant }: SceneNode) => (shape === 'street-lamp' && variant !== HIDDEN) || (shape === 'lantern' && variant === 'lit');
const itemMatrix = ({ x, z, angle = 0, scale = 1 }: Item) => placement([x, 0, z], [0, angle, 0], [scale, scale, scale]);
const vertexCount = (geometry: BufferGeometry) => geometry.index?.count ?? geometry.getAttribute('position').count;
const withVertices = (geometries: BufferGeometry[]) => geometries.filter((geometry) => geometry.hasAttribute('position'));

function boxAround(geometry: BufferGeometry): BufferGeometry {
  const box = new Box3().setFromBufferAttribute(geometry.getAttribute('position') as BufferAttribute);
  const size = box.getSize(new Vector3());
  const centre = box.getCenter(new Vector3());
  return new BoxGeometry(size.x, size.y, size.z).translate(centre.x, centre.y, centre.z);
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

function listContents(content: Baked[], fill: BufferGeometry, outline: BufferGeometry | undefined): RisingVertices[] {
  const used = { fill: 0, outline: 0 };
  return content.flatMap(({ id, at, ...baked }) =>
    (['fill', 'outline'] as const).flatMap((layer) => {
      const geometry = layer === 'fill' ? fill : outline;
      if (!geometry || !baked[layer].hasAttribute('position')) return [];
      const { count } = baked[layer].getAttribute('position');
      const start = used[layer];
      used[layer] += count;
      return [{ id, at, geometry, start, count }];
    }),
  );
}

function drawCell({ parent, plantCount, scenery, plants }: Cell, palette: Palette): DrawnCell | null {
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
  return {
    parent,
    fill,
    outline,
    stops,
    plantCount,
    contents: listContents(content, fill.geometry, outline?.geometry),
    bounds: new Box3().setFromObject(fill),
  };
}

/**
 * Prepares the drawing of some pieces of the city. Nothing is built until the `groups` of steps run, in order: ground, buildings, plants, objects, then the merge into square cells, which keeps few draw calls and lets the camera skip what it does not see.
 * The nodes that a look can change stay out of the cells, each with its own meshes: `applyLook` draws again those whose variant is new and tells whether there were any. The crown of the plants is the one of the starting look.
 * `bodies` fills up while the buildings are made. When the signal stops the work, the signs still being drawn are thrown away.
 * `reveal` hides everything and returns what brings it out again, for the show of a piece that unrolls: the things in `pop` come up one after another.
 */
export function createCity(catalog: Catalog, pieces: PieceSheet[], palette: Palette, look: Look, signal: AbortSignal): City {
  const root = new Group();
  const pieceRoots = new Map<string, Group>();
  const bodies: Body[] = [];
  const touchable = new Set([...Object.keys(catalog.places), ...listUsedNodes(catalog)]);
  const cells = new Map<string, Cell>();
  const changeable = listChangeableNodes(catalog);
  const looseNodes: LooseNode[] = [];
  const halos: Mesh[] = [];
  const foams: Foam[] = [];
  const grounds: BufferGeometry[] = [];
  let { variants } = look;
  let drawnCells: DrawnCell[] = [];
  let turning: (Pick<Mover, 'turn' | 'isNightOnly'> & { parent: Group; pivot: Group })[] = [];
  const plantsOf = new Map(pieces.map((piece) => [piece.id, listPlants(piece)]));
  const plantOrder = new Map([...plantsOf.values()].flatMap((ids) => ids.map((id, order) => [id, order])));
  const ground: BuildStep[] = [];
  const buildings: BuildStep[] = [];
  const plants: BuildStep[] = [];
  const objects: BuildStep[] = [];

  const buildItem = ({ shape, color, label, variant }: Item): Part[] => shapes[shape]({ color, label, variant, crown: look.crown });
  const dress = (node: SceneNode): SceneNode => ({ ...node, variant: variants[node.id] ?? node.variant });

  function cellAt(piece: PieceSheet, { x, z }: Point): Cell {
    const key = [piece.id, Math.floor(x / CELL_WIDTH), Math.floor(z / CELL_DEPTH + 0.5)].join();
    const cell = cells.get(key) ?? { parent: pieceRoots.get(piece.id)!, plantCount: plantsOf.get(piece.id)!.length, scenery: [], plants: [] };
    cells.set(key, cell);
    return cell;
  }

  function looseCell({ id }: PieceSheet): Cell {
    const parent = new Group();
    pieceRoots.get(id)!.add(parent);
    parent.updateWorldMatrix(true, false);
    return { parent, plantCount: plantsOf.get(id)!.length, scenery: [], plants: [] };
  }

  function draw(cell: Cell) {
    const drawn = drawCell(cell, palette);
    if (drawn) drawnCells.push(drawn);
  }

  function removeLoose({ node, parent }: LooseNode) {
    drawnCells = drawnCells.filter((cell) => cell.parent !== parent);
    turning = turning.filter((mover) => mover.parent !== parent);
    const body = bodies.findIndex(({ id }) => id === node.id);
    if (body >= 0) bodies.splice(body, 1);
    discard(parent);
  }

  function discard(drawing: Object3D) {
    drawing.removeFromParent();
    drawing.traverse((mesh) => {
      if (!(mesh instanceof Mesh)) return;
      mesh.geometry.dispose();
      if (mesh.material !== palette.material && mesh.material !== outlineMaterial) disposeMaterial(mesh.material);
    });
  }

  function redraw(loose: LooseNode) {
    removeLoose(loose);
    const { piece, node } = loose;
    const cell = looseCell(piece);
    loose.parent = cell.parent;
    void addItem(cell, dress(node));
    draw(cell);
  }

  function addHalo({ id, nodes }: PieceSheet) {
    const lamps = nodes.filter((node) => isLamp(dress(node)));
    if (lamps.length === 0) return;
    const halo = createLampHalos(lamps);
    halos.push(halo);
    pieceRoots.get(id)!.add(halo);
  }

  function addFoam(piece: PieceSheet) {
    const foam = createFoam(piece, palette);
    if (!foam) return;
    foams.push(foam);
    pieceRoots.get(piece.id)!.add(foam.mesh);
  }

  async function addSign(parent: Group, { geometry, sign }: Part) {
    const map = await createSignTexture(sign!);
    if (signal.aborted || !parent.parent) map.dispose();
    else parent.add(new Mesh(geometry, new MeshBasicMaterial({ map, transparent: true })));
  }

  function moverOf({ shape, variant }: Item): Mover | undefined {
    const mover = variant === HIDDEN ? undefined : MOVERS[shape];
    return mover?.variant === undefined || mover.variant === variant ? mover : undefined;
  }

  async function addItem(cell: Cell, item: Item) {
    const { parent } = cell;
    const mover = moverOf(item);
    const parts = placeParts(buildItem(mover ? { ...item, variant: mover.still } : item), itemMatrix(item));
    if (parts.length === 0) return;
    const order = plantOrder.get(item.id);
    const baked = { id: item.id, at: { x: item.x, z: item.z }, ...bakeParts(parts) };
    if (order === undefined) cell.scenery.push(baked);
    else cell.plants.push({ ...baked, order });
    if (touchable.has(item.id) || isVisitedShape(item.shape)) {
      const touch = item.shape === 'fishing-rod' ? boxAround(baked.fill) : baked.fill;
      bodies.push(createBody(item.id, touch, parent.matrixWorld));
    }
    if (mover) addMover(parent, item, mover);
    for (const part of parts) if (part.sign) await addSign(parent, part);
  }

  function addMover(parent: Group, item: Item, { moving, pivot: [x, y, z], turn, isNightOnly }: Mover) {
    const { fill, outline } = bakeParts(placeParts(buildItem({ ...item, variant: moving }), placement([-x, -y, -z])));
    const holder = new Group();
    holder.applyMatrix4(itemMatrix(item));
    const pivot = new Group();
    pivot.position.set(x, y, z);
    addFill(pivot, fill, palette);
    if (outline.hasAttribute('position')) addOutline(pivot, outline);
    parent.add(holder.add(pivot));
    turning.push({ parent, pivot, turn, isNightOnly });
  }

  for (const piece of pieces) {
    const pieceRoot = new Group();
    pieceRoot.position.set(piece.anchor.x, 0, piece.anchor.z);
    pieceRoot.rotation.y = (piece.anchor.angle * Math.PI) / 180;
    pieceRoot.updateMatrixWorld();
    pieceRoots.set(piece.id, pieceRoot);
    root.add(pieceRoot);

    const places = Object.values(catalog.places).filter(({ at, variant }) => at.area === piece.id && variant !== HIDDEN);
    const groundParts: ReturnType<typeof bakeParts>[] = [];
    ground.push(
      ...groundWork(piece, places).map((work) => () => void groundParts.push(bakeParts(work()))),
      () => {
        const outline = mergeGeometries(withVertices(groundParts.map((baked) => baked.outline)));
        const drawings = [
          addFill(pieceRoot, mergeGeometries(withVertices(groundParts.map(({ fill }) => fill))), palette),
          addOutline(pieceRoot, isRolledAtFirst(piece) ? openJoint(outline) : outline),
        ];
        grounds.push(...drawings.map(({ geometry }) => geometry));
        addHalo(piece);
        addFoam(piece);
      },
    );
    buildings.push(
      ...places.map((place) => {
        const { id, name, shape, variant, at } = place;
        const cell = cellAt(piece, at);
        return () => addItem(cell, { id, shape, variant, label: name, x: at.x, z: at.z, angle: -pieceRoot.rotation.y });
      }),
    );
    for (const node of piece.nodes) {
      const cell = changeable.has(node.id) ? looseCell(piece) : cellAt(piece, node);
      if (changeable.has(node.id)) {
        looseNodes.push({ piece, node, parent: cell.parent });
        cells.set(node.id, cell);
      }
      const group = plantOrder.has(node.id) ? plants : BUILDINGS.includes(node.shape) ? buildings : objects;
      const dressed = dress(node);
      group.push(() => addItem(cell, dressed));
    }
  }

  const merges = [...cells.values()].map((cell) => () => draw(cell));

  return {
    root,
    bodies,
    pieces,
    groups: [ground, buildings, plants, objects, merges],
    pieceRoot: (id) => pieceRoots.get(id)!,
    applyLook(next) {
      const before = variants;
      variants = next.variants;
      palette.apply(next.palette, next.glow);
      const changed = looseNodes.filter(({ node: { id } }) => before[id] !== variants[id]);
      changed.forEach(redraw);
      if (changed.some(({ node: { shape } }) => shape === 'street-lamp' || shape === 'lantern')) {
        halos.splice(0).forEach(discard);
        pieces.forEach(addHalo);
      }
      const isNight = next.glow.lamp > 0;
      for (const halo of halos) halo.visible = isNight;
      for (const { pivot, isNightOnly } of turning) pivot.visible = isNight || !isNightOnly;
      return changed.length > 0;
    },
    animate(seconds) {
      for (const { pivot, turn } of turning) turn(pivot, seconds);
      for (const foam of foams) foam.animate(seconds);
    },
    showPlants(quality) {
      for (const { fill, outline, stops, plantCount } of drawnCells) {
        const count = shownPlants(plantCount, quality);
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
    reveal(pop) {
      const contents = drawnCells.flatMap((cell) => cell.contents);
      const { setFront, setRise } = createReveal(grounds, contents, pop);
      const moving = new Set([...grounds, ...contents.map(({ geometry }) => geometry)]);
      const extras: Mesh[] = [];
      root.traverse((node) => {
        if (node instanceof Mesh && !moving.has(node.geometry)) extras.push(node);
      });
      const showExtras = (rise: number) => extras.forEach(({ scale }) => scale.setScalar(rise < POP_LENGTH ? 0 : 1));
      showExtras(0);
      return {
        setFront,
        setRise(rise) {
          setRise(rise);
          showExtras(rise);
        },
      };
    },
  };
}
