import type { Catalog } from '../core/sheets';
import { PanelButton } from './PanelButton';
import { PANEL_TEXT, PanelFrame, type PanelControls } from './PanelFrame';
import { useTapSettle } from './use-tap-settle';

interface ClosingPanelProps {
  texts: Catalog['texts'];
  controls: PanelControls;
  title: string;
  lines: string[];
  onClose: () => void;
}

/**
 * Celebrates the end of a chapter, with a line for each thing that the player has won or opened.
 */
export function ClosingPanel({ texts, controls, title, lines, onClose }: ClosingPanelProps) {
  const settle = useTapSettle(title);
  return (
    <PanelFrame controls={controls} title={title} describedBy={PANEL_TEXT} onClose={settle(onClose)}>
      <div id={PANEL_TEXT}>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <div class="panel-actions">
        <PanelButton look="btn main" onTap={settle(onClose)}>
          {texts['close-panel']}
        </PanelButton>
      </div>
    </PanelFrame>
  );
}
