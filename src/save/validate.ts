import { AVATAR_OPTIONS, SLOT_NAMES } from '../core/names';
import type { AvatarLook, SlotName, Spot } from '../core/sheets';
import { newGame, type GameState, type PlacedItem, type Settings, type StoryProgress } from '../core/state';

export type RawRecord = Record<string, unknown>;

type SavedGame = Omit<GameState, 'settings'> & { settings?: unknown };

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

function isText(value: unknown): value is string {
  return typeof value === 'string';
}

function isTextOrNull(value: unknown): value is string | null {
  return value === null || isText(value);
}

function isFlag(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function isOneOf<Option>(options: readonly Option[], value: unknown): value is Option {
  return (options as readonly unknown[]).includes(value);
}

function isListOf<Item>(value: unknown, isItem: (item: unknown) => item is Item): value is Item[] {
  return Array.isArray(value) && value.every(isItem);
}

function isMapOf<Item>(value: unknown, isItem: (item: unknown) => item is Item): value is Record<string, Item> {
  return isRecord(value) && Object.values(value).every(isItem);
}

function isSlot(value: unknown): value is SlotName {
  return isOneOf(SLOT_NAMES, value);
}

function isSpot(value: unknown): value is Spot {
  return isRecord(value) && isText(value.area) && Number.isFinite(value.x) && Number.isFinite(value.z);
}

function isLook(value: unknown): value is AvatarLook {
  return isRecord(value) && Object.entries(AVATAR_OPTIONS).every(([part, options]) => isOneOf<string>(options, value[part]));
}

function isPlayer(value: unknown): value is GameState['player'] {
  return value === null || (isRecord(value) && isText(value.name) && isLook(value.look));
}

function isStoryProgress(value: unknown): value is StoryProgress {
  return (
    isRecord(value) &&
    isListOf(value.done, isText) &&
    isTextOrNull(value.step) &&
    isOneOf([1, 2], value.hint) &&
    isMapOf(value.choices, isText)
  );
}

function isPlacedItem(value: unknown): value is PlacedItem {
  return isRecord(value) && isText(value.item) && isCount(value.column) && isCount(value.row) && isOneOf([0, 1, 2, 3], value.turn);
}

function isHome(value: unknown): value is GameState['home'] {
  return isRecord(value) && isSlot(value.wall) && isSlot(value.floor) && isListOf(value.placed, isPlacedItem);
}

function isAlbum(value: unknown): value is GameState['album'] {
  return isRecord(value) && isListOf(value.stickers, isText) && isListOf(value.catches, isText) && isListOf(value.days, isText);
}

function isTodaySurprise(value: unknown): value is GameState['surprises']['today'] {
  return value === null || (isRecord(value) && isText(value.date) && isText(value.id) && isFlag(value.found));
}

function isSurprises(value: unknown): value is GameState['surprises'] {
  return isRecord(value) && isTodaySurprise(value.today) && isListOf(value.seen, isText);
}

function isSavedGame(value: RawRecord): value is RawRecord & SavedGame {
  return (
    value.version === 1 &&
    isCount(value.revision) &&
    isPlayer(value.player) &&
    isOneOf(['day', 'night'], value.time) &&
    isFlag(value.riding) &&
    isSpot(value.where) &&
    isListOf(value.unrolled, isText) &&
    isMapOf(value.stories, isStoryProgress) &&
    isTextOrNull(value.followed) &&
    isListOf(value.items, isText) &&
    isHome(value.home) &&
    isAlbum(value.album) &&
    isTextOrNull(value.albumDay) &&
    isSurprises(value.surprises) &&
    isFlag(value.installInvited)
  );
}

function isVolume(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && value <= 1;
}

function repairSettings(value: unknown, calm: boolean): Settings {
  const initial = newGame(calm).settings;
  if (!isRecord(value)) return initial;
  return {
    volume: isVolume(value.volume) ? value.volume : initial.volume,
    muted: isFlag(value.muted) ? value.muted : initial.muted,
    calm: isFlag(value.calm) ? value.calm : initial.calm,
    largeText: isFlag(value.largeText) ? value.largeText : initial.largeText,
  };
}

/**
 * Checks a save of the current version: broken settings go back to their initial values, anything else broken gives `null`.
 * Ids are not compared with the catalog, so an unknown one stays in the save.
 */
export function validateState(save: RawRecord, calm: boolean): GameState | null {
  return isSavedGame(save) ? { ...save, settings: repairSettings(save.settings, calm) } : null;
}
