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
 * `install` opens the request of the browser and must run directly in the tap of the player, or the browser refuses. An offer works only once. `on` tells when an offer arrives and when the game has been installed, and returns the function that stops the listener.
 */
export function createInstaller(): Installer {
  const listeners = new Set<(news: InstallNews) => void>();
  let offer: BeforeInstallPromptEvent | null = null;

  const tell = (news: InstallNews) => listeners.forEach((listener) => listener(news));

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
    async install() {
      const used = offer;
      try {
        await used?.prompt();
        await used?.userChoice;
      } catch {
        return;
      } finally {
        if (offer === used) offer = null;
      }
    },
    on(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
