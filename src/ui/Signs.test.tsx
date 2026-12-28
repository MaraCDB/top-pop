import { fireEvent, render, screen } from '@testing-library/preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import type { Spot } from '../core/sheets';
import type { Sign, StorySign } from '../core/signs';
import { visitPlace } from '../core/spots';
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

describe('Signs', () => {
  const onSign = vi.fn();
  const project = vi.fn<World['project']>();
  const placeSigns = { current: null as (() => void) | null };
  const show = (signs: Sign[], isCalm = false) => {
    const world = { status: { where: inTown, view: 'city' } as World['status'], project };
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

  it('stands at the door of the place where the story goes on', () => {
    show([{ ...niloSign, spot: inPark }]);
    expect(project).toHaveBeenCalledWith(visitPlace(catalog.places.park).front, expect.any(Number));
  });
});
