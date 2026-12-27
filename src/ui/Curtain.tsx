/**
 * The round curtain that covers the picture while it changes from the city to a place and back. It is only a decoration: it takes no taps and is not read aloud.
 */
export function Curtain({ isClosed }: { isClosed: boolean }) {
  return <div class={isClosed ? 'curtain closed' : 'curtain'} aria-hidden="true" />;
}
