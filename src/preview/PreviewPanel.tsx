import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Game } from '../app/game';
import { dayKey, seasonOf } from '../core/calendar';
import { rollStatus } from '../core/rules';
import type { Catalog, StorySheet } from '../core/sheets';
import type { GameState } from '../core/state';
import { chooseDay, goToPoint, previewClock, restart, setPieceChoice, type PieceChoice } from './session';

const SEASONS = [
  { id: 'spring', name: 'Primavera', monthDay: '04-15' },
  { id: 'summer', name: 'Estate', monthDay: '07-15' },
  { id: 'autumn', name: 'Autunno', monthDay: '10-15' },
  { id: 'winter', name: 'Inverno', monthDay: '01-15' },
];
const TIMES = [
  { time: 'day', name: 'Giorno' },
  { time: 'night', name: 'Notte' },
] as const;
const PIECE_CHOICES: { choice: PieceChoice; name: string }[] = [
  { choice: 'locked', name: 'Chiuso' },
  { choice: 'ready', name: 'Rotolo pronto' },
  { choice: 'open', name: 'Aperto' },
];
const CHAPTER_END = '*';
const SHOWN_KEYS = ['stories', 'unrolled', 'time', 'albumDay'] as const;

function useShownState(game: Game): GameState {
  const [state, setState] = useState(game.state);
  useLayoutEffect(
    () => game.subscribe(() => setState((shown) => (SHOWN_KEYS.every((key) => shown[key] === game.state[key]) ? shown : game.state))),
    [game],
  );
  return state;
}

function storyName({ residents, days }: Catalog, { id, kind, leader }: StorySheet): string {
  if (kind === 'finale') return 'Finale';
  if (kind === 'day') return `Giornata: ${Object.values(days).find((day) => day.story === id)?.name ?? id}`;
  return residents[leader]?.name ?? leader;
}

