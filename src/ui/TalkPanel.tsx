import { useState } from 'preact/hooks';
import type { Catalog } from '../core/sheets';
import { PanelButton } from './PanelButton';
import { PANEL_TEXT, PanelFrame, type PanelControls } from './PanelFrame';
import { useTapSettle } from './use-tap-settle';

interface TalkPanelProps {
  texts: Catalog['texts'];
  controls: PanelControls;
  title: string;
  lines: string[];
  onFinish: () => void;
  onClose: () => void;
}

/**
 * Shows what somebody says, one line at a time. `onFinish` arrives when the last line is closed, in any way, and `onClose` when the player leaves before it.
 * A screen reader says the first line as the description of the panel and the next ones as they change, so that each is said once.
 */
export function TalkPanel({ texts, controls, title, lines, onFinish, onClose }: TalkPanelProps) {
  const [index, setIndex] = useState(0);
  const settle = useTapSettle(String(index));
  const isLast = index >= lines.length - 1;
  const goOn = settle(isLast ? onFinish : () => setIndex(index + 1));

  return (
    <PanelFrame
      controls={controls}
      title={title}
      closeLabel={lines.length > 1 ? texts.close : undefined}
      describedBy={index === 0 ? PANEL_TEXT : undefined}
      onClose={settle(isLast ? onFinish : onClose)}
    >
      <p id={PANEL_TEXT} aria-live="polite">{lines[index]}</p>
      <div class="panel-actions">
        <PanelButton look="btn main" onTap={goOn}>
          {texts[isLast ? 'close-panel' : 'go-on']}
        </PanelButton>
        {lines.length > 1 && (
          <span class="panel-count" aria-hidden="true">
            {index + 1} / {lines.length}
          </span>
        )}
      </div>
    </PanelFrame>
  );
}
