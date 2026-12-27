import { MathUtils } from 'three';
import type { Flock } from './particles';
import type { Reveal } from './reveal';
import { rollPose, type Roll } from './roll';

export interface UnrollShow {
  readonly front: number;
  readonly hasContentsUp: boolean;
  readonly isOver: boolean;
  advance(seconds: number): boolean;
  finish(): void;
}

const UNTIE_SECONDS = 0.7;
const UNROLL_SECONDS = 3;
const FLIGHT_SECONDS = 2.6;
const SHADOW_SECONDS = 1 / 15;

/**
 * Plays the show of a piece already drawn: the ribbon comes off, the carpet unrolls along its `length`, the contents come up and the flock, if there is one, flies away.
 * `advance` tells whether the shadows must be drawn again; with `Infinity` the show goes straight to its end. `front` is how far the carpet reaches.
 * `finish` leaves the piece complete, at any moment of the show, and frees the roll and the flock.
 */
export function createUnrollShow(length: number, roll: Roll, reveal: Reveal, flock: Flock | null): UnrollShow {
  let time = 0;
  let shadowAge = 0;
  let pose = rollPose(0, length);
  let flight = flock ? 0 : 1;

  return {
    get front() {
      return pose.front;
    },
    get hasContentsUp() {
      return pose.rise === 1;
    },
    get isOver() {
      return pose.rise === 1 && flight === 1;
    },
    advance(seconds) {
      const wasMoving = pose.rise < 1;
      time += seconds;
      shadowAge += seconds;
      const rolling = time - UNTIE_SECONDS;
      pose = rollPose(MathUtils.clamp(rolling / UNROLL_SECONDS, 0, 1), length);
      roll.untie(Math.min(1, time / UNTIE_SECONDS));
      roll.setPose(pose);
      reveal.setFront(pose.rise > 0 ? Infinity : pose.front);
      reveal.setRise(pose.rise);
      if (flock) {
        flight = MathUtils.clamp((rolling - UNROLL_SECONDS) / FLIGHT_SECONDS, 0, 1);
        flock.fly(flight);
      }
      if (!wasMoving || (pose.rise < 1 && shadowAge < SHADOW_SECONDS)) return false;
      shadowAge = 0;
      return true;
    },
    finish() {
      reveal.setFront(Infinity);
      reveal.setRise(1);
      roll.dispose();
      flock?.dispose();
    },
  };
}
