import type { Catalog, Time } from '../core/sheets';
import { keepFocus } from './keep-focus';
import { tapWithSecondFinger } from './second-finger';

interface ClockButtonProps {
  texts: Catalog['texts'];
  time: Time;
  onSwitch: () => void;
}

export const TIME_DRAWINGS = {
  day: (
    <>
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" />
    </>
  ),
  night: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />,
};

const FACES = {
  day: { hour: '10:00', label: 'switch-to-night' },
  night: { hour: '22:00', label: 'switch-to-day' },
};

/**
 * The digital clock that moves the city from day to night and back: it shows the time of day with an hour and a drawing, and its label tells what the tap will do.
 */
export function ClockButton({ texts, time, onSwitch }: ClockButtonProps) {
  const { hour, label } = FACES[time];
  return (
    <button
      type="button"
      class={`clock ${time}`}
      aria-label={texts[label]}
      onMouseDown={keepFocus}
      onClick={onSwitch}
      onTouchEnd={tapWithSecondFinger(onSwitch)}
    >
      <span class="clock-face" aria-hidden="true">
        <svg viewBox="0 0 24 24">{TIME_DRAWINGS[time]}</svg>
        {hour}
      </span>
    </button>
  );
}
