import { useLayoutEffect, useState } from 'preact/hooks';
import type { Catalog } from '../core/sheets';
import { PanelButton } from './PanelButton';
import { PANEL_TEXT, PanelFrame, type PanelControls } from './PanelFrame';
import { useTapSettle } from './use-tap-settle';

interface OrderPanelProps {
  texts: Catalog['texts'];
  controls: PanelControls;
  title: string;
  prompt: string;
  pieces: { id: string; text: string }[];
  wrongAnswers: number;
  onOrder: (pieces: string[]) => void;
  onClose: () => void;
}

/**
 * The puzzle of the things to put in order: a tap gives a piece the next number and another tap takes it back. The last piece sends the answer; each new count of `wrongAnswers` takes all the numbers back.
 */
export function OrderPanel({ texts, controls, title, prompt, pieces, wrongAnswers, onOrder, onClose }: OrderPanelProps) {
  const [chosen, setChosen] = useState<string[]>([]);
  const settle = useTapSettle(String(wrongAnswers));
  useLayoutEffect(() => setChosen([]), [wrongAnswers]);

  function toggle(piece: string): void {
    const next = chosen.includes(piece) ? chosen.filter((id) => id !== piece) : [...chosen, piece];
    setChosen(next);
    if (next.length === pieces.length) onOrder(next);
  }

  return (
    <PanelFrame controls={controls} title={title} closeLabel={texts.close} describedBy={PANEL_TEXT} onClose={settle(onClose)}>
      <p id={PANEL_TEXT}>{prompt}</p>
      <p class="panel-status" role="status">
        {wrongAnswers > 0 && chosen.length === 0 ? texts['wrong-order'] : ''}
      </p>
      <div class="pieces">
        {pieces.map(({ id, text }) => {
          const place = chosen.indexOf(id) + 1;
          return (
            <PanelButton key={id} look="btn piece" isPressed={place > 0} onTap={settle(() => toggle(id))}>
              <span class="piece-number">{place || ''}</span>
              {text}
            </PanelButton>
          );
        })}
      </div>
    </PanelFrame>
  );
}
