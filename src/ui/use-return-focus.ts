import { useLayoutEffect, useRef } from 'preact/hooks';

/**
 * Gives the focus back, when the view goes away, to what had it when the view appeared. The returned function forgets it, for the views that lead somewhere else.
 */
export function useReturnFocus(): () => void {
  const opener = useRef<Element | null>(document.activeElement);
  useLayoutEffect(
    () => () => {
      const { current } = opener;
      if (current instanceof HTMLElement && current.isConnected) current.focus();
    },
    [],
  );
  return () => {
    opener.current = null;
  };
}
