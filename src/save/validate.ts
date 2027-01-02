import { repairFlowerShop } from '../core/flower-shop';
import { AVATAR_OPTIONS, DEFAULT_BOTTOM_SHAPE, DEFAULT_PIECE, DEFAULT_TOP_SHAPE, SLOT_NAMES } from '../core/names';
import { repairPicture } from '../core/pictures';
import { cleanName, newGame, type GameState, type PlacedItem, type Settings, type StoryProgress } from '../core/state';
import { repairWardrobe } from '../core/tickets';
import type { AvatarLook, Spot } from '../core/sheets';

export type RawRecord = Record<string, unknown>;

type Reader<Value> = (value: unknown) => Value | undefined;
type FieldReaders<Shape> = { [Field in keyof Shape]: Reader<Shape[Field]> };

/**
 * Tells whether a value is a plain object, so that its fields can be read safely.
 */
export function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Tells whether a value is a whole number from zero up.
 */
export function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

const readCount: Reader<number> = (value) => (isCount(value) ? value : undefined);
const readNumber: Reader<number> = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
const readVolume: Reader<number> = (value) => (typeof value === 'number' && value >= 0 && value <= 1 ? value : undefined);
const readText: Reader<string> = (value) => (typeof value === 'string' ? value : undefined);
const readFlag: Reader<boolean> = (value) => (typeof value === 'boolean' ? value : undefined);

function oneOf<const Option>(options: readonly Option[]): Reader<Option> {
  return (value) => options.find((option) => option === value);
}

function orNull<Value>(read: Reader<Value>): Reader<Value | null> {
  return (value) => (value === null ? null : read(value));
}

function listOf<Item>(read: Reader<Item>): Reader<Item[]> {
  return (value) => {
    if (!Array.isArray(value)) return undefined;
    const items = value.map(read);
    return items.includes(undefined) ? undefined : (items as Item[]);
  };
}

function mapOf<Item>(read: Reader<Item>): Reader<Record<string, Item>> {
  return (value) => {
    if (!isRecord(value)) return undefined;
    const entries = Object.entries(value).map(([key, item]) => [key, read(item)] as const);
    return entries.some(([, item]) => item === undefined) ? undefined : (Object.fromEntries(entries) as Record<string, Item>);
  };
}

function recordOf<Shape>(fields: FieldReaders<Shape>): Reader<Shape> {
  const fieldReaders = Object.entries<Reader<unknown>>(fields);
  return (value) => {
    if (!isRecord(value)) return undefined;
    const entries = fieldReaders.map(([field, read]) => [field, read(value[field])] as const);
    return entries.some(([, content]) => content === undefined) ? undefined : (Object.fromEntries(entries) as Shape);
  };
}

const readTexts = listOf(readText);
const readSlot = oneOf(SLOT_NAMES);
const readSpot = recordOf<Spot>({ area: readText, x: readNumber, z: readNumber });

const readLook = recordOf<AvatarLook>({
  skin: oneOf(AVATAR_OPTIONS.skin),
  hairStyle: oneOf(AVATAR_OPTIONS.hairStyle),
  hairColor: oneOf(AVATAR_OPTIONS.hairColor),
  top: oneOf(AVATAR_OPTIONS.top),
  bottom: oneOf(AVATAR_OPTIONS.bottom),
  accessory: oneOf(AVATAR_OPTIONS.accessory),
  topShape: (value) => oneOf(AVATAR_OPTIONS.topShape)(value) ?? DEFAULT_TOP_SHAPE,
  bottomShape: (value) => oneOf(AVATAR_OPTIONS.bottomShape)(value) ?? DEFAULT_BOTTOM_SHAPE,
  headPiece: (value) => oneOf(AVATAR_OPTIONS.headPiece)(value) ?? DEFAULT_PIECE,
  bodyPiece: (value) => oneOf(AVATAR_OPTIONS.bodyPiece)(value) ?? DEFAULT_PIECE,
  backPiece: (value) => oneOf(AVATAR_OPTIONS.backPiece)(value) ?? DEFAULT_PIECE,
});

const readStoryProgress = recordOf<StoryProgress>({
  done: readTexts,
  step: orNull(readText),
  hint: oneOf([1, 2]),
  choices: mapOf(readText),
});

const readPlacedItem = recordOf<PlacedItem>({ item: readText, column: readCount, row: readCount, turn: oneOf([0, 1, 2, 3]) });

const readProgress = recordOf<Omit<GameState, 'settings' | 'flowerShop' | 'picture' | 'wardrobe'>>({
  version: oneOf([1]),
  revision: readCount,
  player: orNull(recordOf<NonNullable<GameState['player']>>({ name: (value) => (typeof value === 'string' ? cleanName(value) : undefined), look: readLook })),
  time: oneOf(['day', 'night']),
  riding: readFlag,
  where: readSpot,
  unrolled: readTexts,
  stories: mapOf(readStoryProgress),
  followed: orNull(readText),
  items: readTexts,
  home: recordOf<GameState['home']>({ wall: readSlot, floor: readSlot, placed: listOf(readPlacedItem) }),
  album: recordOf<GameState['album']>({ stickers: readTexts, catches: readTexts, days: readTexts }),
  albumDay: orNull(readText),
  surprises: recordOf<GameState['surprises']>({
    today: orNull(recordOf<NonNullable<GameState['surprises']['today']>>({ date: readText, id: readText, found: readFlag })),
    seen: readTexts,
  }),
  installInvited: readFlag,
});

function repairSettings(value: unknown): Settings {
  const initial = newGame().settings;
  if (!isRecord(value)) return initial;
  return {
    volume: readVolume(value.volume) ?? initial.volume,
    muted: readFlag(value.muted) ?? initial.muted,
    calm: readFlag(value.calm) ?? initial.calm,
    largeText: readFlag(value.largeText) ?? initial.largeText,
  };
}

/**
 * Builds the state from a save of the current version: broken settings go back to their initial values, a broken flower shop or wardrobe is repaired, a missing or broken picture becomes the default one, anything else broken gives `null`.
 * Ids are not compared with the catalog, so an unknown one stays; fields that the game does not know are left out.
 */
export function validateState(save: RawRecord): GameState | null {
  const progress = readProgress(save);
  return progress === undefined
    ? null
    : {
        ...progress,
        settings: repairSettings(save.settings),
        flowerShop: repairFlowerShop(save.flowerShop),
        picture: repairPicture(save.picture),
        wardrobe: repairWardrobe(save.wardrobe),
      };
}
