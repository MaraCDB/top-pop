import { ANIMALS, PIECE_PLACES, type Animal, type PiecePlace } from './names';
import type { GameState } from './state';

export const PIECE_COST = 2;
export const MAX_TICKETS = 99999;

export interface Wardrobe {
  tickets: number;
  lastTicketDay: string | null;
  pieces: string[];
}

export const NEW_WARDROBE: Wardrobe = { tickets: 0, lastTicketDay: null, pieces: [] };

/**
 * Names the piece that an animal has for one place of the body.
 */
export const pieceId = (animal: Animal, place: PiecePlace): string => `${animal}-${place}`;

export const ALL_PIECES: readonly string[] = ANIMALS.flatMap((animal) => PIECE_PLACES.map((place) => pieceId(animal, place)));

const DAYS_A_REMEMBERED_DAY_MAY_BE_AHEAD = 2;
const MILLISECONDS_A_DAY = 86_400_000;

const romeDate = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' });

/**
 * Gives the day that it is in Italy at that moment, as `YYYY-MM-DD`, wherever the device is.
 */
export function romeDayKey(date: Date): string {
  const parts = Object.fromEntries(romeDate.formatToParts(date).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

const dayNumber = (day: string): number => Date.parse(`${day}T00:00:00Z`) / MILLISECONDS_A_DAY;

/**
 * Gives the ticket of the day: one when the day in Italy is after the last one collected.
 * A remembered day more than 2 days ahead comes back to today without a ticket. When nothing changes the same state comes back.
 */
export function collectTicket(state: GameState, date: Date): GameState {
  const { wardrobe } = state;
  const today = romeDayKey(date);
  const daysAhead = wardrobe.lastTicketDay === null ? -1 : dayNumber(wardrobe.lastTicketDay) - dayNumber(today);
  if (daysAhead >= 0 && daysAhead <= DAYS_A_REMEMBERED_DAY_MAY_BE_AHEAD) return state;
  const tickets = daysAhead < 0 ? Math.min(wardrobe.tickets + 1, MAX_TICKETS) : wardrobe.tickets;
  return { ...state, wardrobe: { ...wardrobe, tickets, lastTicketDay: today } };
}

/**
 * Takes a piece for its cost in tickets. An unknown piece, one already taken or too few tickets give the same state back.
 */
export function buyPiece(state: GameState, id: string): GameState {
  const { wardrobe } = state;
  if (!ALL_PIECES.includes(id) || wardrobe.pieces.includes(id) || wardrobe.tickets < PIECE_COST) return state;
  return { ...state, wardrobe: { ...wardrobe, tickets: wardrobe.tickets - PIECE_COST, pieces: [...wardrobe.pieces, id] } };
}

/**
 * Lists the animals whose three pieces are all among the given ones.
 */
export function completeAnimals(pieces: readonly string[]): Animal[] {
  return ANIMALS.filter((animal) => PIECE_PLACES.every((place) => pieces.includes(pieceId(animal, place))));
}

const isTicketCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MAX_TICKETS;

function isRealDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

/**
 * Builds the tickets and pieces of the save from an untrusted value, without ever refusing it.
 * Each broken field goes back to its starting value; the pieces keep the known ones, once each.
 */
export function repairWardrobe(value: unknown): Wardrobe {
  if (typeof value !== 'object' || value === null) return NEW_WARDROBE;
  const { tickets, lastTicketDay, pieces } = value as Record<string, unknown>;
  return {
    tickets: isTicketCount(tickets) ? tickets : NEW_WARDROBE.tickets,
    lastTicketDay: isRealDay(lastTicketDay) ? lastTicketDay : NEW_WARDROBE.lastTicketDay,
    pieces: Array.isArray(pieces) ? [...new Set<string>(pieces.filter((id) => ALL_PIECES.includes(id)))] : NEW_WARDROBE.pieces,
  };
}
