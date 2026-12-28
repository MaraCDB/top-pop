import { fireEvent, render, screen } from '@testing-library/preact';
import { PerspectiveCamera, Vector3 } from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import type { Spot } from '../core/sheets';
import type { Sign, StorySign } from '../core/signs';
import { exitOf, passageTo, visitPlace } from '../core/spots';
import { frameView } from '../scene/camera';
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
const BUBBLE = { width: 58, height: 66 };
const phone = { screen: '390x813', width: 390, height: 813, box: { left: 48, top: 250, width: 294, height: 353 }, player: { width: 38, height: 80 } };
const desktop = { screen: '1050x656', width: 1050, height: 656, box: { left: 48, top: 196, width: 954, height: 340 }, player: { width: 80, height: 130 } };
const entrances = [phone, desktop].flatMap((screen) => [home, park].map((place) => ({ ...screen, place, name: place.id })));

describe('Signs', () => {
  const onSign = vi.fn();
  const project = vi.fn<World['project']>();
  const placeSigns = { current: null as (() => void) | null };
  const show = (signs: Sign[], isCalm = false, status: Partial<World['status']> = { where: inTown, view: 'city' }) => {
    const world = { status: status as World['status'], project };
    render(<Signs catalog={source} signs={signs} world={world} isCalm={isCalm} placeSigns={placeSigns} onSign={onSign} />);
  };
  const button = (name: string) => screen.getByLabelText(name);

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

  it('stands low beside the doormat when it shows the way out of a room, and only then', () => {
    const inHome: Spot = { area: 'home', ...home.interior!.entry };
    const onBalcony: Spot = { area: 'home-balcony', x: 0, z: -1.2 };
    const spots = [inTown, inPark, { ...inHome, x: 2 }, onBalcony];
    show(spots.map((spot, index) => ({ ...rollSign, piece: `${index}`, spot })), false, { where: inHome, view: 'room' });
    const exit = exitOf(home);
    const beside = { ...exit, x: exit.x + 2.6 };

    expect(project.mock.calls).toEqual([
      [beside, 0.4],
      [beside, 0.4],
      [spots[2], 4.2],
      [passageTo('home-balcony', inHome, catalog)!.front, 4.2],
    ]);
  });

  it('keeps over the stairs the sign of a way out seen from the balcony', () => {
    const onBalcony: Spot = { area: 'home-balcony', x: 0, z: -1.2 };
    show([niloSign], false, { where: onBalcony, view: 'balcony' });
    expect(project).toHaveBeenCalledWith(passageTo('town', onBalcony, catalog)!.front, 4.2);
  });

  it.each(entrances)('leaves in sight the player who has just entered the $name at $screen', ({ place, width, height, box, player }) => {
    const entry = place.interior!.entry;
    const { eye, aim } = frameView('room', width / height, entry, place.interior!.size);
    const camera = new PerspectiveCamera(32, width / height, 2, 900);
    camera.position.copy(eye);
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    const onScreen: World['project'] = ({ x, z }, above) => {
      const seen = new Vector3(x, above, z).project(camera);
      return { left: ((seen.x + 1) / 2) * width, top: ((1 - seen.y) / 2) * height, visible: Math.max(Math.abs(seen.x), Math.abs(seen.y)) <= 1 };
    };
    project.mockImplementation(onScreen);
    for (const [name, value] of Object.entries(box)) {
      vi.spyOn(HTMLElement.prototype, `offset${name[0].toUpperCase()}${name.slice(1)}` as 'offsetLeft', 'get').mockReturnValue(value);
    }
    show([niloSign], false, { where: { area: place.id, ...entry }, view: 'room' });

    const [left, top] = button('Vai da Nilo').style.transform.match(/-?[\d.]+/g)!.map(Number);
    const feet = onScreen({ area: place.id, ...entry }, 0.1);
    const isBeside = Math.abs(left - feet.left) >= (BUBBLE.width + player.width) / 2;
    const isAboveOrBelow = top <= feet.top - player.height || top - BUBBLE.height >= feet.top;
    expect(isBeside || isAboveOrBelow).toBe(true);
  });

  it('stands at the door of the place where the story goes on', () => {
    show([{ ...niloSign, spot: inPark }]);
    expect(project).toHaveBeenCalledWith(visitPlace(catalog.places.park).front, expect.any(Number));
  });
});
