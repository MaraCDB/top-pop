import type { Crown, LightLook, Point, SlotName } from '../core/sheets';
import type { Part } from './kit';
import type { LookoutPiece } from './lookout';

/**
 * How the inside of a place is drawn: the colours of its toy case and the parts that dress it. `facade` is drawn for a room of the usual size and grows with it, `handle` starts from the top of the case; `backstage` stays in the case, behind the facade, while `scenery` rises with the furniture and can show the pieces of the city as they are now; `lamps` are the points of the floor that take light at night, when `nightLight` takes the place of the light of the city.
 */
export interface ToyStyle {
  shell: SlotName;
  front: SlotName;
  floor: SlotName;
  backdrop: SlotName;
  radius: number;
  facade: () => Part[];
  handle: () => Part[];
  backstage: () => Part[];
  scenery: (crown: Crown, isNight: boolean, pieces: LookoutPiece[]) => Part[];
  lamps: Point[];
  nightLight: Partial<LightLook>;
}

/**
 * The light of a room whose lamps make the night warmer.
 */
export const WARM_NIGHT_LIGHT: Partial<LightLook> = { hemisphere: 1.15, sun: 0.95, sunColor: '#ffc98a' };

/**
 * How much higher than the room its balcony is.
 */
export const BALCONY_HEIGHT = 5;
