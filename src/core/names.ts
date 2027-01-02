export const SHAPE_NAMES = [
  'tree',
  'pine',
  'bush',
  'flower',
  'hill',
  'fence',
  'house',
  'friend-house',
  'car',
  'windmill',
  'roundabout-star',
  'pond',
  'basketball-court',
  'square',
  'car-park',
  'street-lamp',
  'bench',
  'notice-board',
  'roll',
  'television',
  'lunch-basket',
  'videotape',
  'tower',
  'kiosk',
  'freezer',
  'fountain',
  'blackboard',
  'wardrobe',
  'tv-set',
  'house-door',
  'staircase',
  'stairs-down',
  'purple-jar',
  'purple-spoon',
  'bunting-box',
  'ice-cream-lamp',
  'flavour-poster',
  'mini-kiosk',
  'tape-shelf',
  'shop-counter',
  'video-recorder',
  'cinema-corner',
  'photo-wall',
  'tape-piece',
  'tape-piece-hanging',
  'tape-stack',
  'city-poster',
  'lantern',
  'tower-lamp',
  'lamp-switch',
  'telescope',
  'trace',
  'signpost',
  'lantern-glass',
  'lantern-handle',
  'battery',
  'parrot',
  'empty-case',
  'leaf-rug',
  'small-lantern',
  'tower-model',
  'flower-bench',
  'flower-shelf',
  'flower-buckets',
  'watering-can',
  'leafy-plant',
  'pier',
  'boat',
  'beach-umbrella',
  'beach-towel',
  'deck-chair',
  'sand-castle',
  'beach-ball',
  'shell',
  'fishing-rod',
  'fishing-shop',
  'screen',
  'projector',
  'cinema-chairs',
  'extension-lead',
  'directors-chair',
  'picture-frame',
  'desk',
] as const;

export const SLOT_NAMES = [
  'grass',
  'grass-dark',
  'asphalt',
  'kerb',
  'white',
  'sand',
  'beach-sand',
  'red',
  'blue',
  'yellow',
  'green',
  'ink',
  'wood',
  'leaves',
  'leaves-dark',
  'leaves-light',
  'window',
  'lamp',
  'sign',
  'sign-yellow',
  'glass',
  'screen',
  'water',
  'cream',
  'butter',
  'orange',
  'coral',
  'coral-dark',
  'teal',
  'teal-dark',
  'teal-light',
  'purple',
  'purple-dark',
  'pink',
] as const;

const CLOTHES_COLORS = ['#ffc629', '#ef4f3c', '#16918d', '#2f6fd0', '#6a48b8', '#ffffff'] as const;

export const ANIMALS = ['cat'] as const;
export type Animal = (typeof ANIMALS)[number];
export const PIECE_PLACES = ['head', 'body', 'back'] as const;
export type PiecePlace = (typeof PIECE_PLACES)[number];
export const DEFAULT_PIECE = 'none';

const PIECE_OPTIONS = [DEFAULT_PIECE, ...ANIMALS] as const;

export const AVATAR_OPTIONS = {
  skin: ['#f6d3b8', '#f0c19c', '#c98a5e', '#9a6240', '#6b3f2a'],
  hairStyle: ['curly', 'bob', 'short', 'long', 'ponytail', 'spiky'],
  hairColor: ['#3a2420', '#b7512c', '#f2c14e', '#16918d', '#c39bff'],
  top: CLOTHES_COLORS,
  bottom: CLOTHES_COLORS,
  accessory: ['headphones', 'glasses', 'cap', 'none'],
  topShape: ['tshirt', 'sweatshirt', 'shirt'],
  bottomShape: ['trousers', 'skirt', 'dungarees'],
  headPiece: PIECE_OPTIONS,
  bodyPiece: PIECE_OPTIONS,
  backPiece: PIECE_OPTIONS,
} as const;

export const DEFAULT_TOP_SHAPE = 'tshirt';
export const DEFAULT_BOTTOM_SHAPE = 'trousers';
export const DEFAULT_OPTIONAL_LOOK = {
  topShape: DEFAULT_TOP_SHAPE,
  bottomShape: DEFAULT_BOTTOM_SHAPE,
  headPiece: DEFAULT_PIECE,
  bodyPiece: DEFAULT_PIECE,
  backPiece: DEFAULT_PIECE,
} as const;

export const PICTURE_NAMES = ['wood', 'beach', 'city'] as const;
export type PictureName = (typeof PICTURE_NAMES)[number];
export const DEFAULT_PICTURE: PictureName = 'wood';

export const HOUSE_VARIANTS = ['plain', 'school', 'pizzeria', 'newsstand', 'bakery', 'flower-shop'] as const;

export const VARIANT_NAMES: Partial<Record<ShapeName, readonly string[]>> = {
  house: HOUSE_VARIANTS,
  'friend-house': ['closed', 'lived-in'],
  kiosk: ['with-jar', 'festive'],
  blackboard: ['pyjamas', 'sofa', 'saturday'],
  'tv-set': ['giant', 'city-view', 'home-city-view'],
  'photo-wall': ['with-photos'],
  'cinema-corner': ['covered', 'open'],
  lantern: ['broken', 'lit'],
  'tower-lamp': ['yellow', 'light-blue', 'white'],
  parrot: ['perched'],
  screen: ['hung', 'lit'],
  projector: ['plugged', 'on'],
  'cinema-chairs': ['rows'],
  'picture-frame': PICTURE_NAMES,
};

export const GUEST_GAMES = ['flower-shop'] as const;

export const ROOM_PANELS = ['pictures', 'laptop'] as const;
export type RoomPanel = (typeof ROOM_PANELS)[number];

export const CATCH_DRAWINGS = [
  'pajama-fish',
  'giggle-puffer',
  'pocket-sardine',
  'carpet-sole',
  'waving-octopus',
  'sideways-crab',
  'music-tape',
  'floppy-disk',
  'phone-card',
  'lost-skate',
  'yo-yo',
  'pocket-game',
] as const;

export type ShapeName = (typeof SHAPE_NAMES)[number];
export type SlotName = (typeof SLOT_NAMES)[number];
export type GuestName = (typeof GUEST_GAMES)[number];
export type CatchDrawingName = (typeof CATCH_DRAWINGS)[number];
