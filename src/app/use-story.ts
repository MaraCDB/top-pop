import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { createHintClock, missionNotes, type Note, type StoryNote } from '../core/hints';
import { unrollPiece } from '../core/rules';
import type { Spot } from '../core/sheets';
import { visibleSigns, type Sign } from '../core/signs';
import type { GameState } from '../core/state';
import { currentStep, helpTarget } from '../core/story';
import type { World, WorldEvent } from '../scene/world';
import type { Controls } from './controls';
import type { Game } from './game';
import { interactWithRoll, interactWithStory, type Interaction } from './interactions';
import { panelsAfter, type Panel } from './panels';

export interface StoryPlay {
  panel: Panel | null;
  turn: number;
  signs: Sign[];
  notes: Note[];
  followed: StoryNote | null;
  play(interaction: Interaction): void;
  openNote(): void;
  close(): void;
  finishTalk(): void;
  choose(option: string): void;
  changeTime(): void;
  order(pieces: string[]): void;
  follow(story: string): void;
  openPuzzle(story: string): void;
  unroll(): void;
  goToSign(sign: Sign): void;
  takeThere(note: Note): void;
  countPlay(ms: number, isPlaying: boolean): void;
}

const MAX_FRAME_SECONDS = 1;
const STORY_KEYS = ['stories', 'followed', 'time', 'unrolled'] as const;

const isFollowedNote = (note: Note): note is StoryNote => note.kind === 'story' && note.isFollowed;

function useStoryState(game: Game): GameState {
  const [state, setState] = useState(game.state);
  useLayoutEffect(() => {
    const update = () => setState((shown) => (STORY_KEYS.every((key) => shown[key] === game.state[key]) ? shown : game.state));
    update();
    return game.subscribe(update);
  }, [game]);
  return state;
}

/**
 * Plays the stories on the screen: `panel` is the open one, the first of a queue that the events of the game fill, and it is shown only while the screen is `playing`; `turn` changes with each new one. Opening one stops the player and releases what is held down. Until the closing panel of a chapter is dismissed, whoever took part in its last step stays in the scene.
 * `signs`, `notes` and `followed`, the note of the followed story, change only with the stories, the time of day and the open pieces.
 * A talk goes to the story when its last line is closed with `finishTalk`; `close` leaves everything as it was. `goToSign` and `takeThere` follow the story and take the player to the guide of the step, where the resident is in sight: on arrival the story goes on, or the roll asks, by itself, unless the player went elsewhere.
 * `unroll` opens the piece of the panel and saves at once; only then the world shows it, unless the save has failed because another page is ahead.
 * `countPlay` receives the milliseconds of every frame and shows the second hint after enough real play on the same step.
 */
