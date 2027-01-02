import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from './state';
import { ALL_PIECES, buyPiece, collectTicket, completeAnimals, MAX_TICKETS, NEW_WARDROBE, PIECE_COST, pieceId, repairWardrobe, romeDayKey, type Wardrobe } from './tickets';

const stateWith = (wardrobe: Partial<Wardrobe>): GameState => ({ ...newGame(), wardrobe: { ...NEW_WARDROBE, ...wardrobe } });
const noonOf = (day: string) => new Date(`${day}T11:00:00Z`);

describe('the pieces', () => {
  it('are one for each animal and place, and each costs 2 tickets', () => {
    expect(ALL_PIECES).toEqual(['cat-head', 'cat-body', 'cat-back']);
    expect(pieceId('cat', 'head')).toBe('cat-head');
    expect(PIECE_COST).toBe(2);
  });

  it('are none at the start, with no tickets and no day', () => {
    expect(newGame().wardrobe).toBe(NEW_WARDROBE);
    expect(NEW_WARDROBE).toEqual({ tickets: 0, lastTicketDay: null, pieces: [] });
  });
});

describe('romeDayKey', () => {
  it.each([
    ['2027-01-02T22:59:00Z', '2027-01-02'],
    ['2027-01-02T23:01:00Z', '2027-01-03'],
    ['2027-07-01T21:59:00Z', '2027-07-01'],
    ['2027-07-01T22:01:00Z', '2027-07-02'],
  ])('gives for %s the day %s of Rome, in winter and in summer', (moment, day) => {
    expect(romeDayKey(new Date(moment))).toBe(day);
  });
});

describe('collectTicket', () => {
  it('gives the first ticket at the first opening', () => {
    const before = newGame();

    expect(collectTicket(before, noonOf('2027-01-02'))).toEqual({ ...before, wardrobe: { tickets: 1, lastTicketDay: '2027-01-02', pieces: [] } });
    expect(before.wardrobe).toEqual({ tickets: 0, lastTicketDay: null, pieces: [] });
  });

  it('changes nothing the second time on the same day', () => {
    const state = stateWith({ tickets: 1, lastTicketDay: '2027-01-02' });

    expect(collectTicket(state, noonOf('2027-01-02'))).toBe(state);
  });

  it('gives one ticket the day after, keeping the pieces', () => {
    const state = stateWith({ tickets: 1, lastTicketDay: '2027-01-02', pieces: ['cat-head'] });

    expect(collectTicket(state, noonOf('2027-01-03')).wardrobe).toEqual({ tickets: 2, lastTicketDay: '2027-01-03', pieces: ['cat-head'] });
  });

  it('counts the day of Rome and not the one of the clock', () => {
    const state = stateWith({ tickets: 1, lastTicketDay: '2027-01-02' });

    expect(collectTicket(state, new Date('2027-01-02T22:59:00Z'))).toBe(state);
    expect(collectTicket(state, new Date('2027-01-02T23:01:00Z')).wardrobe).toMatchObject({ tickets: 2, lastTicketDay: '2027-01-03' });
  });

  it('gives only one ticket after 5 days away', () => {
    const state = stateWith({ tickets: 1, lastTicketDay: '2027-01-02' });

    expect(collectTicket(state, noonOf('2027-01-07')).wardrobe).toMatchObject({ tickets: 2, lastTicketDay: '2027-01-07' });
  });

  it('never goes over the most tickets', () => {
    const state = stateWith({ tickets: MAX_TICKETS, lastTicketDay: '2027-01-02' });

    expect(MAX_TICKETS).toBe(99999);
    expect(collectTicket(state, noonOf('2027-01-03')).wardrobe).toMatchObject({ tickets: 99999, lastTicketDay: '2027-01-03' });
  });

  it.each(['2027-01-09', '2027-01-08'])('changes nothing when the date goes back to %s, up to 2 days', (day) => {
    const state = stateWith({ tickets: 3, lastTicketDay: '2027-01-10' });

    expect(collectTicket(state, noonOf(day))).toBe(state);
  });

  it('brings the remembered day back without a ticket when it is 3 days ahead, then gives one the day after', () => {
    const state = stateWith({ tickets: 3, lastTicketDay: '2027-01-10' });

    const back = collectTicket(state, noonOf('2027-01-07'));

    expect(back.wardrobe).toEqual({ tickets: 3, lastTicketDay: '2027-01-07', pieces: [] });
    expect(collectTicket(back, noonOf('2027-01-08')).wardrobe).toMatchObject({ tickets: 4, lastTicketDay: '2027-01-08' });
  });
});

describe('buyPiece', () => {
  it('takes a piece for 2 tickets', () => {
    const state = stateWith({ tickets: 2, lastTicketDay: '2027-01-02' });

    expect(buyPiece(state, 'cat-head')).toEqual({ ...state, wardrobe: { tickets: 0, lastTicketDay: '2027-01-02', pieces: ['cat-head'] } });
    expect(state.wardrobe.pieces).toEqual([]);
  });

  it.each([
    ['there is only 1 ticket', { tickets: 1 }, 'cat-head'],
    ['the piece does not exist', { tickets: 2 }, 'cat-wing'],
    ['the piece is already taken', { tickets: 2, pieces: ['cat-head'] }, 'cat-head'],
  ])('changes nothing when %s', (_, wardrobe, id) => {
    const state = stateWith(wardrobe);

    expect(buyPiece(state, id)).toBe(state);
  });
});

describe('completeAnimals', () => {
  it('lists an animal only when all its three pieces are there', () => {
    expect(completeAnimals(['cat-head', 'cat-body'])).toEqual([]);
    expect(completeAnimals(['cat-head', 'cat-body', 'cat-back'])).toEqual(['cat']);
  });
});

describe('repairWardrobe', () => {
  it('keeps a wardrobe that is right', () => {
    const wardrobe = { tickets: 99999, lastTicketDay: '2028-02-29', pieces: ['cat-back', 'cat-head'] };

    expect(repairWardrobe(wardrobe)).toEqual(wardrobe);
  });

  it.each([
    [{ tickets: -3 }],
    [{ tickets: NaN }],
    [{ tickets: 1e9 }],
    [{ tickets: 2.5 }],
    [{ tickets: '2' }],
    [{ pieces: 'cat-head' }],
    [{ lastTicketDay: '2027-13-40' }],
    [{ lastTicketDay: '2027-02-30' }],
    [{ lastTicketDay: '2027-1-2' }],
    [{ lastTicketDay: 20270102 }],
    [null],
    [undefined],
    ['wardrobe'],
    [[]],
  ])('gives the starting values for %j', (value) => {
    expect(repairWardrobe(value)).toEqual(NEW_WARDROBE);
  });

  it('keeps each known piece once', () => {
    expect(repairWardrobe({ pieces: ['cat-head', 'cat-head', 'x'] })).toEqual({ ...NEW_WARDROBE, pieces: ['cat-head'] });
  });

  it('keeps the right fields beside a broken one', () => {
    expect(repairWardrobe({ tickets: 4, lastTicketDay: 'today', pieces: ['cat-body', 7] })).toEqual({ tickets: 4, lastTicketDay: null, pieces: ['cat-body'] });
  });
});
