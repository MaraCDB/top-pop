import { SHAPE_NAMES } from '../../core/names';
import type { ShapeName } from '../../core/sheets';
import type { ShapeBuilder } from '../kit';
import { beachBall, beachTowel, beachUmbrella, boat, deckChair, pier, sandCastle, shell } from './beach';
import { friendHouse, house, tower } from './buildings';
import { cinemaChairs, extensionLead, projector, screen } from './cinema';
import { fishingRod, fishingShop } from './fishing';
import { flowerBench, flowerBuckets, flowerShelf, leafyPlant, wateringCan } from './flower-shop';
import { desk, houseDoor, pictureFrame, staircase, stairsDown, tvSet, wardrobe } from './home';
import { bush, flower, hill, pine, pond, tree } from './nature';
import { blackboard, fountain, freezer, kiosk } from './park';
import { cityPoster, directorsChair, flavourPoster, iceCreamLamp, leafRug, miniKiosk, smallLantern, tapeStack, towerModel } from './prizes';
import { basketballCourt, buntingBox, carPark, noticeBoard, purpleJar, purpleSpoon, roll, square, windmill } from './props';
import { bench, car, fence, roundaboutStar, streetLamp } from './street';
import { lunchBasket, television, videotape } from './toys';
import { cinemaCorner, photoWall, shopCounter, tapePiece, tapePieceHanging, tapeShelf, videoRecorder } from './video-shop';
import { battery, emptyCase, lampSwitch, lantern, lanternGlass, lanternHandle, parrot, signpost, telescope, towerLamp, trace } from './wood';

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
  square,
  'car-park': carPark,
  'street-lamp': streetLamp,
  bench,
  'notice-board': noticeBoard,
  roll,
  television,
  'lunch-basket': lunchBasket,
  videotape,
  tower,
  kiosk,
  freezer,
  fountain,
  blackboard,
  wardrobe,
  'tv-set': tvSet,
  'house-door': houseDoor,
  staircase,
  'stairs-down': stairsDown,
  'purple-jar': purpleJar,
  'purple-spoon': purpleSpoon,
  'bunting-box': buntingBox,
  'ice-cream-lamp': iceCreamLamp,
  'flavour-poster': flavourPoster,
  'mini-kiosk': miniKiosk,
  'tape-shelf': tapeShelf,
  'shop-counter': shopCounter,
  'video-recorder': videoRecorder,
  'cinema-corner': cinemaCorner,
  'photo-wall': photoWall,
  'tape-piece': tapePiece,
  'tape-piece-hanging': tapePieceHanging,
  'tape-stack': tapeStack,
  'city-poster': cityPoster,
  lantern,
  'tower-lamp': towerLamp,
  'lamp-switch': lampSwitch,
  telescope,
  trace,
  signpost,
  'lantern-glass': lanternGlass,
  'lantern-handle': lanternHandle,
  battery,
  parrot,
  'empty-case': emptyCase,
  'leaf-rug': leafRug,
  'small-lantern': smallLantern,
  'tower-model': towerModel,
  'flower-bench': flowerBench,
  'flower-shelf': flowerShelf,
  'flower-buckets': flowerBuckets,
  'watering-can': wateringCan,
  'leafy-plant': leafyPlant,
  pier,
  boat,
  'beach-umbrella': beachUmbrella,
  'beach-towel': beachTowel,
  'deck-chair': deckChair,
  'sand-castle': sandCastle,
  'beach-ball': beachBall,
  shell,
  'fishing-rod': fishingRod,
  'fishing-shop': fishingShop,
  screen,
  projector,
  'cinema-chairs': cinemaChairs,
  'extension-lead': extensionLead,
  'directors-chair': directorsChair,
  'picture-frame': pictureFrame,
  desk,
};

const hideable =
  (build: ShapeBuilder): ShapeBuilder =>
  (options) =>
    options.variant === 'hidden' ? [] : build(options);

/**
 * Builds the parts of every shape around the centre of its base, resting on y = 0 (what hangs on a wall stays above it) and facing +z; the variant `hidden` gives no parts.
 */
export const shapes = Object.fromEntries(SHAPE_NAMES.map((name) => [name, hideable(builders[name])])) as Record<ShapeName, ShapeBuilder>;
