import type { ComponentChildren } from 'preact';
import { tapWithSecondFinger } from './second-finger';

interface PanelButtonProps {
  look?: string;
  isPressed?: boolean;
  label?: string;
  onTap: () => void;
  children: ComponentChildren;
}

/**
 * A button of a panel: it also answers a second finger while the first one is still on the joystick.
 */
export function PanelButton({ look = 'btn', isPressed, label, onTap, children }: PanelButtonProps) {
  return (
    <button type="button" class={look} aria-pressed={isPressed} aria-label={label} onClick={onTap} onTouchEnd={tapWithSecondFinger(onTap)}>
      {children}
    </button>
  );
}
