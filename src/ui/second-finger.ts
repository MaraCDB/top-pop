/**
 * Returns the handler of `touchend` for a button used during the game. Browsers send no click for a second finger, so the button listens to the touch while another finger is on the joystick, and leaves a single finger to the click.
 */
export function tapWithSecondFinger(onTap: () => void): (event: TouchEvent) => void {
  return (event) => {
    if (event.touches.length === 0) return;
    event.preventDefault();
    onTap();
  };
}
