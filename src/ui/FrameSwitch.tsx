import type { Catalog } from '../core/sheets';
import type { FrameName } from '../save/frame-choice';
import { keepFocus } from './keep-focus';

interface FrameSwitchProps {
  texts: Catalog['texts'];
  frame: FrameName;
  onChoose: (frame: FrameName) => void;
}

const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
    <path d="M11 18.5h2" />
  </svg>
);

const ConsoleIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="2" y="6" width="20" height="12" rx="4" />
    <path d="M6.5 10v4M4.5 12h4M17.5 11v.1M15.5 13.5v.1" />
  </svg>
);

const CHOICES = [
  { name: 'phone', text: 'frame-phone', Icon: PhoneIcon },
  { name: 'console', text: 'frame-console', Icon: ConsoleIcon },
] as const;

/**
 * The two buttons that change the frame around the screen on a computer: an upright phone or the console.
 */
export function FrameSwitch({ texts, frame, onChoose }: FrameSwitchProps) {
  return (
    <div class="frame-switch" role="group" aria-label={texts.frame}>
      {CHOICES.map(({ name, text, Icon }) => (
        <button key={name} type="button" aria-pressed={frame === name} onMouseDown={keepFocus} onClick={() => onChoose(name)}>
          <Icon />
          {texts[text]}
        </button>
      ))}
    </div>
  );
}
