import type { PieceSheet, SeasonId, UnrollShow } from './sheets';

const SEASON_STARTS: { season: SeasonId; from: number }[] = [
  { season: 'winter', from: 1221 },
  { season: 'autumn', from: 923 },
  { season: 'summer', from: 621 },
  { season: 'spring', from: 321 },
];

/**
 * Returns the season of a day in local time: spring starts on 21 March, summer on 21 June, autumn on 23 September and winter on 21 December.
 */
export function seasonOf(date: Date): SeasonId {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  return SEASON_STARTS.find(({ from }) => day >= from)?.season ?? 'winter';
}

/**
 * Returns the show that opens a piece in a season: in winter its winter show, when it has one, otherwise the usual one. It is undefined when the piece opens without a show.
 */
export function chooseShow({ show, winterShow }: Pick<PieceSheet, 'show' | 'winterShow'>, season: SeasonId): UnrollShow | undefined {
  return season === 'winter' ? (winterShow ?? show) : show;
}

/**
 * Returns the day as `YYYY-MM-DD` in local time.
 */
export function dayKey(date: Date): string {
  const [month, day] = [date.getMonth() + 1, date.getDate()].map((value) => String(value).padStart(2, '0'));
  return `${date.getFullYear()}-${month}-${day}`;
}
