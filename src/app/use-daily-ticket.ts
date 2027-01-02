import { useEffect, useState } from 'preact/hooks';
import { collectTicket } from '../core/tickets';
import type { Game } from './game';

const DAY_CHECK_MS = 60_000;

/**
 * Collects the ticket of the day when the game loads, when the page becomes visible again and once a minute while it is visible.
 * `hasTicket` is true from the arrival of a ticket until `dismiss`.
 */
export function useDailyTicket(game: Game): { hasTicket: boolean; dismiss: () => void } {
  const [hasTicket, setHasTicket] = useState(false);

  useEffect(() => {
    const collect = () => {
      const ticketsBefore = game.state.wardrobe.tickets;
      game.change((state) => collectTicket(state, game.now()));
      if (game.state.wardrobe.tickets > ticketsBefore) setHasTicket(true);
    };
    const collectWhenVisible = () => {
      if (document.visibilityState === 'visible') collect();
    };
    collect();
    document.addEventListener('visibilitychange', collectWhenVisible);
    const timer = setInterval(collectWhenVisible, DAY_CHECK_MS);
    return () => {
      document.removeEventListener('visibilitychange', collectWhenVisible);
      clearInterval(timer);
    };
  }, [game]);

  return { hasTicket, dismiss: () => setHasTicket(false) };
}
