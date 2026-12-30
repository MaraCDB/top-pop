import { BoxGeometry, Group, Mesh } from 'three';
import { distanceBetween } from '../core/geometry';
import type { Catalog, Look, Point } from '../core/sheets';
import type { Actor } from '../core/spots';
import { createFigure, GROUND_HEIGHT } from './avatar';
import { bakeParts } from './bake';
import { placement } from './kit';
import { outlineMaterial, type Palette } from './palette';
import { createBody, type Body } from './pick';
import { shapes } from './shapes';
import { disposeMaterial } from './stage';

export interface PlacedActor extends Actor {
  point: Point;
  height?: number;
}

export interface Cast {
  root: Group;
  readonly bodies: Body[];
  show(actors: PlacedActor[], scale: number): boolean;
}

interface Member {
  actor: Actor;
  point: Point;
  floor: number;
  scale: number;
  drawing: Group;
  body: Body;
}

const PERSON_TOUCH = { width: 1.5, height: 3.4 };
const OBJECT_TOUCH = { width: 1.8, height: 1.8 };

/**
 * Prepares the residents who are around and the objects to find, each drawn standing still with few meshes. `show` draws the given ones and takes away the others; it tells whether anything has changed.
 */
export function createCast(catalog: Catalog, palette: Palette, crown: Look['crown']): Cast {
  const root = new Group();
  let members: Member[] = [];

  function drawObject(shape: NonNullable<Actor['shape']>): Group {
    const { fill, outline } = bakeParts(shapes[shape]({ crown }));
    const mesh = new Mesh(fill, palette.material);
    mesh.castShadow = mesh.receiveShadow = true;
    return new Group().add(mesh, new Mesh(outline, outlineMaterial));
  }

  function addMember({ point, height: floor = 0, ...actor }: PlacedActor, scale: number): Member {
    const drawing = actor.shape ? drawObject(actor.shape) : createFigure(catalog.residents[actor.id].look);
    drawing.position.set(point.x, GROUND_HEIGHT + floor, point.z);
    drawing.scale.setScalar(scale);
    if (actor.isTurned) drawing.rotation.y = Math.PI;
    root.add(drawing);
    const { width, height } = actor.shape ? OBJECT_TOUCH : PERSON_TOUCH;
    const touch = new BoxGeometry(width, height, width).translate(0, height / 2, 0);
    const matrix = placement([point.x, GROUND_HEIGHT + floor, point.z], [0, 0, 0], [scale, scale, scale]);
    return { actor, point, floor, scale, drawing, body: createBody(actor.id, touch, matrix) };
  }

  function removeMember({ drawing }: Member): void {
    drawing.removeFromParent();
    for (const child of drawing.children) {
      if (!(child instanceof Mesh)) continue;
      child.geometry.dispose();
      if (child.material !== palette.material && child.material !== outlineMaterial) disposeMaterial(child.material);
    }
  }

  return {
    root,
    get bodies() {
      return members.map(({ body }) => body);
    },
    show(actors, scale) {
      const isMember = (member: Member, actor: PlacedActor) =>
        member.scale === scale &&
        member.floor === (actor.height ?? 0) &&
        member.actor.kind === actor.kind &&
        member.actor.id === actor.id &&
        member.actor.shape === actor.shape &&
        member.actor.isTurned === actor.isTurned &&
        distanceBetween(member.point, actor.point) === 0;
      const kept = members.filter((member) => actors.some((actor) => isMember(member, actor)));
      const added = actors.filter((actor) => !members.some((member) => isMember(member, actor)));
      const hasChanged = kept.length < members.length || added.length > 0;
      members.filter((member) => !kept.includes(member)).forEach(removeMember);
      members = [...kept, ...added.map((actor) => addMember(actor, scale))];
      return hasChanged;
    },
  };
}
