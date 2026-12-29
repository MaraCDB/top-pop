let isRemoving = false;

const isMarked = () => Boolean(history.state?.isGuestOpen);

function removeEntry() {
  if (isRemoving || !isMarked()) return;
  isRemoving = true;
  addEventListener('popstate', () => (isRemoving = false), { once: true });
  history.back();
}

/**
 * Lets the back button of the phone close what is open above the city: it adds one entry to the history, with the same address, and calls `onBack` once when the player goes back from it.
 * The function it returns stops watching and removes the entry, if it is still the current one. The removal takes a moment: a new watcher waits for its end before adding its own entry.
 */
export function watchBack(onBack: () => void): () => void {
  const receive = () => {
    if (isMarked()) return;
    removeEventListener('popstate', receive);
    onBack();
  };
  const start = () => {
    if (!isMarked()) history.pushState({ ...history.state, isGuestOpen: true }, '');
    addEventListener('popstate', receive);
  };
  if (isRemoving) addEventListener('popstate', start, { once: true });
  else start();
  return () => {
    removeEventListener('popstate', start);
    removeEventListener('popstate', receive);
    removeEntry();
  };
}

/** Removes the entry left in the history when the page was loaded again with a game open. To call once, before drawing. */
export function dropLeftoverEntry(): void {
  removeEntry();
}
