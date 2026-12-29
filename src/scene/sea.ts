import { BufferAttribute, BufferGeometry, Mesh, type Vector2 } from 'three';
import type { PieceSheet, SlotName } from '../core/sheets';
import { bakeParts } from './bake';
import { HEIGHTS, waterOutlines } from './ground';
import { part, type Triple } from './kit';
import type { Palette } from './palette';
import type { Finale } from './unroll-show';

export interface Foam {
  mesh: Mesh;
  animate(seconds: number): void;
}

interface Field {
  shore: number;
  low: number;
  high: number;
}

type Row = { slot: SlotName; normal: Triple; from: number; to: number };

const FIELD_DEPTH = 6;
const FIELD_MARGIN = 0.2;
const SAMPLES = 20;

const BANDS = 3;
const BAND_SECONDS = 9;
const BAND_DELAY = 0.16;
const BAND_SPACING = 1.75;
const BAND_TRAVEL = 1.2;
const BAND_WIDTHS = [0.5, 0.36, 0.24];
const BAND_GAP = 0.3;
const RIPPLE = { size: 0.16, turns: 0.85 };

const WAVE_START = 5;
const WAVE_HEIGHT = 1.5;
const WAVE_TURN = 0.6;
const WAVE_RETREAT = 0.5;
const WAVE_FRONT = 0.25;
const WAVE_ROWS: Row[] = [
  { slot: 'water', normal: [0.5, 0.87, 0], from: 0, to: 1 },
  { slot: 'blue', normal: [0.3, 0.95, 0], from: 1, to: 2 },
  { slot: 'white', normal: [0, 1, 0], from: 2, to: 3 },
  { slot: 'white', normal: [-0.7, 0.7, 0], from: 3, to: 4 },
];
const WAVE_PROFILE = [
  { back: 2.6, height: 0 },
  { back: 1.5, height: 0.6 },
  { back: 0.75, height: 1 },
  { back: 0.2, height: 0.85 },
  { back: 0, height: 0 },
];

const easeInOut = (share: number) => share * share * (3 - 2 * share);

/**
 * Returns where each band of foam is, as a share from 0 to 1 of its way to the shore. The bands go to the shore and back slowly, one a little after the other.
 */
export function foamBands(time: number, count: number): number[] {
  return Array.from({ length: count }, (_, index) => 0.5 - Math.cos((time / BAND_SECONDS - index * BAND_DELAY) * Math.PI * 2) / 2);
}

function spanAt(outline: Vector2[], x: number): { low: number; high: number } {
  const crossings = outline.flatMap((point, index) => {
    const previous = outline.at(index - 1)!;
    return previous.x <= x === point.x <= x ? [] : [-previous.y - ((point.y - previous.y) * (x - previous.x)) / (point.x - previous.x)];
  });
  return { low: Math.min(...crossings), high: Math.max(...crossings) };
}

function foamFields(piece: Pick<PieceSheet, 'outline' | 'water'>): Field[] {
  return waterOutlines(piece).flatMap((outline) => {
    const [shore, end] = [Math.min, Math.max].map((choose) => choose(...outline.map(({ x }) => x)));
    if (end - shore < FIELD_DEPTH) return [];
    const spans = Array.from({ length: FIELD_DEPTH + 1 }, (_, index) => spanAt(outline, shore + Math.max(0.01, index - 0.01)));
    return { shore, low: Math.max(...spans.map(({ low }) => low)) + FIELD_MARGIN, high: Math.min(...spans.map(({ high }) => high)) - FIELD_MARGIN };
  });
}

function stripMesh(rows: Pick<Row, 'slot' | 'normal'>[], palette: Palette): Mesh {
  const vertices = SAMPLES * 6;
  const strips = rows.map(({ slot, normal }) => {
    const geometry = new BufferGeometry()
      .setAttribute('position', new BufferAttribute(new Float32Array(vertices * 3), 3))
      .setAttribute('normal', new BufferAttribute(Float32Array.from({ length: vertices * 3 }, (_, index) => normal[index % 3]), 3));
    return part(geometry, slot, [0, 0, 0], { flat: true });
  });
  const mesh = new Mesh(bakeParts(strips).fill, palette.material);
  mesh.frustumCulled = false;
  return mesh;
}

type Edge = (share: number, z: number) => { x: number; y: number };