function DateSection() {
  const [day, setDay] = useState(() => dayKey(previewClock()));
  const season = seasonOf(previewClock());

  function show(next: string): void {
    setDay(next);
    chooseDay(next || null);
  }

  return (
    <fieldset>
      <legend>Data</legend>
      <label>
        Giorno
        <input type="date" value={day} onChange={({ currentTarget }) => show(currentTarget.value)} />
      </label>
      <div class="preview-row">
        {SEASONS.map(({ id, name, monthDay }) => (
          <button key={id} type="button" aria-pressed={season === id} onClick={() => show(`${previewClock().getFullYear()}-${monthDay}`)}>
            {name}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            chooseDay(null);
            setDay(dayKey(new Date()));
          }}
        >
          Oggi
        </button>
      </div>
    </fieldset>
  );
}

function StorySection({ game }: { game: Game }) {
  const [storyId, setStoryId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [stepId, setStepId] = useState('');
  const [message, setMessage] = useState('');
  const { catalog } = game;
  const stories = Object.values(catalog.stories);
  const story = stories.find(({ id }) => id === storyId) ?? stories[0];
  const chapter = story?.chapters.find(({ id }) => id === chapterId) ?? story?.chapters[0];
  const step = stepId === CHAPTER_END ? undefined : (chapter?.steps.find(({ id }) => id === stepId) ?? chapter?.steps[0]);

  function choose(set: (value: string) => void, value: string): void {
    set(value);
    setMessage('');
  }

  return (
    <fieldset>
      <legend>Punto della storia</legend>
      {chapter ? (
        <>
          <label>
            Storia
            <select value={story.id} onChange={({ currentTarget }) => choose(setStoryId, currentTarget.value)}>
              {stories.map((each) => (
                <option key={each.id} value={each.id}>
                  {storyName(catalog, each)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Capitolo
            <select value={chapter.id} onChange={({ currentTarget }) => choose(setChapterId, currentTarget.value)}>
              {story.chapters.map(({ id, title }, index) => (
                <option key={id} value={id}>{`${index + 1}. ${title}`}</option>
              ))}
            </select>
          </label>
          <label>
            Passo
            <select value={step?.id ?? CHAPTER_END} onChange={({ currentTarget }) => choose(setStepId, currentTarget.value)}>
              {chapter.steps.map(({ id, goal }, index) => (
                <option key={id} value={id}>{`${index + 1}. ${goal}`}</option>
              ))}
              <option value={CHAPTER_END}>Capitolo finito</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              const isThere = goToPoint(game, { story: story.id, chapter: chapter.id, step: step?.id });
              setMessage(isThere ? 'Fatto.' : 'Non riesco ad arrivare a quel punto.');
            }}
          >
            Vai a questo punto
          </button>
          <p role="status">{message}</p>
        </>
      ) : (
        <p>Nessuna storia nelle schede, per ora.</p>
      )}
    </fieldset>
  );
}

function Panel({ game, takesFocus, onClose }: { game: Game; takesFocus: boolean; onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const state = useShownState(game);
  const { catalog } = game;
  const rolledPieces = Object.values(catalog.pieces).filter(({ opens }) => Object.keys(opens).length > 0);
  const days = Object.values(catalog.days);

  useEffect(() => {
    if (takesFocus) closeButton.current?.focus();
  }, []);

  return (
    <section
      class="preview-panel"
      aria-label="Anteprima"
      tabIndex={-1}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape') onClose();
      }}
    >
      <div class="preview-header">
        <h2>Anteprima</h2>
        <button ref={closeButton} type="button" onClick={onClose}>
          Chiudi
        </button>
      </div>
      <DateSection />
      <fieldset>
        <legend>Ora</legend>
        <div class="preview-row">
          {TIMES.map(({ time, name }) => (
            <button key={time} type="button" aria-pressed={state.time === time} onClick={() => game.change((before) => (before.time === time ? before : { ...before, time }))}>
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Pezzi di città</legend>
        {rolledPieces.map(({ id, name }) => (
          <div key={id} class="preview-row" role="group" aria-label={name}>
            <span>{name}</span>
            {PIECE_CHOICES.map(({ choice, name: choiceName }) => (
              <button key={choice} type="button" aria-pressed={rollStatus(state, catalog, id) === choice} onClick={() => setPieceChoice(game, id, choice)}>
                {choiceName}
              </button>
            ))}
          </div>
        ))}
        {game.isCalm && <p>Con il movimento ridotto il rotolo si apre senza spettacolo.</p>}
      </fieldset>
      <StorySection game={game} />
      <fieldset>
        <legend>Giornata speciale</legend>
        {days.length > 0 ? (
          <label>
            Giornata
            <select
              value={state.albumDay ?? ''}
              onChange={({ currentTarget }) => {
                const albumDay = currentTarget.value || null;
                game.change((before) => ({ ...before, albumDay }));
              }}
            >
              <option value="">Quella della data</option>
              {days.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p>Nessuna giornata nelle schede, per ora.</p>
        )}
      </fieldset>
      <button type="button" onClick={() => restart(game)}>
        Ricomincia da capo
      </button>
    </section>
  );
}

/**
 * The panel of the author: date, time of day, pieces of the city, point of a story and special day, all read from the catalog. It closes to a small button.
 */
export function PreviewPanel({ game }: { game: Game }) {
  const [isOpen, setIsOpen] = useState(true);
  const toggle = useRef<HTMLButtonElement>(null);
  const hasBeenClosed = useRef(false);

  useEffect(() => {
    if (isOpen) return;
    hasBeenClosed.current = true;
    toggle.current?.focus();
  }, [isOpen]);

  if (isOpen) return <Panel game={game} takesFocus={hasBeenClosed.current} onClose={() => setIsOpen(false)} />;
  return (
    <button ref={toggle} type="button" class="preview-toggle" onClick={() => setIsOpen(true)}>
      Anteprima
    </button>
  );
}
