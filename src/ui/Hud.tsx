import type { Catalog } from '../core/sheets';
import { keepFocus } from './keep-focus';

interface HudProps {
  texts: Catalog['texts'];
  isRiding: boolean;
  onToggleRiding: (() => void) | null;
}

/**
 * The name of the game and the button to get on and off the scooter, which tells what the tap will do; without `onToggleRiding` there is only the name. Browsers send no click for a second finger, so the button listens to the touch while another finger is on the joystick.
 */
export function Hud({ texts, isRiding, onToggleRiding }: HudProps) {
  function tapWithSecondFinger(event: TouchEvent): void {
    if (event.touches.length === 0) return;
    event.preventDefault();
    onToggleRiding?.();
  }

  return (
    <>
      <header>
        <div class="plate">
          <h1>{texts['game-name']}</h1>
        </div>
      </header>
      {onToggleRiding && (
        <nav>
          <button type="button" class="btn" onMouseDown={keepFocus} onClick={onToggleRiding} onTouchEnd={tapWithSecondFinger}>
            {isRiding ? texts.walk : texts.ride}
          </button>
        </nav>
      )}
    </>
  );
}
