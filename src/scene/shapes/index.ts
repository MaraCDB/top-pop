import { SHAPE_NAMES } from '../../core/names';
import type { ShapeName } from '../../core/sheets';
import type { ShapeBuilder } from '../kit';
import { friendHouse, house, tower } from './buildings';
import { bush, flower, hill, pine, pond, tree } from './nature';
import { basketballCourt, noticeBoard, roll, windmill } from './props';
import { bench, car, fence, roundaboutStar, streetLamp } from './street';
import { lunchBasket, television, videotape } from './toys';

export type { Part, ShapeBuilder } from '../kit';

const builders: Record<ShapeName, ShapeBuilder> = {
  tree,
  pine,
  bush,
  flower,
  hill,
  fence,
  house,
  'friend-house': friendHouse,
  car,
  windmill,
  'roundabout-star': roundaboutStar,
  pond,
  'basketball-court': basketballCourt,
  'street-lamp': streetLamp,
  bench,
  'notice-board': noticeBoard,
  roll,
  television,
  'lunch-basket': lunchBasket,
  videotape,
  tower,
};

const hideable =
  (build: ShapeBuilder): ShapeBuilder =>
  (options) =>
    options.variant === 'hidden' ? [] : build(options);

/**
 * Builds the parts of every shape around the centre of its base, resting on y = 0 and facing +z; the variant `hidden` gives no parts.
 */
export const shapes = Object.fromEntries(SHAPE_NAMES.map((name) => [name, hideable(builders[name])])) as Record<ShapeName, ShapeBuilder>;
