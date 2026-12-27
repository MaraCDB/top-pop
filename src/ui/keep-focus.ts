/**
 * Handler of `mousedown` for what is pressed with the mouse during the game: the click still arrives, but the focus stays where it was, so that Enter goes on being the A command.
 */
export function keepFocus(event: Event): void {
  event.preventDefault();
}
