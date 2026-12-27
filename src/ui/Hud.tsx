import type { Catalog } from '../core/sheets';
import { keepFocus } from './keep-focus';
import { tapWithSecondFinger } from './second-finger';

interface HudProps {
  texts: Catalog['texts'];
  isRiding: boolean;
  onToggleRiding: (() => void) | null;
  onLeave: (() => void) | null;
}

/**
 * The name of the game and the button to get on and off the scooter, which tells what the tap will do; without `onToggleRiding` there is only the name. With `onLeave`, inside a place, a second button goes back to the city.
 */
export function Hud({ texts, isRiding, onToggleRiding, onLeave }: HudProps) {
  return (
    <>
      <header>
        <div class="plate">
          <h1>{texts['game-name']}</h1>
        </div>
      </header>
      {onToggleRiding && (
        <nav>
          <button type="button" class="btn" onMouseDown={keepFocus} onClick={onToggleRiding} onTouchEnd={tapWithSecondFinger(onToggleRiding)}>
            {isRiding ? texts.walk : texts.ride}
          </button>
          {onLeave && (
            <button type="button" class="btn" onMouseDown={keepFocus} onClick={onLeave} onTouchEnd={tapWithSecondFinger(onLeave)}>
              {texts['back-to-city']}
            </button>
          )}
        </nav>
      )}
    </>
  );
}
