// Copied from fiori 1949f55: do not edit here.
/**
 * Bridge between Top Pop Ville (host) and the flower shop game (same-origin iframe).
 * Protocol: integrazione/PROTOCOLLO.md in the fiori repository. Copy this file with the sync script.
 */
export const FLOWER_SHOP_PROTOCOL = 1;

export type FlowerShopKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'a' | 'b';

export type FlowerShopPotStyle = 'forest' | 'park' | 'river' | 'countryside' | 'mountain';

/** Owned by the game: the host stores it as it is and reads only the fields listed here. */
export interface FlowerShopState {
  /** Six places, each with a plant id or `null`. */
  garden: (string | null)[];
  /** Six places; `null` is the classic pot. */
  potStyles: (FlowerShopPotStyle | null)[];
  foundSeeds: string[];
  [key: string]: unknown;
}

export interface FlowerShopCatalog {
  seeds: string[];
  plants: string[];
}

export interface FlowerShopOptions {
  /** A positioned element: the game covers it completely. */
  container: HTMLElement;
  /** For example `${import.meta.env.BASE_URL}flower-shop/index.html` */
  url: string;
  /** `null` the first time. */
  state: FlowerShopState | null;
  /** Every seed the city has ever given, not only the latest ones. */
  seeds: string[];
  sound: boolean;
  reducedMotion: boolean;
  onState: (state: FlowerShopState) => void;
  /** Always called once, also after an error. */
  onClose: (state: FlowerShopState | null) => void;
  /** `version`, `open`, `state` or `timeout`; the game closes right after. */
  onError?: (code: string) => void;
}

export interface FlowerShopHandle {
  key: (key: FlowerShopKey, down: boolean) => void;
  pause: (on: boolean) => void;
  /** Asks the game to save and close; `onClose` always follows, within one second. */
  close: () => void;
}

const START_TIMEOUT = 15_000;
const CLOSE_TIMEOUT = 1000;

/** Tells whether a value can be kept as the state of the flower shop. */
export function isFlowerShopState(value: unknown): value is FlowerShopState {
  if (typeof value !== 'object' || value === null) return false;
  const { garden, potStyles, foundSeeds } = value as Record<string, unknown>;
  return Array.isArray(garden) && Array.isArray(potStyles) && Array.isArray(foundSeeds);
}

/** Address of the picture of a plant, with a transparent background. `baseUrl` is the folder of the game, with the final slash. */
export function flowerImageUrl(baseUrl: string, plantId: string): string {
  return `${baseUrl}flowers/${encodeURIComponent(plantId)}.svg`;
}

/** Opens the game over the container and keeps the host informed until it closes. */
export function openFlowerShop(options: FlowerShopOptions): FlowerShopHandle {
  const frame = document.createElement('iframe');
  frame.title = 'Il vaso di Vasco';
  frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0';
  let isOpened = false;
  let isClosed = false;
  let lastState: FlowerShopState | null = null;

  const send = (type: string, content: Record<string, unknown> = {}) =>
    frame.contentWindow?.postMessage({ type: `flower-shop:${type}`, version: FLOWER_SHOP_PROTOCOL, ...content }, location.origin);

  const finish = () => {
    if (isClosed) return;
    isClosed = true;
    clearTimeout(startTimer);
    removeEventListener('message', receive);
    frame.remove();
    options.onClose(lastState);
  };

  const fail = (code: string) => {
    options.onError?.(code);
    finish();
  };

  const keepState = (state: unknown) => {
    if (!isFlowerShopState(state)) return;
    lastState = state;
    options.onState(state);
  };

  const receive = (event: MessageEvent) => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
    const message = event.data as { type?: unknown; state?: unknown; code?: unknown } | null;
    if (message?.type === 'flower-shop:ready' && !isOpened) {
      isOpened = true;
      clearTimeout(startTimer);
      const { state, seeds, sound, reducedMotion } = options;
      send('open', { state, seeds, sound, reducedMotion });
      frame.focus();
    }
    if (message?.type === 'flower-shop:state') keepState(message.state);
    if (message?.type === 'flower-shop:close') {
      keepState(message.state);
      finish();
    }
    if (message?.type === 'flower-shop:error') fail(String(message.code));
  };

  const startTimer = setTimeout(() => fail('timeout'), START_TIMEOUT);
  addEventListener('message', receive);
  frame.src = `${options.url}#incorporato`;
  options.container.append(frame);

  return {
    key: (key, down) => send('key', { key, down }),
    pause: (on) => send('pause', { on }),
    close: () => {
      send('close');
      setTimeout(finish, CLOSE_TIMEOUT);
    },
  };
}
