import type { ComponentChildren } from 'preact';
import { tapWithSecondFinger } from './second-finger';

interface PanelButtonProps {
  look?: string;
  isPressed?: boolean;
  isDisabled?: boolean;
  label?: string;
  onTap: () => void;
  children: ComponentChildren;
}

/**
 * A button of a panel: it also answers a second finger while the first one is still on the joystick.
 */
export function PanelButton({ look = 'btn', isPressed, isDisabled, label, onTap, children }: PanelButtonProps) {
  return (
    <button type="button" class={look} aria-pressed={isPressed} aria-label={label} disabled={isDisabled} onClick={onTap} onTouchEnd={isDisabled ? undefined : tapWithSecondFinger(onTap)}>
      {children}
    </button>
  );
}
