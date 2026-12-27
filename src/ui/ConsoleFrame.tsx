import type { ComponentChildren } from 'preact';
import type { ControlKey, Controls } from '../app/controls';

type KeyControls = Pick<Controls, 'press' | 'release'>;

const keepFocus = (event: Event) => event.preventDefault();

function FrameButton({ controls, controlKey, look, text }: { controls: KeyControls; controlKey: ControlKey; look: string; text?: string }) {
  const release = () => controls.release(controlKey);
  return (
    <button
      type="button"
      class={look}
      tabIndex={-1}
      data-key={controlKey}
      onMouseDown={keepFocus}
      onPointerDown={({ button }) => {
        if (button === 0) controls.press(controlKey);
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
    >
      {text}
    </button>
  );
}

/**
 * The console drawn around the screen, the same as in the mockup: its pad and its A and B buttons do what the arrows, Enter and Escape do. On a small page only the screen is left.
 */
export function ConsoleFrame({ controls, children }: { controls: KeyControls; children: ComponentChildren }) {
  return (
    <main class="device">
      <div class="side left" aria-hidden="true">
        <div class="pad">
          <FrameButton controls={controls} controlKey="ArrowUp" look="up" />
          <FrameButton controls={controls} controlKey="ArrowLeft" look="lf" />
          <FrameButton controls={controls} controlKey="ArrowRight" look="rt" />
          <FrameButton controls={controls} controlKey="ArrowDown" look="dn" />
          <i />
        </div>
      </div>
      <section class="screen">{children}</section>
      <div class="side right" aria-hidden="true">
        <div class="ab">
          <FrameButton controls={controls} controlKey="Escape" look="b" text="B" />
          <FrameButton controls={controls} controlKey="Enter" look="a" text="A" />
        </div>
        <div class="grill">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    </main>
  );
}
