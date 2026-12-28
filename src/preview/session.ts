import type { Game } from '../app/game';
import { playUntil, type ChapterRef } from '../core/playthrough';
import { isAreaOpen, type rollStatus } from '../core/rules';
import type { Catalog, Condition, PieceSheet } from '../core/sheets';
import { visibleSigns } from '../core/signs';
import { newGame, type GameState } from '../core/state';
import { SAVE_KEY } from '../save/storage';

export const PREVIEW_KEY = 'top-pop:preview';

export type PieceChoice = ReturnType<typeof rollStatus>;

const PREFIX = `${PREVIEW_KEY}:`;
const FORCED_CONDITIONS: Record<Exclude<PieceChoice, 'open'>, Condition> = {
  locked: { cityLevel: Number.MAX_SAFE_INTEGER },
  ready: { cityLevel: 0 },
};

const sheetConditions = new WeakMap<PieceSheet, Condition>();
let chosenDay: string | null = null;

/**
 * Wraps the storage of the browser so that the preview reads and writes only under `top-pop:preview`: the game asks for its usual keys and never reaches the real progress.
 */
export function previewStorage(storage: Storage | null): Storage | null {
  if (storage === null) return null;
  const previewKey = (key: string) => (key === SAVE_KEY ? PREVIEW_KEY : `${PREFIX}${key}`);
  const gameKeys = () =>
    Array.from({ length: storage.length }, (_, index) => storage.key(index) ?? '').flatMap((key) => {
      if (key === PREVIEW_KEY) return [SAVE_KEY];
      return key.startsWith(PREFIX) ? [key.slice(PREFIX.length)] : [];
    });
  return {
    get length() {
      return gameKeys().length;
    },
    key: (index) => gameKeys()[index] ?? null,
    getItem: (key) => storage.getItem(previewKey(key)),
    setItem: (key, value) => storage.setItem(previewKey(key), value),
    removeItem: (key) => storage.removeItem(previewKey(key)),
    clear: () => gameKeys().forEach((key) => storage.removeItem(previewKey(key))),
  };
}

/**
 * The clock of the preview: the real time of day on the chosen day, or on today when no day is chosen.
 */
export function previewClock(): Date {
  const now = new Date();
  if (chosenDay !== null) {
    const [year, month, day] = chosenDay.split('-').map(Number);
    now.setFullYear(year, month - 1, day);
  }
  return now;
}

/**
 * Moves the clock of the preview to a day written as `YYYY-MM-DD`, or back to today with `null`.
 */
export function chooseDay(day: string | null): void {
  chosenDay = day;
}

function restoreSheetConditions({ pieces }: Catalog): void {
  for (const sheet of Object.values(pieces)) sheet.opens = sheetConditions.get(sheet) ?? sheet.opens;
}

function apply(game: Game, next: GameState): void {
  game.change(() => ({
    ...next,
    stories: { ...next.stories },
    unrolled: [...next.unrolled],
    where: isAreaOpen(next, game.catalog, next.where.area) ? next.where : newGame().where,
  }));
}

function beginAgain({ player, settings, riding, time, where, albumDay }: GameState): GameState {
  return { ...newGame(), player, settings, riding, time, where, albumDay };
}

/**
 * Puts the game at a point of a story, playing from the beginning everything that the point waits for. It tells whether the point was reached; when it was not, the progress stays as it was.
 */
export function goToPoint(game: Game, target: ChapterRef & { step?: string }): boolean {
  restoreSheetConditions(game.catalog);
  try {
    apply(game, playUntil(game.catalog, beginAgain(game.state), target));
    return true;
  } catch (error) {
    console.warn(error);
    apply(game, game.state);
    return false;
  }
}

/**
 * Shows a piece still rolled up, ready to be unrolled by the player, who is taken in front of its roll, or already open. For the first two it replaces, only in the memory of this page, the condition of the sheet: the rules of the game stay the same.
 */
export function setPieceChoice(game: Game, piece: string, choice: PieceChoice): void {
  const sheet = game.catalog.pieces[piece];
  const sheetCondition = sheetConditions.get(sheet) ?? sheet.opens;
  sheetConditions.set(sheet, sheetCondition);
  sheet.opens = choice === 'open' ? sheetCondition : FORCED_CONDITIONS[choice];
  const others = game.state.unrolled.filter((id) => id !== piece);
  const next = { ...game.state, unrolled: choice === 'open' ? [...others, piece] : others };
  const roll = choice === 'ready' ? visibleSigns(next, game.catalog).find((sign) => sign.kind === 'roll' && sign.piece === piece) : undefined;
  apply(game, { ...next, where: roll?.spot ?? next.where });
}

/**
 * Goes back to a game just begun, with the pieces as their sheets say.
 */
export function restart(game: Game): void {
  restoreSheetConditions(game.catalog);
  apply(game, { ...beginAgain(game.state), where: newGame().where, albumDay: null });
}
