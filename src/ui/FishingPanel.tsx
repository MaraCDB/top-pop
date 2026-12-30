import type { RefObject } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Game } from '../app/game';
import { addCatch, castLine, countCatches, NOT_FISHING, pull, tickFishing, type Fishing } from '../core/fishing';
import { CatchDrawing } from './CatchDrawing';
import { keepFocus } from './keep-focus';
import { PanelButton } from './PanelButton';
import { PANEL_TEXT, PanelFrame, type PanelControls } from './PanelFrame';
import { tapWithSecondFinger } from './second-finger';
import { useTapSettle } from './use-tap-settle';

interface FishingPanelProps {
  game: Pick<Game, 'catalog' | 'state' | 'isCalm' | 'change'>;
  controls: PanelControls;
  passTime: RefObject<((milliseconds: number) => void) | null>;
  onClose: () => void;
  random?: () => number;
}

const LONGEST_STEP = 0.25;
const BUTTON_TEXT = { idle: 'cast-line', waiting: 'wait', bite: 'pull', missed: 'cast-line', caught: 'cast-line' };
const PHASE_TEXT = { idle: 'fishing-start', waiting: 'fishing-wait', missed: 'fishing-missed' };

function FloatDrawing({ phase, isCalm }: { phase: Fishing['phase']; isCalm: boolean }) {
  return (
    <svg class={`float-drawing ${phase}${isCalm ? '' : ' moving'}`} viewBox="0 0 320 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M0 0h320v170H0z" fill="#d9f0f6" stroke="none" />
      <circle cx="58" cy="38" r="17" fill="#ffc629" />
      <path d="M206 46a11 11 0 0 1 4-21 17 17 0 0 1 32-2 12 12 0 0 1 7 23z" fill="#fff" />
      <path d="M0 92h320v78H0z" fill="#16918d" stroke="none" />
      <g class="float">
        <path class="fishing-line" d="M160 74V-90" fill="none" />
        <path d="M160 64v14" fill="none" stroke-width="5" />
        <path d="M144 94a16 16 0 0 1 32 0z" fill="#ef4f3c" />
        <path d="M144 94a16 16 0 0 0 32 0z" fill="#fff" />
      </g>
      <path d="M-40 98q20-10 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0v80H-40z" fill="#16918d" fill-opacity=".88" />
      <path d="M26 124q9-6 18 0t18 0M118 146q9-6 18 0t18 0M238 128q9-6 18 0t18 0" fill="none" stroke="#d9f0f6" />
      {(phase === 'bite' || phase === 'missed') && (
        <g fill="none" stroke="#fff">
          <ellipse cx="160" cy="100" rx="30" ry="6" />
          <ellipse cx="160" cy="100" rx="54" ry="11" />
        </g>
      )}
      {phase === 'bite' && <path d="M104 90l-18-8M96 104l-20 2M216 90l18-8M224 104l20 2" fill="none" stroke="#fff" stroke-width="5" />}
    </svg>
  );
}

/**
 * Fishing at the end of the pier: one button throws the line and pulls it, and has the focus from the start and after every press of it. A key held down never pulls. What is caught goes into the album at once, so that leaving loses nothing.
 * The page calls `passTime` with the milliseconds of every frame of its loop: the panel has no clock of its own. A long pause of the page counts as a short step.
 */
export function FishingPanel({ game, controls, passTime, onClose, random = Math.random }: FishingPanelProps) {
  const { catalog, isCalm } = game;
  const { texts, catches } = catalog;
  const fishing = useRef(NOT_FISHING);
  const [{ phase, catchId }, setShown] = useState(NOT_FISHING);
  const [haul, setHaul] = useState({ size: 0, isNew: false });
  const settle = useTapSettle(String(haul.size));
  const bigButton = useRef<HTMLButtonElement>(null);
  const caught = catchId === null ? null : catches[catchId];

  function goTo(next: Fishing): void {
    const hasChanged = next.phase !== fishing.current.phase;
    fishing.current = next;
    if (hasChanged) setShown(next);
  }

  const play = settle(() => {
    const { phase: present, left } = fishing.current;
    if (present === 'waiting' || (present === 'missed' && left > 0)) return;
    if (present !== 'bite') {
      goTo(castLine(random));
      return;
    }
    const next = pull(fishing.current, game.state, catalog, random);
    const id = next.catchId!;
    setHaul({ size: haul.size + 1, isNew: !game.state.album.catches.includes(id) });
    game.change((state) => addCatch(state, id));
    goTo(next);
  });

  const press = () => {
    bigButton.current!.focus();
    play();
  };

  const pressWithSpace = (event: KeyboardEvent) => {
    if (event.key !== ' ') return;
    event.preventDefault();
    if (event.type === 'keydown' && !event.repeat) press();
  };

  useLayoutEffect(() => {
    passTime.current = (milliseconds) => goTo(tickFishing(fishing.current, Math.min(milliseconds / 1000, LONGEST_STEP), game.isCalm));
    return () => {
      passTime.current = null;
    };
  }, [game, passTime]);

  return (
    <PanelFrame controls={controls} title={texts.fish} describedBy={phase === 'idle' ? PANEL_TEXT : undefined} onClose={onClose}>
      <div class="fishing">
        <div class="fishing-stage">{caught ? <CatchDrawing name={caught.drawing} /> : <FloatDrawing phase={phase} isCalm={isCalm} />}</div>
        <div id={PANEL_TEXT} class="fishing-words" role="status">
          {phase === 'bite' && <strong class="fishing-pull">{texts.pull}</strong>}
          {phase !== 'bite' && phase !== 'caught' && <p>{texts[PHASE_TEXT[phase]]}</p>}
          {caught && (
            <>
              <p class="catch-title">
                <strong>{caught.name}</strong> <span class={haul.isNew ? 'catch-badge new' : 'catch-badge'}>{texts[haul.isNew ? 'new-catch' : 'known-catch']}</span>
              </p>
              <p>{caught.text}</p>
              <p>
                {texts['back-in-the-sea']} <span class="catches-count">{countCatches(texts['catches-count'], game.state, catalog)}</span>
              </p>
            </>
          )}
        </div>
        <div class="fishing-actions">
          <button
            ref={bigButton}
            type="button"
            class="btn main fishing-button"
            aria-disabled={phase === 'waiting'}
            onMouseDown={keepFocus}
            onClick={press}
            onTouchEnd={tapWithSecondFinger(press)}
            onKeyDown={pressWithSpace}
            onKeyUp={pressWithSpace}
          >
            {texts[BUTTON_TEXT[phase]]}
          </button>
          <PanelButton onTap={onClose}>{texts['stop-fishing']}</PanelButton>
        </div>
      </div>
    </PanelFrame>
  );
}
