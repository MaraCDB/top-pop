import { BoxGeometry, ConeGeometry, Matrix4, PerspectiveCamera, Ray, Vector3 } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBody, distanceTo, findGround, findTarget, listenForTaps, rayThrough, type TapTarget } from './pick';

const SIZE = { width: 200, height: 100 };
const camera = new PerspectiveCamera(40, 2, 0.1, 100);
camera.position.set(0, 10, 10);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();
const middle = rayThrough(camera, { left: 100, top: 50 }, SIZE);

const targetAt = (id: string, z: number): TapTarget => ({
  target: { kind: 'place', id },
  mesh: createBody(id, new BoxGeometry(2, 2, 2), new Matrix4().makeTranslation(0, 1, z)).mesh,
  front: { area: 'town', x: 0, z: z + 2 },
});

describe('the ray of a tap', () => {
  it('meets the ground under the finger, and nothing in the sky', () => {
    expect(findGround(middle)).toEqual({ x: expect.closeTo(0), z: expect.closeTo(0) });
    expect(findGround(rayThrough(camera, { left: 150, top: 50 }, SIZE))!.x).toBeGreaterThan(1);
    const level = new PerspectiveCamera(40, 2, 0.1, 100);
    level.position.y = 1;
    level.updateMatrixWorld();
    expect(findGround(rayThrough(level, { left: 100, top: 10 }, SIZE))).toBeNull();
    expect(findGround(middle, 5)).toEqual({ x: expect.closeTo(0), z: expect.closeTo(5) });
  });

  it('chooses the building nearest to the camera, and none outside them', () => {
    const [near, far] = [targetAt('near', 1), targetAt('far', -1)];

    expect(findTarget(middle, [far, near])).toBe(near);
    expect(findTarget(rayThrough(camera, { left: 5, top: 50 }, SIZE), [far, near])).toBeNull();
  });

  it('passes beside a sloping roof, through the empty corner of the box around it', () => {
    const roof = { ...targetAt('roof', 0), mesh: createBody('roof', new ConeGeometry(2, 4, 4), new Matrix4().makeTranslation(0, 2, 0)).mesh };
    const towards = (x: number, y: number) => new Ray(new Vector3(x, y, 10), new Vector3(0, 0, -1));

    expect(findTarget(towards(1.8, 3.8), [roof])).toBeNull();
    expect(findTarget(towards(0.1, 2), [roof])).toBe(roof);
    expect(distanceTo(towards(1.8, 3.8), roof.mesh)).toBeNull();
  });
});

describe('listenForTaps', () => {
  const element = document.createElement('canvas');
  const onTap = vi.fn();
  let stop = () => {};

  function start() {
    stop = listenForTaps(element, onTap);
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 50, 200, 100));
  }
  const send = (type: string, clientX: number, clientY: number, { pointerId = 1, button = 0 } = {}) =>
    element.dispatchEvent(Object.assign(new MouseEvent(type, { clientX, clientY, button }), { pointerId }));

  afterEach(() => {
    stop();
    onTap.mockClear();
    vi.restoreAllMocks();
  });

  it('gives the point inside the element, even after a small tremble', () => {
    start();
    send('pointerdown', 150, 80);
    send('pointermove', 154, 83);
    send('pointerup', 156, 88);

    expect(onTap.mock.calls).toEqual([[{ left: 56, top: 38 }]]);
  });

  it('ignores a drag that comes back, a cancelled touch and the other mouse buttons', () => {
    start();
    send('pointerdown', 150, 80);
    send('pointermove', 161, 80);
    send('pointermove', 150, 80);
    send('pointerup', 150, 80);
    send('pointerdown', 150, 80);
    send('pointercancel', 150, 80);
    send('pointerup', 150, 80);
    send('pointerdown', 150, 80, { button: 2 });
    send('pointerup', 150, 80, { button: 2 });

    expect(onTap).not.toHaveBeenCalled();
  });

  it('takes the tap of a second finger while the first one is dragging', () => {
    start();
    send('pointerdown', 110, 140, { pointerId: 1 });
    send('pointermove', 180, 140, { pointerId: 1 });
    send('pointerdown', 250, 60, { pointerId: 2 });
    send('pointerup', 250, 60, { pointerId: 2 });
    send('pointerup', 180, 140, { pointerId: 1 });

    expect(onTap.mock.calls).toEqual([[{ left: 150, top: 10 }]]);
  });

  it('stops listening', () => {
    start();
    stop();
    send('pointerdown', 150, 80);
    send('pointerup', 150, 80);

    expect(onTap).not.toHaveBeenCalled();
  });
});
