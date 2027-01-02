import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Controls } from '../app/controls';
import type { Point } from '../core/sheets';
import { PanelButton } from './PanelButton';

export type PanelControls = Pick<Controls, 'connect'>;

export const PANEL_TEXT = 'panel-text';

const SCROLL_STEP = 120;
const ENABLED_BUTTON = 'button:not(:disabled)';

interface PanelFrameProps {
  controls: PanelControls;
  title: string;
  closeLabel?: string;
  describedBy?: string;
  isScrolled?: boolean;
  onClose: () => void;
  children: ComponentChildren;
}

/**
 * The dialog of every panel of the stories. The focus goes to its first button and stays inside: the arrows and Tab move it, Enter and A press the button that has it, Escape and B close. With `closeLabel` there is also a button to close. `describedBy` is the id of what a screen reader says after the title when the panel opens. With `isScrolled` the content scrolls under the title and the button to close, and up and down move it instead of the focus.
 */
export function PanelFrame({ controls, title, closeLabel, describedBy, isScrolled = false, onClose, children }: PanelFrameProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const scrollGoal = useRef<number | null>(null);
  const latestClose = useRef(onClose);
  latestClose.current = onClose;

  function moveFocus(shift: 1 | -1): void {
    const buttons = [...dialog.current!.querySelectorAll<HTMLButtonElement>(ENABLED_BUTTON)];
    const index = buttons.findIndex((button) => button === document.activeElement);
    const next = index < 0 ? 0 : (index + shift + buttons.length) % buttons.length;
    buttons[next]?.focus();
  }

  function pressFocused(): void {
    const { activeElement } = document;
    if (activeElement instanceof HTMLElement && dialog.current!.contains(activeElement) && !activeElement.matches(':disabled')) activeElement.click();
    else moveFocus(1);
  }

  function scroll(element: HTMLElement, shift: number): void {
    const end = element.scrollHeight - element.clientHeight;
    const start = Math.min(scrollGoal.current ?? element.scrollTop, end);
    scrollGoal.current = Math.max(0, Math.min(start + shift, end));
    element.scrollTop = scrollGoal.current;
  }

  function forgetScrollGoal(): void {
    scrollGoal.current = null;
  }

  function follow({ x, z }: Point): void {
    if (content.current && z) scroll(content.current, Math.sign(z) * SCROLL_STEP);
    else moveFocus(x + z > 0 ? 1 : -1);
  }

  useLayoutEffect(() => {
    const handleTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      event.preventDefault();
      moveFocus(event.shiftKey ? -1 : 1);
    };
    window.addEventListener('keydown', handleTab);
    return () => window.removeEventListener('keydown', handleTab);
  }, []);

  useLayoutEffect(() => {
    dialog.current!.querySelector<HTMLButtonElement>(ENABLED_BUTTON)?.focus();
    let isHeld = true;
    return controls.connect({
      steer(direction: Point | null) {
        if (direction && !isHeld) follow(direction);
        isHeld = direction !== null;
      },
      confirm: pressFocused,
      cancel: () => latestClose.current(),
    });
  }, [controls]);

  return (
    <div class="visit-cover">
      <div ref={dialog} class={isScrolled ? 'notice visit-panel story-panel scrolled' : 'notice visit-panel story-panel'} role="dialog" aria-modal="true" aria-labelledby="panel-title" aria-describedby={describedBy}>
        <h2 id="panel-title">{title}</h2>
        {isScrolled ? (
          <div ref={content} class="panel-content" onWheel={forgetScrollGoal} onPointerDown={forgetScrollGoal}>
            {children}
          </div>
        ) : (
          children
        )}
        {closeLabel && (
          <PanelButton look="panel-close" label={closeLabel} onTap={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </PanelButton>
        )}
      </div>
    </div>
  );
}
