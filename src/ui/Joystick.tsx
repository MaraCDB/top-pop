import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { onPageLeft } from '../app/device';
import { readJoystick } from '../core/joystick';
import type { Point } from '../core/sheets';

type FingerEvent = PointerEvent & { currentTarget: HTMLDivElement };

const CENTRE: Point = { x: 0, z: 0 };

/**
 * The joystick under the right thumb: it follows one finger, also outside its edge, and gives its direction to `onSteer`, or null when the finger is near the centre or gone.
 */
export function Joystick({ label, onSteer }: { label: string; onSteer: (direction: Point | null) => void }) {
  const [knob, setKnob] = useState(CENTRE);
  const finger = useRef<number | null>(null);
  const steer = useRef(onSteer);
  steer.current = onSteer;

  function release(): void {
    if (finger.current === null) return;
    finger.current = null;
    setKnob(CENTRE);
    steer.current(null);
  }

  function follow({ currentTarget, clientX, clientY }: FingerEvent): void {
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    const reading = readJoystick({ x: clientX - left - width / 2, z: clientY - top - height / 2 }, width / 2);
    setKnob(reading.knob);
    steer.current(reading.direction);
  }

  function take(event: FingerEvent): void {
    if (finger.current !== null || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    finger.current = event.pointerId;
    follow(event);
  }

  const onlyFinger = (handler: (event: FingerEvent) => void) => (event: FingerEvent) => {
    if (event.pointerId === finger.current) handler(event);
  };

  useLayoutEffect(() => {
    const stopWatchingPage = onPageLeft(release);
    return () => {
      stopWatchingPage();
      release();
    };
  }, []);

  return (
    <div
      class="joystick"
      role="group"
      aria-label={label}
      onPointerDown={take}
      onPointerMove={onlyFinger(follow)}
      onPointerUp={onlyFinger(release)}
      onPointerCancel={onlyFinger(release)}
      onLostPointerCapture={onlyFinger(release)}
    >
      <div class="knob" style={{ transform: `translate(${knob.x}px, ${knob.z}px)` }} />
    </div>
  );
}
