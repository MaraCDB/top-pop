import { useEffect } from 'preact/hooks';
import type { Catalog } from '../core/sheets';

const TICKET_NOTE_MS = 4000;

/**
 * The line that says the ticket of the day has arrived. After 4 seconds on the screen it calls `onGone`.
 */
export function TicketNote({ texts, onGone }: { texts: Catalog['texts']; onGone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onGone, TICKET_NOTE_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <p class="ticket-note" role="status">
      {texts['ticket-arrived']}
    </p>
  );
}