function writeStrip({ geometry }: Mesh, strip: number, { low, high }: Field, near: Edge, far: Edge): void {
  const positions = geometry.getAttribute('position');
  const start = strip * SAMPLES * 6;
  const cornersAt = (sample: number) => {
    const share = sample / SAMPLES;
    const z = low + (high - low) * share;
    return [near(share, z), far(share, z)].map(({ x, y }): Triple => [x, y, z]);
  };
  let [nearCorner, farCorner] = cornersAt(0);
  for (let sample = 0; sample < SAMPLES; sample += 1) {
    const [nextNear, nextFar] = cornersAt(sample + 1);
    [nearCorner, nextNear, farCorner, nextNear, nextFar, farCorner].forEach((corner, index) => positions.setXYZ(start + sample * 6 + index, ...corner));
    [nearCorner, farCorner] = [nextNear, nextFar];
  }
  positions.needsUpdate = true;
}

const taper = (share: number) => Math.sqrt(Math.max(0, 1 - (2 * share - 1) ** 4));
const ripple = (z: number, band: number) => Math.sin(z * RIPPLE.turns + band * 2) * RIPPLE.size;

/**
 * Creates the foam near the shore of a piece, in its coordinates: wavy flat bands over the water, all in one drawing, which move with `animate`. It is null for a piece without water.
 */
export function createFoam(piece: Pick<PieceSheet, 'outline' | 'water'>, palette: Palette): Foam | null {
  const fields = foamFields(piece);
  if (fields.length === 0) return null;
  const mesh = stripMesh(
    fields.flatMap(() => Array.from({ length: BANDS }, () => ({ slot: 'white', normal: [0, 1, 0] }))),
    palette,
  );
  mesh.receiveShadow = true;

  function animate(seconds: number) {
    const bands = foamBands(seconds, BANDS);
    fields.forEach((field, side) =>
      bands.forEach((share, band) => {
        const middle = field.shore + BAND_GAP + band * BAND_SPACING + (1 - share) * BAND_TRAVEL + RIPPLE.size;
        const edge = (offset: number): Edge => (along, z) => ({ x: middle + ripple(z, band) + BAND_WIDTHS[band] * taper(along) * offset, y: HEIGHTS.foam });
        writeStrip(mesh, side * BANDS + band, field, edge(-0.5), edge(0.5));
      }),
    );
  }

  animate(0);
  return { mesh, animate };
}

/**
 * Creates the wave that ends the show of a piece with water, in the coordinates of the scene; `fly` goes from 0 to 1: the wave rises off the shore, breaks there once and draws back. It is out of sight at both ends.
 */
export function createWave(piece: Pick<PieceSheet, 'anchor' | 'outline' | 'water'>, palette: Palette): Finale {
  const fields = foamFields(piece);
  const mesh = stripMesh(fields.flatMap(() => WAVE_ROWS), palette);
  mesh.position.set(piece.anchor.x, 0, piece.anchor.z);
  mesh.rotation.y = (piece.anchor.angle * Math.PI) / 180;

  function fly(share: number) {
    const size = Math.min(1, share * 5, (1 - share) * 4);
    mesh.visible = size > 0;
    const way = share < WAVE_TURN ? easeInOut(share / WAVE_TURN) : 1 - WAVE_RETREAT * easeInOut((share - WAVE_TURN) / (1 - WAVE_TURN));
    const breaking = share < WAVE_TURN ? 1 - 0.75 * way ** 4 : 0.25;
    fields.forEach((field, side) =>
      WAVE_ROWS.forEach(({ from, to }, row) => {
        const edge = ({ back, height }: (typeof WAVE_PROFILE)[number]): Edge => (along, z) => ({
          x: field.shore + WAVE_FRONT + (1 - way) * WAVE_START * 0.6 + ripple(z, side) + back * size * taper(along),
          y: HEIGHTS.foam + 0.01 + height * WAVE_HEIGHT * breaking * size * taper(along),
        });
        writeStrip(mesh, side * WAVE_ROWS.length + row, field, edge(WAVE_PROFILE[to]), edge(WAVE_PROFILE[from]));
      }),
    );
  }

  fly(0);
  return {
    mesh,
    fly,
    dispose() {
      mesh.geometry.dispose();
      mesh.removeFromParent();
    },
  };
}
