import { fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Joystick } from './Joystick';

const LEFT = 16;
const TOP = 700;
const RADIUS = 56;

describe('Joystick', () => {
  const onSteer = vi.fn();
  const setPointerCapture = vi.fn();
  let base: HTMLElement;
  let unmount: () => void;

  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(HTMLElement.prototype, { setPointerCapture });
    ({ unmount } = render(<Joystick label="Joystick" onSteer={onSteer} />));
    base = screen.getByRole('group', { name: 'Joystick' });
    vi.spyOn(base, 'getBoundingClientRect').mockReturnValue(new DOMRect(LEFT, TOP, RADIUS * 2, RADIUS * 2));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture');
  });

  const finger = (x: number, z: number, pointerId = 1) => ({ pointerId, clientX: LEFT + RADIUS + x, clientY: TOP + RADIUS + z });
  const knob = () => (base.firstElementChild as HTMLElement).style.transform;

  it('steers towards the finger, also outside its edge, where the knob stays on the edge', () => {
    fireEvent.pointerDown(base, finger(0, 30));
    expect(setPointerCapture).toHaveBeenCalledWith(1);
    expect(onSteer).toHaveBeenLastCalledWith({ x: 0, z: 1 });

    fireEvent.pointerMove(base, finger(200, 0));
    expect(onSteer).toHaveBeenLastCalledWith({ x: 1, z: 0 });
    expect(knob()).toBe(`translate(${RADIUS}px, 0px)`);
  });

  it('does not steer near the centre', () => {
    fireEvent.pointerDown(base, finger(10, 0));
    expect(onSteer).toHaveBeenLastCalledWith(null);
  });

  it('ignores a second finger', () => {
    fireEvent.pointerDown(base, finger(40, 0));
    onSteer.mockClear();

    fireEvent.pointerDown(base, finger(0, 40, 2));
    fireEvent.pointerMove(base, finger(0, -40, 2));
    fireEvent.pointerUp(base, finger(0, -40, 2));
    fireEvent.pointerCancel(base, finger(0, -40, 2));

    expect(onSteer).not.toHaveBeenCalled();
    fireEvent.pointerMove(base, finger(-40, 0));
    expect(onSteer).toHaveBeenLastCalledWith({ x: -1, z: 0 });
  });

  it.each<[string, () => void]>([
    ['the finger is lifted', () => fireEvent.pointerUp(base, finger(40, 0))],
    ['the browser takes the finger', () => fireEvent.pointerCancel(base, finger(40, 0))],
    ['the capture is lost', () => fireEvent.lostPointerCapture(base, finger(40, 0))],
    ['the window loses the focus', () => window.dispatchEvent(new Event('blur'))],
    [
      'the page goes to the background',
      () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        document.dispatchEvent(new Event('visibilitychange'));
      },
    ],
    ['it is removed from the page', () => unmount()],
  ])('stops when %s', (_, leave) => {
    fireEvent.pointerDown(base, finger(40, 0));
    onSteer.mockClear();

    leave();

    expect(onSteer.mock.calls).toEqual([[null]]);
    fireEvent.pointerMove(base, finger(0, 40));
    expect(onSteer).toHaveBeenCalledOnce();
  });

  it('brings the knob back to the centre and takes the next finger', () => {
    fireEvent.pointerDown(base, finger(40, 0));
    fireEvent.pointerUp(base, finger(40, 0));
    expect(knob()).toBe('translate(0px, 0px)');

    fireEvent.pointerDown(base, finger(0, -40, 7));
    expect(onSteer).toHaveBeenLastCalledWith({ x: 0, z: -1 });
  });
});
