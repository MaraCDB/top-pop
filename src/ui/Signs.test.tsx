import { fireEvent, render, screen } from '@testing-library/preact';
import { Vector3 } from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { roomSize } from '../core/areas';
import type { PlaceSheet, Point, Spot } from '../core/sheets';
import type { Sign, StorySign } from '../core/signs';
import { exitOf, passageTo, visitPlace } from '../core/spots';
import { createFollowCamera } from '../scene/camera';
import type { World } from '../scene/world';
import { Signs } from './Signs';

const catalog = loadCatalog();
const inTown: Spot = { area: 'town', x: 3, z: 4 };
const inPark: Spot = { area: 'park', x: 1, z: 6 };
const stories = Object.fromEntries(['nilo', 'baker'].map((leader) => [leader, { id: leader, kind: 'resident' as const, leader, signObject: 'videotape' as const, chapters: [] }]));
const source = { ...catalog, stories };
const niloSign: StorySign = { kind: 'story', story: 'nilo', resident: 'nilo', object: 'videotape', spot: inTown, isFollowed: true, needs: null };
const bakerSign: StorySign = { ...niloSign, story: 'baker', resident: 'baker', isFollowed: false, needs: 'night' };
const rollSign: Sign = { kind: 'roll', piece: 'wood', object: 'roll', spot: inTown, isFollowed: false, needs: null };
const { home, park } = catalog.places;
const SIGN = { left: -29, top: -66, size: 58 };
const ARROW_REACH = 59;
const ARROW = [
  [29, -9],
  [40, -14],
  [ARROW_REACH, 0],
  [40, 14],
  [29, 9],
];
const ROOM_AT_390 = { screen: '390x844', width: 390, height: 813, limit: 677 };
const ROOM_AT_360 = { screen: '360x800', width: 360, height: 769, limit: 633 };
const ROOM_AT_1440 = { screen: '1440x900', width: 1050, height: 656, limit: 588 };
const entrances = [
  { ...ROOM_AT_390, place: home, player: { left: 175, top: 386, right: 215, bottom: 459 } },
  { ...ROOM_AT_390, place: park, player: { left: 174, top: 415, right: 216, bottom: 490 } },
  { ...ROOM_AT_360, place: home, player: { left: 161, top: 366, right: 199, bottom: 433 } },
  { ...ROOM_AT_360, place: park, player: { left: 161, top: 392, right: 199, bottom: 462 } },
  { ...ROOM_AT_1440, place: home, player: { left: 484, top: 333, right: 566, bottom: 476 } },
  { ...ROOM_AT_1440, place: park, player: { left: 412, top: 357, right: 489, bottom: 490 } },
].map((entrance) => ({ ...entrance, name: entrance.place.id }));

