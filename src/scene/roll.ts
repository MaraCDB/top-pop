import { Group, Mesh } from 'three';
import type { PieceSheet } from '../core/sheets';
import { bakeParts } from './bake';
import { placement, placeParts } from './kit';
import { outlineMaterial, type Palette } from './palette';
import { createBody, type Body } from './pick';
import { shapes } from './shapes';
import { ROLL_CENTRE, ROLL_RADIUS } from './shapes/props';

export type RollStatus = 'locked' | 'ready' | 'plain';

export interface RollPose {
  front: number;
  radius: number;
  turn: number;
  rise: number;
}

export interface Roll {
  root: Group;
  body: Body;
  setStatus(status: RollStatus): void;
  animate(seconds: number): void;
  untie(share: number): void;
  setPose(pose: RollPose): void;
  dispose(): void;
}

const ROLLING_SHARE = 0.75;
const LOST_RADIUS = 0.7;
export const LAST_POP = 0.65;
const OVERLAP = 0.6;
const VANISHING_SHARE = 0.4;
const SWAY = 0.16;
const SWAYS_PER_SECOND = 0.7;
const BREATH = 0.03;

const easeInOut = (share: number) => share * share * (3 - 2 * share);

/**
 * Returns how a piece looks at a moment of its unrolling, from 0 to 1: how far the carpet reaches along its length, how thick the roll still is, how much it has turned without sliding and how far its contents have come up.
 */
export function rollPose(progress: number, length: number): RollPose {
  const rolled = easeInOut(Math.min(1, progress / ROLLING_SHARE));
  return {
    front: length * rolled,
    radius: ROLL_RADIUS * (1 - LOST_RADIUS * rolled),
    turn: (length / (LOST_RADIUS * ROLL_RADIUS)) * Math.log(1 / (1 - LOST_RADIUS * rolled)),
    rise: Math.max(0, (progress - ROLLING_SHARE) / (1 - ROLLING_SHARE)),
  };
}

/**
 * Returns when each of the things that come up one after another starts, as shares of the time they have together: the first at once, the last early enough to end in time.
 */
export function popTimes(count: number): number[] {
  return Array.from({ length: count }, (_, index) => (index / count) * LAST_POP);
}

/**
 * Creates the rolled up carpet of a piece, at its anchor. A locked one has a padlock, which faces the camera on every side of the city; the ribbon of a ready one moves with `animate`; a plain one has neither.
 * `untie` takes the ribbon away, from 0 to 1; `setPose` rolls the carpet and makes the roll vanish while the contents come up.
 */
export function createRoll({ id, anchor }: Pick<PieceSheet, 'id' | 'anchor'>, palette: Palette, status: RollStatus): Roll {
  const root = new Group();
  root.position.set(anchor.x, 0, anchor.z);
  root.rotation.y = (anchor.angle * Math.PI) / 180;
  const axis = new Group();
  const ribbon = new Group();
  root.add(axis.add(ribbon));
  let shown: RollStatus | null = null;

  const partsOf = (variant: string) => {
    const turn = variant === 'lock' ? -root.rotation.y : 0;
    return placeParts(shapes.roll({ variant, crown: 'green' }), placement([0, -ROLL_CENTRE, 0], [0, turn, 0]));
  };

  function draw(parent: Group, variants: string[]) {
    const { fill, outline } = bakeParts(variants.flatMap(partsOf));
    const mesh = new Mesh(fill, palette.material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh, new Mesh(outline, outlineMaterial));
  }

  function erase() {
    for (const parent of [axis, ribbon]) {
      for (const mesh of parent.children.filter((child) => child instanceof Mesh)) {
        mesh.geometry.dispose();
        mesh.removeFromParent();
      }
    }
  }

  function setStatus(next: RollStatus) {
    if (next === shown) return;
    shown = next;
    erase();
    draw(axis, next === 'locked' ? ['carpet', 'ribbon', 'lock'] : ['carpet']);
    if (next === 'ready') draw(ribbon, ['ribbon']);
  }

  function setPose({ front, radius, turn, rise }: RollPose) {
    const left = Math.max(0, 1 - rise / VANISHING_SHARE);
    const size = (radius / ROLL_RADIUS) * left;
    axis.visible = left > 0;
    axis.position.set(front + radius * OVERLAP, radius - ROLL_RADIUS + ROLL_CENTRE, 0);
    axis.rotation.z = -turn;
    axis.scale.set(size, size, 1);
  }

  setStatus(status);
  setPose(rollPose(0, 0));
  root.updateMatrixWorld();

  return {
    root,
    body: createBody(id, bakeParts((status === 'plain' ? ['carpet'] : ['carpet', 'lock']).flatMap(partsOf)).fill, axis.matrixWorld),
    setStatus,
    animate(seconds) {
      const beat = seconds * SWAYS_PER_SECOND * Math.PI * 2;
      const breath = 1 + BREATH * (1 + Math.sin(beat * 2));
      ribbon.rotation.z = Math.sin(beat) * SWAY;
      ribbon.scale.set(breath, breath, 1);
    },
    untie(share) {
      ribbon.visible = share < 1;
      ribbon.scale.set(1 + share * 0.5, 1 + share * 0.5, Math.max(0.001, 1 - share));
    },
    setPose,
    dispose() {
      erase();
      root.removeFromParent();
    },
  };
}
