import type { GuestName } from '../../core/sheets';
import type { ControlKey } from '../controls';
import type { Game } from '../game';
import { openFlowerShopGuest } from './flower-shop';

export interface GuestHandle {
  key(key: ControlKey, isDown: boolean): void;
  pause(isPaused: boolean): void;
  /** Asks the game to save and close: the states it sends are still saved, and `onClose` follows within one second. */
  leave(): void;
  /** Closes the game: what it sends from now on changes nothing. */
  close(): void;
}

export interface GuestSetup {
  container: HTMLElement;
  game: Game;
  onClose(): void;
  onError(): void;
}

export type GuestOpener = (setup: GuestSetup) => GuestHandle;

export const GUESTS: Record<GuestName, GuestOpener> = { 'flower-shop': openFlowerShopGuest };
