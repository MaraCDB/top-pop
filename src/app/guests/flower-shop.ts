import { isFlowerShopState, openFlowerShop, type FlowerShopKey, type FlowerShopState } from '../../flower-shop/flower-shop-bridge';
import { openStorage } from '../../save/storage';
import type { ControlKey } from '../controls';
import type { GuestHandle, GuestSetup } from './index';

const LAB_KEY = 'fiori.v1';
const MAX_STATE_LENGTH = 100_000;

const KEYS: Record<ControlKey, FlowerShopKey> = {
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
  Enter: 'a',
  Escape: 'b',
};

function canBeSaved(state: unknown): state is FlowerShopState {
  try {
    return isFlowerShopState(state) && JSON.stringify(state).length <= MAX_STATE_LENGTH;
  } catch {
    return false;
  }
}

function readLabGame(): unknown {
  try {
    return JSON.parse(openStorage()?.getItem(LAB_KEY) ?? 'null');
  } catch {
    return null;
  }
}

/**
 * Opens "Il vaso di Vasco" in the container with the flowers of the save, and saves every state it sends until it closes or `close` is called. A state that could not be written in the save, or that is longer than 100,000 characters, is ignored.
 * The first time, when the save has no flowers yet, the game starts from the ones grown on the Lab in the same browser, which are only read.
 * The sound and the calm setting are the ones in force at the opening.
 */
export function openFlowerShopGuest({ container, game, onClose, onError }: GuestSetup): GuestHandle {
  const { flowerShop, settings } = game.state;
  const start = flowerShop.state ?? readLabGame();
  let isClosing = false;
  const shop = openFlowerShop({
    container,
    url: `${import.meta.env.BASE_URL}flower-shop/index.html`,
    state: canBeSaved(start) ? start : null,
    seeds: flowerShop.seeds,
    sound: !settings.muted,
    reducedMotion: game.isCalm,
    onState(state) {
      if (isClosing || !canBeSaved(state)) return;
      game.change((before) => ({ ...before, flowerShop: { ...before.flowerShop, state } }));
    },
    onClose,
    onError,
  });
  return {
    key: (key, isDown) => shop.key(KEYS[key], isDown),
    pause: shop.pause,
    close() {
      isClosing = true;
      shop.close();
    },
  };
}