export function useStory(game: Game, world: World | null, controls: Controls, screen: string): StoryPlay {
  const { catalog } = game;
  const [panels, setPanels] = useState<Panel[]>([]);
  const queue = useRef(panels);
  const turn = useRef(0);
  const errand = useRef<{ spot: Spot; arrive: () => Interaction | null } | null>(null);
  const [hintClock] = useState(createHintClock);
  const state = useStoryState(game);
  const signs = useMemo(() => visibleSigns(state, catalog), [state, catalog]);
  const notes = useMemo(() => missionNotes(state, catalog), [state, catalog]);
  const followed = notes.find(isFollowedNote) ?? null;
  const followedStep = followed && currentStep(state, catalog, followed.story)?.id;
  const panel = (screen === 'playing' && panels[0]) || null;

  function show(next: Panel[]): void {
    if (queue.current.length === 0 && next.length > 0) {
      controls.releaseAll();
      world?.goTo(world.status.where);
    }
    queue.current = next;
    world?.holdCast(next.some(({ kind }) => kind === 'closing'));
    setPanels(next);
  }

  function replacePanel(...next: Panel[]): boolean {
    const [open, ...others] = queue.current;
    if (!open || open !== panel) return false;
    turn.current += 1;
    show([...next, ...others]);
    return true;
  }

  function play({ panel: next, action }: Interaction): void {
    if (next) show([...queue.current, next]);
    if (action) game.story(action);
  }

  function playStory(story: string): void {
    const interaction = interactWithStory(story, game.state, catalog);
    if (interaction) play(interaction);
  }

  function travel(spot: Spot, arrive: () => Interaction | null): void {
    errand.current = { spot, arrive };
    world?.travelTo(spot);
  }

  const travelForStory = (spot: Spot, story: string) => travel(spot, () => interactWithStory(story, game.state, catalog));
  const travelForRoll = (spot: Spot, piece: string) => travel(spot, () => interactWithRoll(piece, game.state, catalog));

  function handleWorldEvent(event: WorldEvent): void {
    if (event.type !== 'travelled' || event.spot !== errand.current?.spot) return;
    const { arrive } = errand.current;
    errand.current = null;
    const interaction = queue.current.length === 0 ? arrive() : null;
    if (interaction) play(interaction);
  }

  const latestHandler = useRef(handleWorldEvent);
  latestHandler.current = handleWorldEvent;
  useLayoutEffect(() => world?.on((event) => latestHandler.current(event)), [world]);

  const latestShow = useRef(show);
  latestShow.current = show;
  useLayoutEffect(() => game.onEvent((event) => latestShow.current(panelsAfter(queue.current, event, game.state, catalog))), [game]);

  useLayoutEffect(() => {
    if (screen === 'stale') show([]);
  }, [screen]);

  useLayoutEffect(() => hintClock.reset(), [hintClock, followed?.story, followedStep]);

  return {
    panel,
    turn: turn.current,
    signs,
    notes,
    followed,
    play,
    openNote() {
      if (queue.current.length === 0) show([{ kind: 'note' }]);
    },
    close: () => void replacePanel(),
    finishTalk() {
      if (replacePanel() && panel?.kind === 'talk' && panel.action) game.story(panel.action);
    },
    choose(option) {
      if (panel?.kind !== 'choice') return;
      const { story, title, options } = panel;
      const reply = options.find(({ id }) => id === option)?.reply ?? '';
      if (replacePanel({ kind: 'talk', title, lines: [reply], action: null })) game.story({ type: 'choose', story, option });
    },
    changeTime() {
      if (panel?.kind !== 'time' || !replacePanel()) return;
      game.change((before) => ({ ...before, time: panel.needs }));
      playStory(panel.story);
    },
    order(pieces) {
      if (panel?.kind === 'order') game.story({ type: 'order', story: panel.story, pieces });
    },
    follow: (story) => game.story({ type: 'follow', story }),
    openPuzzle(story) {
      if (replacePanel()) playStory(story);
    },
    unroll() {
      if (panel?.kind !== 'unroll' || !replacePanel()) return;
      const { piece } = panel;
      game.change((before) => unrollPiece(before, catalog, piece));
      if (game.saveStatus !== 'stale') world?.unroll(piece);
    },
    goToSign(sign) {
      if (sign.kind === 'roll') {
        travelForRoll(sign.spot, sign.piece);
        return;
      }
      game.story({ type: 'follow', story: sign.story });
      travelForStory(helpTarget(game.state, catalog, sign.story)?.spot ?? sign.spot, sign.story);
    },
    takeThere(note) {
      if (!replacePanel()) return;
      if (note.kind === 'roll') {
        const sign = signs.find((candidate) => candidate.kind === 'roll' && candidate.piece === note.piece);
        if (sign) travelForRoll(sign.spot, note.piece);
        return;
      }
      const { story } = note;
      const target = helpTarget(game.state, catalog, story);
      if (!target) return;
      game.story({ type: 'follow', story });
      game.change((before) => (target.time === null || target.time === before.time ? before : { ...before, time: target.time }));
      travelForStory(target.spot, story);
    },
    countPlay(ms, isPlaying) {
      if (hintClock.tick(Math.min(ms / 1000, MAX_FRAME_SECONDS), isPlaying && !document.hidden) && followed) game.story({ type: 'moreHelp', story: followed.story });
    },
  };
}