interface Rectangle {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const gapBetween = (first: Rectangle, second: Rectangle) =>
  Math.max(first.left - second.right, second.left - first.right, first.top - second.bottom, second.top - first.bottom);

const grown = ({ left, top, right, bottom }: Rectangle, by: number): Rectangle => ({ left: left - by, top: top - by, right: right + by, bottom: bottom + by });

type Corner = Pick<Rectangle, 'left' | 'top'>;

const cornersOf = ({ left, top, right, bottom }: Rectangle): Corner[] => [{ left, top }, { left: right, top }, { left: right, top: bottom }, { left, top: bottom }];

function areApart(first: Corner[], second: Corner[]): boolean {
  return [first, second].some((shape) =>
    shape.some((corner, index) => {
      const next = shape[(index + 1) % shape.length];
      const spread = (other: Corner[]) => other.map(({ left, top }) => left * (corner.top - next.top) + top * (next.left - corner.left));
      const [ofFirst, ofSecond] = [spread(first), spread(second)];
      return Math.max(...ofFirst) < Math.min(...ofSecond) || Math.max(...ofSecond) < Math.min(...ofFirst);
    }),
  );
}

describe('Signs', () => {
  const onSign = vi.fn();
  const project = vi.fn<World['project']>();
  const placeSigns = { current: null as (() => void) | null };
  const show = (signs: Sign[], isCalm = false, status: Partial<World['status']> = { where: inTown, view: 'city' }) => {
    const world = { status: status as World['status'], project };
    render(<Signs catalog={source} signs={signs} world={world} isCalm={isCalm} placeSigns={placeSigns} onSign={onSign} />);
  };
  const button = (name: string) => screen.getByLabelText(name);
  const inHome: Spot = { area: 'home', ...home.interior!.entry };
  const onBalcony: Spot = { area: 'home-balcony', x: 0, z: -1.2 };
  const rollsAt = (spots: Spot[]): Sign[] => spots.map((spot, index) => ({ ...rollSign, piece: `${index}`, spot }));

  const layOut = (place: PlaceSheet, { width, height, limit }: Pick<typeof ROOM_AT_390, 'width' | 'height' | 'limit'>, player: Point) => {
    const follower = createFollowCamera();
    follower.setView('room', roomSize(place));
    follower.resize(width / height);
    follower.follow(player, 0, false);
    const onScreen: World['project'] = ({ x, z }, above) => {
      const seen = new Vector3(x, above, z).project(follower.camera);
      return { left: ((seen.x + 1) / 2) * width, top: ((1 - seen.y) / 2) * height, visible: Math.max(Math.abs(seen.x), Math.abs(seen.y)) <= 1 };
    };
    project.mockImplementation(onScreen);
    const sizes = {
      sign: { offsetLeft: SIGN.left, offsetTop: SIGN.top, offsetWidth: SIGN.size, offsetHeight: SIGN.size },
      'sign-arrow': { offsetLeft: 0, offsetTop: 0, offsetWidth: ARROW_REACH, offsetHeight: 28 },
      'way-out-area': { offsetLeft: 3, offsetTop: 8, offsetWidth: width - 6, offsetHeight: limit - 8 },
      'sign-area': { offsetLeft: 60, offsetTop: 196, offsetWidth: width - 120, offsetHeight: height - 316 },
    };
    for (const property of ['offsetLeft', 'offsetTop', 'offsetWidth', 'offsetHeight'] as const) {
      vi.spyOn(HTMLElement.prototype, property, 'get').mockImplementation(function (this: HTMLElement) {
        return sizes[this.classList[0] as keyof typeof sizes][property];
      });
    }
    show([niloSign], false, { where: { area: place.id, ...player }, view: 'room' });

    const sign = button('Vai da Nilo');
    const [left, top] = sign.style.transform.match(/-?[\d.]+/g)!.map(Number);
    const half = SIGN.size / 2;
    const centre = { left: left + SIGN.left + half, top: top + SIGN.top + half };
    const angle = parseFloat(sign.style.getPropertyValue('--arrow'));
    const pulled = parseFloat(sign.style.getPropertyValue('--pulled'));
    const turned = ([along, aside]: number[]): Corner => ({
      left: centre.left + (along + pulled) * Math.cos(angle) - aside * Math.sin(angle),
      top: centre.top + (along + pulled) * Math.sin(angle) + aside * Math.cos(angle),
    });
    const exit = exitOf(place);
    const middle = onScreen(exit, 0);
    const side = centre.left > middle.left ? 'right' : 'left';
    const edge = onScreen({ ...exit, x: exit.x + (side === 'right' ? 1 : -1) }, 0);
    const tip = turned([ARROW_REACH, 0]);
    const offCourse = Math.atan2(middle.top - centre.top, middle.left - centre.left) - angle;
    return {
      bubble: { left: centre.left - half, top: centre.top - half, right: centre.left + half, bottom: centre.top + half },
      arrow: ARROW.map(turned),
      middle,
      side,
      isArrowShort: sign.classList.contains('short-arrow'),
      tilt: (Math.asin(Math.abs(Math.sin(angle))) * 180) / Math.PI,
      aimError: Math.abs(Math.atan2(Math.sin(offCourse), Math.cos(offCourse))),
      gapFromDoormat: side === 'right' ? tip.left - edge.left : edge.left - tip.left,
    };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    project.mockReturnValue({ left: 0, top: 0, visible: true });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(100);
  });

  it('has a button for each sign that says where it leads and the time to change to', () => {
    show([niloSign, bakerSign, rollSign]);
    fireEvent.click(button('Vai da Nilo'));
    fireEvent.click(button('Vai da Duilio, di notte'));
    fireEvent.click(button('Vai al rotolo pronto'));
    expect(onSign.mock.calls).toEqual([[niloSign], [bakerSign], [rollSign]]);
  });

  it('draws the screen of the cinema for the finale, and not the star of a story without a drawing', () => {
    const drawingOf = (object: StorySign['object']) => {
      const { unmount } = render(<Signs catalog={source} signs={[{ ...niloSign, object }]} world={{ status: { where: inTown, view: 'city' } as World['status'], project }} isCalm={false} placeSigns={placeSigns} onSign={onSign} />);
      const drawing = button('Vai da Nilo').innerHTML;
      unmount();
      return drawing;
    };

    expect(new Set(['videotape', 'screen', 'bench'].map((object) => drawingOf(object as StorySign['object']))).size).toBe(3);
  });

  it('names the resident who waits, also when the story belongs to another', () => {
    show([{ ...niloSign, resident: 'baker' }]);
    expect(button('Vai da Duilio')).toBeTruthy();
    expect(screen.queryByLabelText('Vai da Nilo')).toBeNull();
  });

  it('moves only the followed one, and not with the calm setting', () => {
    show([niloSign, bakerSign]);
    expect(button('Vai da Nilo').classList).toContain('moving');
    expect(button('Vai da Duilio, di notte').classList).not.toContain('moving');
  });

  it('stays still with the calm setting', () => {
    show([niloSign], true);
    expect(button('Vai da Nilo').classList).not.toContain('moving');
  });

  it('follows its point at every drawing, without a new render', () => {
    show([niloSign]);
    expect(button('Vai da Nilo').style.transform).toBe('translate(0px, 0px)');
    project.mockReturnValue({ left: 40, top: 30, visible: true });
    placeSigns.current!();
    expect(button('Vai da Nilo').style.transform).toBe('translate(40px, 30px)');
  });

  it('keeps the followed one at the edge when its point is out of sight, and hides the others', () => {
    project.mockReturnValue({ left: 900, top: 50, visible: false });
    show([niloSign, bakerSign]);
    const followed = button('Vai da Nilo');
    expect(followed.hidden).toBe(false);
    expect(followed.classList).toContain('at-edge');
    expect(followed.style.transform).toBe('translate(200px, 50px)');
    expect(button('Vai da Duilio, di notte').hidden).toBe(true);
  });

  it('keeps at the edge also a roll that is followed, and hides it when it is not', () => {
    project.mockReturnValue({ left: 900, top: 50, visible: false });
    show([{ ...rollSign, isFollowed: true }, { ...rollSign, piece: 'beach' }]);
    const [followed, other] = screen.getAllByLabelText('Vai al rotolo pronto');
    expect(followed.hidden).toBe(false);
    expect(followed.classList).toContain('at-edge');
    expect(other.hidden).toBe(true);
  });

  it('keeps every sign at the edge when its point is on the screen but under the controls', () => {
    project.mockReturnValue({ left: 300, top: 50, visible: true });
    show([niloSign, bakerSign]);
    const other = button('Vai da Duilio, di notte');
    expect(other.hidden).toBe(false);
    expect(other.classList).toContain('at-edge');
    expect(other.style.transform).toBe('translate(200px, 50px)');
  });

  it('is laid level with the doormat when it shows the way out of a room, and only then', () => {
    const spots = [inTown, inPark, { ...inHome, x: 2 }, onBalcony];
    show(rollsAt(spots), false, { where: inHome, view: 'room' });
    const exit = exitOf(home);
    const edge = { ...exit, x: exit.x + 1 };

    expect(project.mock.calls).toEqual([
      [exit, 0],
      [edge, 0],
      [exit, 0],
      [edge, 0],
      [spots[2], 4.2],
      [passageTo('home-balcony', inHome, catalog)!.front, 4.2],
    ]);
    expect(screen.getAllByLabelText('Vai al rotolo pronto').map((sign) => sign.classList.contains('at-edge'))).toEqual([true, true, false, false]);
  });

  it('leaves every sign where it was while the player goes down the stairs', () => {
    const spots = [{ ...inHome, x: 2 }, onBalcony, inTown];
    show(rollsAt(spots), false, { where: onBalcony, view: 'room' });
    const stairs = passageTo('town', onBalcony, catalog)!.front;

    expect(project.mock.calls).toEqual([
      [passageTo('home', onBalcony, catalog)!.front, 4.2],
      [onBalcony, 4.2],
      [stairs, 4.2],
    ]);
    expect(screen.getAllByLabelText('Vai al rotolo pronto').filter((sign) => sign.classList.contains('at-edge'))).toEqual([]);
  });

  it('keeps the way-out sign beside the doormat while the player climbs the stairs', () => {
    show([niloSign], false, { where: inHome, view: 'balcony' });
    const exit = exitOf(home);
    expect(project.mock.calls).toEqual([
      [exit, 0],
      [{ ...exit, x: exit.x + 1 }, 0],
    ]);
  });

  it('hides a way-out sign that is not followed when its point is out of sight', () => {
    project.mockReturnValue({ left: 900, top: 50, visible: false });
    show([bakerSign], false, { where: inHome, view: 'room' });
    expect(button('Vai da Duilio, di notte').hidden).toBe(true);
  });

  it('keeps over the stairs the sign of a way out seen from the balcony', () => {
    show([niloSign], false, { where: onBalcony, view: 'balcony' });
    expect(project).toHaveBeenCalledWith(passageTo('town', onBalcony, catalog)!.front, 4.2);
  });

  it('goes to the edge like the others when the doormat is off the screen', () => {
    project.mockReturnValue({ left: 900, top: 50, visible: false });
    show([niloSign], false, { where: inHome, view: 'room' });
    const sign = button('Vai da Nilo');
    expect(sign.style.transform).toBe('translate(200px, 50px)');
    expect(parseFloat(sign.style.getPropertyValue('--arrow'))).toBeCloseTo(0);
  });

  it.each(entrances)('lies to the right of the doormat of the $name at $screen, clear of the player, with the arrow just before the doormat', ({ place, player, ...room }) => {
    const { bubble, arrow, tilt, aimError, side, gapFromDoormat } = layOut(place, room, place.interior!.entry);

    expect(side).toBe('right');
    expect(tilt).toBeLessThan(25);
    expect(aimError).toBeCloseTo(0);
    expect(gapFromDoormat).toBeGreaterThanOrEqual(4);
    expect(gapFromDoormat).toBeLessThanOrEqual(10);
    expect(gapBetween(bubble, player)).toBeGreaterThanOrEqual(8);
    expect(areApart(arrow, cornersOf(grown(player, 8)))).toBe(true);
    expect(bubble.bottom).toBeLessThanOrEqual(room.limit);
  });

  it('stops above the buttons, and the arrow still points at the middle of the doormat', () => {
    const { bubble, middle, tilt, aimError } = layOut(park, ROOM_AT_1440, park.interior!.entry);

    expect(bubble.bottom).toBeCloseTo(ROOM_AT_1440.limit);
    expect((bubble.top + bubble.bottom) / 2).toBeLessThan(middle.top - 5);
    expect(tilt).toBeGreaterThan(3);
    expect(tilt).toBeLessThan(25);
    expect(aimError).toBeCloseTo(0);
  });

  it.each([
    { walk: 'on the right of the doormat', right: 1.5, before: 1, side: 'left' },
    { walk: 'on the left of the doormat', right: -1.5, before: 1, side: 'right' },
    { walk: 'on the right, far from the doormat', right: 1.5, before: 4, side: 'right' },
  ])('lies on the $side while the player walks $walk', ({ right, before, side }) => {
    const exit = exitOf(home);
    const laid = layOut(home, ROOM_AT_390, { x: exit.x + right, z: exit.z - before });

    expect(laid.side).toBe(side);
    expect(laid.tilt).toBeLessThan(25);
    expect(laid.gapFromDoormat).toBeGreaterThanOrEqual(4);
    expect(laid.gapFromDoormat).toBeLessThanOrEqual(10);
  });

  it.each(
    [ROOM_AT_390, ROOM_AT_360].flatMap((room) => [
      { ...room, where: 'close to the doormat', x: 2.8, before: 0.5 },
      { ...room, where: 'at the right wall', x: 10.8, before: 0.5 },
      { ...room, where: 'almost 3 units before the doormat', x: 2.8, before: 2.9 },
    ]),
  )('stays whole on the screen at $screen with the player on the right of the park, $where, and draws the arrow over the bubble', ({ x, before, ...room }) => {
    const { bubble, side, isArrowShort, tilt, aimError, gapFromDoormat } = layOut(park, room, { x, z: exitOf(park).z - before });

    expect(side).toBe('left');
    expect(bubble.left).toBeGreaterThanOrEqual(2);
    expect(bubble.right).toBeLessThanOrEqual(room.width - 2);
    expect(isArrowShort).toBe(true);
    expect(tilt).toBeLessThan(25);
    expect(aimError).toBeCloseTo(0);
    expect(gapFromDoormat).toBeGreaterThanOrEqual(4);
    expect(gapFromDoormat).toBeLessThanOrEqual(10);
  });

  it.each([ROOM_AT_390, ROOM_AT_360, ROOM_AT_1440])('keeps the whole arrow beside the bubble at $screen where there is room for it', (room) => {
    expect(layOut(park, room, { x: 0.8, z: exitOf(park).z }).isArrowShort).toBe(false);
  });

  it('stands at the door of the place where the story goes on', () => {
    show([{ ...niloSign, spot: inPark }]);
    expect(project).toHaveBeenCalledWith(visitPlace(catalog.places.park).front, expect.any(Number));
  });
});
