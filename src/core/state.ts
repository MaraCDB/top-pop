import { NEW_FLOWER_SHOP, type FlowerShopSave } from './flower-shop';
import { DEFAULT_PICTURE, type PictureName } from './names';
import type { AvatarLook, SlotName, Spot, Time } from './sheets';
import { NEW_WARDROBE, type Wardrobe } from './tickets';

export interface StoryProgress {
  done: string[];
  step: string | null;
  hint: 1 | 2;
  choices: Record<string, string>;
}

export interface PlacedItem {
  item: string;
  column: number;
  row: number;
  turn: 0 | 1 | 2 | 3;
}

export interface Settings {
  volume: number;
  muted: boolean;
  calm: boolean | null;
  largeText: boolean;
}

export interface GameState {
  version: 1;
  revision: number;
  player: { name: string; look: AvatarLook } | null;
  time: Time;
  riding: boolean;
  where: Spot;
  unrolled: string[];
  stories: Record<string, StoryProgress>;
  followed: string | null;
  items: string[];
  home: { wall: SlotName; floor: SlotName; placed: PlacedItem[] };
  album: { stickers: string[]; catches: string[]; days: string[] };
  albumDay: string | null;
  surprises: { today: { date: string; id: string; found: boolean } | null; seen: string[] };
  flowerShop: FlowerShopSave;
  picture: PictureName;
  wardrobe: Wardrobe;
  settings: Settings;
  installInvited: boolean;
}

export const NAME_MAX_LENGTH = 12;
const DEFAULT_PLAYER_NAME = 'Pop';

/**
 * Cleans the name typed by the player: control and invisible formatting characters go, runs of spaces become one, the ends are trimmed, it is cut to 12 characters (whole code points) and an empty name becomes "Pop".
 * It leaves `<` and `>` alone, so the name must always be shown as text.
 */
export function cleanName(text: string): string {
  const words = text
    .replace(/[\p{Cc}\p{Cf}]/gu, (char) => (/\s/.test(char) ? ' ' : ''))
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');
  return Array.from(words).slice(0, NAME_MAX_LENGTH).join('').trim() || DEFAULT_PLAYER_NAME;
}

/**
 * Returns the state of a game that has just begun. The calm setting is `null` until the player chooses it.
 */
export function newGame(): GameState {
  return {
    version: 1,
    revision: 0,
    player: null,
    time: 'day',
    riding: true,
    where: { area: 'town', x: -22, z: 0.6 },
    unrolled: [],
    stories: {},
    followed: null,
    items: [],
    home: { wall: 'cream', floor: 'wood', placed: [] },
    album: { stickers: [], catches: [], days: [] },
    albumDay: null,
    surprises: { today: null, seen: [] },
    flowerShop: NEW_FLOWER_SHOP,
    picture: DEFAULT_PICTURE,
    wardrobe: NEW_WARDROBE,
    settings: { volume: 0.7, muted: false, calm: null, largeText: false },
    installInvited: false,
  };
}
