import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Note, StoryNote } from '../core/hints';
import type { Catalog } from '../core/sheets';
import { keepFocus } from './keep-focus';
import { PanelButton } from './PanelButton';
import { PANEL_TEXT, PanelFrame, type PanelControls } from './PanelFrame';
import { tapWithSecondFinger } from './second-finger';
import { useTapSettle } from './use-tap-settle';

interface MissionNoteProps {
  catalog: Catalog;
  controls: PanelControls;
  notes: Note[];
  onTakeThere: (note: Note) => void;
  onFollow: (story: string) => void;
  onOpenPuzzle: (story: string) => void;
  onClose: () => void;
}

/**
 * The button that opens the mission note, always on the screen during the game. While a panel is open it is hidden but not removed, so that it can have the focus back.
 */
export function NoteButton({ texts, isHidden, onOpen }: { texts: Catalog['texts']; isHidden: boolean; onOpen: () => void }) {
  return (
    <button type="button" class="note-button" hidden={isHidden} aria-label={texts.missions} onMouseDown={keepFocus} onClick={onOpen} onTouchEnd={tapWithSecondFinger(onOpen)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3" />
      </svg>
    </button>
  );
}

function helpText({ residents, texts }: Catalog, help: NonNullable<StoryNote['waitsFor']>): string {
  return 'resident' in help ? texts['help-first'].replace('{name}', () => residents[help.resident].name) : texts['unroll-first'];
}

/**
 * The mission note: the open stories with their goal and hint, whom to help for the ones that wait, and the pieces ready to unroll. From here the player follows another story, opens a puzzle again and is taken where the story goes on. A screen reader says at once the text of the first one that can go on now, whose button has the focus; when all of them wait, the text of the first. The button that follows a story keeps the focus while its entry moves to the top.
 */
export function MissionNote({ catalog, controls, notes, onTakeThere, onFollow, onOpenPuzzle, onClose }: MissionNoteProps) {
  const { texts, residents } = catalog;
  const [followed] = notes.flatMap((note) => (note.kind === 'story' && note.isFollowed ? [note.story] : []));
  const settle = useTapSettle(followed ?? '');
  const canChoose = notes.filter((note) => note.kind === 'story' && !note.waitsFor).length > 1;
  const describingIndex = Math.max(0, notes.findIndex((note) => note.kind === 'roll' || !note.waitsFor));
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    if (!list.current!.contains(document.activeElement)) list.current!.querySelector<HTMLElement>('.followed [aria-pressed]')?.focus();
  }, [followed]);
  const takeThere = (note: Note) => (
    <PanelButton look="btn main" onTap={settle(() => onTakeThere(note))}>
      {texts['take-me-there']}
    </PanelButton>
  );

  return (
    <PanelFrame controls={controls} title={texts.missions} closeLabel={texts.close} describedBy={PANEL_TEXT} onClose={settle(onClose)}>
      {notes.length === 0 && <p id={PANEL_TEXT}>{texts['no-missions']}</p>}
      <ul ref={list} class="notes">
        {notes.map((note, index) => {
          const textId = index === describingIndex ? PANEL_TEXT : undefined;
          if (note.kind === 'roll') {
            return (
              <li key={`roll ${note.piece}`}>
                <h3>{texts['rolled-zone']}</h3>
                <p id={textId}>{texts['roll-ready']}</p>
                <div class="panel-actions">{takeThere(note)}</div>
              </li>
            );
          }
          const { story, resident, title, goal, hint, isFollowed, waitsFor, hasPuzzle } = note;
          return (
            <li key={story} class={isFollowed ? 'followed' : undefined}>
              <h3>
                {residents[resident].name}: {title}
              </h3>
              {waitsFor ? (
                <p id={textId}>{helpText(catalog, waitsFor)}</p>
              ) : (
                <>
                  <p id={textId}>
                    <strong>{goal}</strong> {hint}
                  </p>
                  <div class="panel-actions">
                    {takeThere(note)}
                    {hasPuzzle && <PanelButton onTap={settle(() => onOpenPuzzle(story))}>{texts['open-puzzle']}</PanelButton>}
                    {canChoose && (
                      <PanelButton isPressed={isFollowed} onTap={settle(() => onFollow(story))}>
                        {texts[isFollowed ? 'followed' : 'follow']}
                      </PanelButton>
                    )}
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </PanelFrame>
  );
}
