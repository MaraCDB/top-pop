export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallNews = 'ready' | 'installed';

export interface Installer {
  readonly isReady: boolean;
  install(): Promise<void>;
  on(listener: (news: InstallNews) => void): () => void;
}

/**
 * Listens to the browser that offers to install the game, and keeps its latest offer until it is used: `isReady` tells whether there is one. The browser may send it before the game is drawn, so this starts before everything else. An iPhone never sends it.
 * `install` opens the request of the browser and must run in the tap of the player, or the browser refuses: when the touch has not ended yet, as with the drawn A button, it waits for its end, and a cancelled touch keeps the offer. An offer works only once. `on` tells when an offer arrives and when the game has been installed, and returns the function that stops the listener.
 */
export function createInstaller(): Installer {
  const listeners = new Set<(news: InstallNews) => void>();
  let offer: BeforeInstallPromptEvent | null = null;
  let waiting: Promise<void> | null = null;

  const tell = (news: InstallNews) => listeners.forEach((listener) => listener(news));

  async function ask(used: BeforeInstallPromptEvent | null): Promise<void> {
    try {
      await used?.prompt();
      await used?.userChoice;
    } catch {
      return;
    } finally {
      if (offer === used) offer = null;
    }
  }

  function askAfterTouch(used: BeforeInstallPromptEvent): Promise<void> {
    return new Promise((resolve) => {
      const listening = new AbortController();
      const end = ({ type }: Event) => {
        listening.abort();
        waiting = null;
        resolve(type === 'pointerup' ? ask(used) : undefined);
      };
      window.addEventListener('pointerup', end, { signal: listening.signal });
      window.addEventListener('pointercancel', end, { signal: listening.signal });
    });
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    offer = event as BeforeInstallPromptEvent;
    tell('ready');
  });
  window.addEventListener('appinstalled', () => {
    offer = null;
    tell('installed');
  });

  return {
    get isReady() {
      return offer !== null;
    },
    install() {
      if (waiting) return waiting;
      if (!offer || navigator.userActivation?.isActive !== false) return ask(offer);
      return (waiting = askAfterTouch(offer));
    },
    on(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
