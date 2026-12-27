import type { RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { describeVisit, type Visit } from '../core/lines';
import type { Catalog } from '../core/sheets';
import type { Visitable } from '../core/spots';
import { keepFocus } from './keep-focus';
import { tapWithSecondFinger } from './second-finger';

interface VisitsProps {
  catalog: Catalog;
  near: Visitable | null;
  opened: Visitable | null;
  onOpen: () => void;
  onClose: () => void;
}

function VisitButton({ label, buttonRef, onOpen }: { label: string; buttonRef: RefObject<HTMLButtonElement | null>; onOpen: () => void }) {
  return (
    <div class="visit-button">
      <button ref={buttonRef} type="button" class="btn main" onMouseDown={keepFocus} onClick={onOpen} onTouchEnd={tapWithSecondFinger(onOpen)}>
        {label}
      </button>
    </div>
  );
}

function VisitPanel({ title, line, action, onClose }: Omit<Visit, 'label'> & { action: string; onClose: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => button.current?.focus(), []);
  return (
    <div class="visit-cover">
      <div class="notice visit-panel" role="dialog" aria-labelledby="visit-title" aria-describedby="visit-line">
        <h2 id="visit-title">{title}</h2>
        <p id="visit-line">{line}</p>
        <button ref={button} type="button" class="btn main" onClick={onClose} onTouchEnd={tapWithSecondFinger(onClose)}>
          {action}
        </button>
      </div>
    </div>
  );
}

/**
 * The button with the name of the thing the player is near, or the panel with the sentence of the opened one, which keeps the taps off the city. The focus goes to the panel and, when it closes, back to the button.
 */
export function Visits({ catalog, near, opened, onOpen, onClose }: VisitsProps) {
  const button = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const isOpen = opened !== null;

  useLayoutEffect(() => {
    if (wasOpen.current && !isOpen) button.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);

  if (opened) {
    const { title, line } = describeVisit(opened, catalog);
    return <VisitPanel title={title} line={line} action={catalog.texts['close-panel']} onClose={onClose} />;
  }
  return near && <VisitButton label={describeVisit(near, catalog).label} buttonRef={button} onOpen={onOpen} />;
}
