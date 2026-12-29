import { NEW_FLOWER_SHOP, type FlowerShopSave } from './flower-shop';
import type { AvatarLook, SlotName, Spot, Time } from './sheets';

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
  settings: Settings;
  installInvited: boolean;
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
    settings: { volume: 0.7, muted: false, calm: null, largeText: false },
    installInvited: false,
  };
}
