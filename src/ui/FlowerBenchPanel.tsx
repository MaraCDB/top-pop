import { useState } from 'preact/hooks';
import type { Catalog } from '../core/sheets';
import { ChoicePanel } from './ChoicePanel';
import type { PanelControls } from './PanelFrame';
import { useReturnFocus } from './use-return-focus';

interface FlowerBenchPanelProps {
  texts: Catalog['texts'];
  controls: PanelControls;
  onPlay: () => void;
  onRestart: () => void;
  onClose: () => void;
}

/**
 * What Vasco asks at the bench when flowers are already growing: play with them, or start again after a confirmation. Closing changes nothing and gives the focus back.
 */
export function FlowerBenchPanel({ texts, controls, onPlay, onRestart, onClose }: FlowerBenchPanelProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const forgetOpener = useReturnFocus();
  const shared = { texts, controls, title: texts['flowers-title'], onClose };
  const leaveFor = (openGame: () => void) => {
    forgetOpener();
    openGame();
  };
  if (isConfirming) {
    const options = [
      { id: 'keep', text: texts['flowers-keep'] },
      { id: 'restart', text: texts['flowers-restart-confirm'] },
    ];
    return (
      <ChoicePanel
        key="confirmation"
        {...shared}
        question={texts['flowers-restart-question']}
        options={options}
        onChoose={(answer) => (answer === 'restart' ? leaveFor(onRestart) : setIsConfirming(false))}
      />
    );
  }
  const options = [
    { id: 'play', text: texts['flowers-play'] },
    { id: 'restart', text: texts['flowers-restart'] },
  ];
  return (
    <ChoicePanel
      key="question"
      {...shared}
      question={texts['flowers-question']}
      options={options}
      onChoose={(answer) => (answer === 'play' ? leaveFor(onPlay) : setIsConfirming(true))}
    />
  );
}
