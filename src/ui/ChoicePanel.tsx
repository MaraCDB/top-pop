import type { Catalog } from '../core/sheets';
import { PanelButton } from './PanelButton';
import { PANEL_TEXT, PanelFrame, type PanelControls } from './PanelFrame';
import { useTapSettle } from './use-tap-settle';

interface ChoicePanelProps {
  texts: Catalog['texts'];
  controls: PanelControls;
  title: string;
  question: string;
  options: { id: string; text: string }[];
  onChoose: (option: string) => void;
  onClose: () => void;
}

/**
 * Asks a question with a button for each answer; all the answers are right.
 */
export function ChoicePanel({ texts, controls, title, question, options, onChoose, onClose }: ChoicePanelProps) {
  const settle = useTapSettle(question);
  return (
    <PanelFrame controls={controls} title={title} closeLabel={texts.close} describedBy={PANEL_TEXT} onClose={settle(onClose)}>
      <p id={PANEL_TEXT}>{question}</p>
      <div class="panel-actions">
        {options.map(({ id, text }) => (
          <PanelButton key={id} look="btn main" onTap={settle(() => onChoose(id))}>
            {text}
          </PanelButton>
        ))}
      </div>
    </PanelFrame>
  );
}
