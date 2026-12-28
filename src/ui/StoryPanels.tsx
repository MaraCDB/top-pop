import { useLayoutEffect, useRef } from 'preact/hooks';
import type { StoryPlay } from '../app/use-story';
import type { Note } from '../core/hints';
import type { Catalog, Time } from '../core/sheets';
import { ChoicePanel } from './ChoicePanel';
import { ClosingPanel } from './ClosingPanel';
import { MissionNote } from './MissionNote';
import { OrderPanel } from './OrderPanel';
import type { PanelControls } from './PanelFrame';
import { TalkPanel } from './TalkPanel';

interface StoryPanelsProps {
  catalog: Catalog;
  controls: PanelControls;
  story: StoryPlay;
  onInstallAnswer: (wantsGame: boolean) => void;
}

const TIME_QUESTIONS: Record<Time, { title: string; question: string }> = {
  day: { title: 'is-night', question: 'change-to-day' },
  night: { title: 'is-day', question: 'change-to-night' },
};

function OpenPanel({ catalog, controls, story, onInstallAnswer, onLeave }: StoryPanelsProps & { onLeave: () => void }) {
  const { panel, notes, close, finishTalk, choose, changeTime, order, follow, openPuzzle, unroll, takeThere } = story;
  const { texts } = catalog;
  const shared = { texts, controls, onClose: close };
  switch (panel?.kind) {
    case 'talk':
      return <TalkPanel {...shared} title={panel.title} lines={panel.lines} onFinish={finishTalk} />;
    case 'choice':
      return <ChoicePanel {...shared} title={panel.title} question={panel.question} options={panel.options} onChoose={choose} />;
    case 'time': {
      const { title, question } = TIME_QUESTIONS[panel.needs];
      const options = [
        { id: 'yes', text: texts.yes },
        { id: 'not-now', text: texts['not-now'] },
      ];
      return (
        <ChoicePanel {...shared} title={texts[title]} question={texts[question]} options={options} onChoose={(answer) => (answer === 'yes' ? changeTime() : close())} />
      );
    }
    case 'order':
      return <OrderPanel {...shared} title={panel.title} prompt={panel.prompt} pieces={panel.pieces} wrongAnswers={panel.wrongAnswers} onOrder={order} />;
    case 'closing':
      return <ClosingPanel {...shared} title={panel.title} lines={panel.lines} />;
    case 'unroll': {
      const options = [
        { id: 'unroll', text: texts.unroll },
        { id: 'later', text: texts.later },
      ];
      return (
        <ChoicePanel {...shared} title={texts['rolled-zone']} question={panel.question} options={options} onChoose={(answer) => (answer === 'unroll' ? unroll() : close())} />
      );
    }
    case 'note': {
      const leaveFor = (note: Note) => {
        onLeave();
        takeThere(note);
      };
      return <MissionNote catalog={catalog} controls={controls} notes={notes} onTakeThere={leaveFor} onFollow={follow} onOpenPuzzle={openPuzzle} onClose={close} />;
    }
    case 'install': {
      const options = [
        { id: 'install', text: texts.install },
        { id: 'not-now', text: texts['not-now'] },
      ];
      return (
        <ChoicePanel
          {...shared}
          title={texts['install-title']}
          question={texts['install-question']}
          options={options}
          onChoose={(answer) => onInstallAnswer(answer === 'install')}
          onClose={() => onInstallAnswer(false)}
        />
      );
    }
    default:
      return null;
  }
}

/**
 * Shows the open panel of the stories, one after the other. When the last one closes the focus goes back to where it was before the first, unless the player leaves the note for a trip: then Enter must act on what they reach.
 */
export function StoryPanels(props: StoryPanelsProps) {
  const opener = useRef<Element | null>(document.activeElement);
  const forgetOpener = () => {
    opener.current = null;
  };
  useLayoutEffect(
    () => () => {
      const { current } = opener;
      if (current instanceof HTMLElement && current.isConnected) current.focus();
    },
    [],
  );
  return <OpenPanel key={props.story.turn} {...props} onLeave={forgetOpener} />;
}
