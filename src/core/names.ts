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
  'footpath',
  'wardrobe',
  'tv-set',
  'house-door',
  'staircase',
  'stairs-down',
] as const;

export const SLOT_NAMES = [
  'grass',
  'grass-dark',
  'asphalt',
  'kerb',
  'white',
  'sand',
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

export const AVATAR_OPTIONS = {
  skin: ['#f6d3b8', '#f0c19c', '#c98a5e', '#9a6240', '#6b3f2a'],
  hairStyle: ['curly', 'bob', 'ponytail', 'spiky'],
  hairColor: ['#3a2420', '#b7512c', '#f2c14e', '#16918d', '#c39bff'],
  top: CLOTHES_COLORS,
  bottom: CLOTHES_COLORS,
  accessory: ['headphones', 'glasses', 'cap', 'none'],
} as const;

export const HOUSE_VARIANTS = ['plain', 'school', 'pizzeria', 'newsstand', 'bakery', 'flower-shop'] as const;

export const VARIANT_NAMES: Partial<Record<ShapeName, readonly string[]>> = {
  house: HOUSE_VARIANTS,
  'friend-house': ['closed', 'lived-in'],
};

export type ShapeName = (typeof SHAPE_NAMES)[number];
export type SlotName = (typeof SLOT_NAMES)[number];
