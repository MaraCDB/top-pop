import type { JSX, RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { findZone } from '../core/areas';
import type { Catalog, Point } from '../core/sheets';
import type { Sign } from '../core/signs';
import { DOORMAT, wayTo } from '../core/spots';
import type { World } from '../scene/world';
import { TIME_DRAWINGS } from './ClockButton';
import { keepFocus } from './keep-focus';
import { pinToEdge, type Box } from './pin-to-edge';
import { tapWithSecondFinger } from './second-finger';

type Corner = Pick<Box, 'left' | 'top'>;

interface SignsProps {
  catalog: Catalog;
  signs: Sign[];
  world: Pick<World, 'status' | 'project'>;
  isCalm: boolean;
  placeSigns: RefObject<(() => void) | null>;
  onSign: (sign: Sign) => void;
}

const SIGN_HEIGHT = { city: 5, room: 4.2, balcony: 4.2, show: 5, creator: 5 };
const GAP_FROM_DOORMAT = 7;
const PLAYER_ON_RIGHT = { fromMiddle: 0.5, before: 3 };

const DRAWINGS: Record<string, JSX.Element> = {
  'purple-jar': (
    <>
      <path d="M9 10h14v3l2 3v11H7V16l2-3z" fill="#6a48b8" />
      <path d="M8 5h16v5H8z" fill="#ffc629" />
      <path d="M12 19h8" />
    </>
  ),
  videotape: (
    <>
      <path d="M3 8h26v17H3z" fill="#16918d" />
      <circle cx="11" cy="17" r="3" fill="#fff" />
      <circle cx="21" cy="17" r="3" fill="#fff" />
    </>
  ),
  lantern: (
    <>
      <path d="M11 9a5 5 0 0 1 10 0" fill="none" />
      <path d="M8 10h16v4H8zM8 25h16v4H8z" fill="#ef4f3c" />
      <path d="M10 14h12v11H10z" fill="#ffe08a" />
    </>
  ),
  screen: (
    <>
      <path d="M5 5v23M27 5v23" />
      <path d="M5 7h22v14H5z" fill="#fff" />
      <path d="M14 11l5 3-5 3z" fill="#ef4f3c" />
    </>
  ),
  roll: (
    <>
      <path d="M8 8h17v16H8z" fill="#7bbf5a" />
      <circle cx="8" cy="16" r="5" fill="#ffc629" />
      <path d="M17 8v16" stroke="#ef4f3c" />
    </>
  ),
};

const ANY_STORY = <path d="M16 4l3.6 7.8 8.4 1-6.2 5.8 1.7 8.4L16 22.8 8.5 27l1.7-8.4L4 12.8l8.4-1z" fill="#ffc629" />;

const keyOf = (sign: Sign) => (sign.kind === 'story' ? `story ${sign.story}` : `roll ${sign.piece}`);

function labelOf(sign: Sign, { texts, residents }: Catalog): string {
  if (sign.kind === 'roll') return texts['go-to-roll'];
  const label = texts['go-to-story'].replace('{name}', () => residents[sign.resident].name);
  return sign.needs ? texts[sign.needs === 'day' ? 'by-day' : 'by-night'].replace('{label}', () => label) : label;
}

const boxOf = ({ offsetLeft, offsetTop, offsetWidth, offsetHeight }: HTMLElement): Box => ({ left: offsetLeft, top: offsetTop, width: offsetWidth, height: offsetHeight });

const isOnRight = (player: Point, doormat: Point) => player.x - doormat.x > PLAYER_ON_RIGHT.fromMiddle && doormat.z - player.z < PLAYER_ON_RIGHT.before;

function layBesideDoormat(sign: HTMLElement, middle: Corner, edge: Corner, limit: Box): Corner & { angle: number; pulled: number } {
  const { left, top, width, height } = boxOf(sign);
  const arrow = sign.querySelector<HTMLElement>('.sign-arrow')!;
  const wanted = edge.left + Math.sign(edge.left - middle.left) * (GAP_FROM_DOORMAT + arrow.offsetWidth);
  const centre = {
    left: Math.min(Math.max(wanted, limit.left + width / 2), limit.left + limit.width - width / 2),
    top: Math.min(middle.top, limit.top + limit.height - height / 2),
  };
  return {
    left: centre.left - left - width / 2,
    top: centre.top - top - height / 2,
    angle: Math.atan2(middle.top - centre.top, middle.left - centre.left),
    pulled: Math.abs(centre.left - wanted),
  };
}

/**
 * The speech bubbles over the houses, the residents and the rolls: a tap takes the player there. The followed one moves and, when its point is off the screen, stays at the edge with an arrow; the others are hidden there. A point on the screen but under the controls keeps its sign, at the edge too. A sun or a moon tells the time of day to change to.
 * While the player stands in a room, the sign of the way out lies on the screen to the right of the doormat and level with it, and in place of the tail it has an arrow that ends just before the doormat. It changes side while the player walks on the right of the doormat, so that it does not cover them. It stops above the buttons at the bottom, and there the arrow turns to keep pointing at the doormat. It stops also at the sides of the screen, and there it slides under its arrow, which stays whole. When the doormat is off the screen, the sign goes to the edge like the others.
 * The page calls `placeSigns` after every drawing of the city, so that the bubbles follow it without a new render.
 */
export function Signs({ catalog, signs, world, isCalm, placeSigns, onSign }: SignsProps) {
  const area = useRef<HTMLDivElement>(null);
  const wayOutArea = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const place = () => {
      const box = boxOf(area.current!);
      const limit = boxOf(wayOutArea.current!);
      const { where, view } = world.status;
      const here = findZone(where.area, catalog);
      signs.forEach(({ spot, isFollowed }, index) => {
        const bubble = layer.current!.children[index] as HTMLElement;
        const way = wayTo(spot, where, catalog);
        const isWayOut = here !== undefined && !here.isBalcony && findZone(spot.area, catalog)?.place !== here.place;
        const { visible, ...point } = world.project(way, isWayOut ? 0 : SIGN_HEIGHT[view]);
        const isBesideDoormat = isWayOut && visible;
        const pinned = pinToEdge(point, visible, box);
        bubble.hidden = !isFollowed && !visible;
        bubble.classList.toggle('at-edge', isBesideDoormat || pinned.angle !== null);
        const { left, top, angle, pulled } = isBesideDoormat
          ? layBesideDoormat(bubble, point, world.project({ ...way, x: way.x + (isOnRight(where, way) ? -1 : 1) * (DOORMAT.width / 2) }, 0), limit)
          : { ...pinned, pulled: 0 };
        bubble.style.transform = `translate(${left}px, ${top}px)`;
        bubble.style.setProperty('--arrow', `${angle ?? 0}rad`);
        bubble.style.setProperty('--pulled', `${-pulled}px`);
        bubble.classList.toggle('short-arrow', pulled > 0);
      });
    };
    place();
    placeSigns.current = place;
    return () => {
      placeSigns.current = null;
    };
  }, [catalog, placeSigns, signs, world]);

  return (
    <>
      <div ref={area} class="sign-area" />
      <div ref={wayOutArea} class="way-out-area" />
      <div ref={layer} class="signs">
        {signs.map((sign) => {
          const { object, isFollowed, needs } = sign;
          const go = () => onSign(sign);
          return (
            <button
              key={keyOf(sign)}
              type="button"
              class={`sign${isFollowed ? ' followed' : ''}${isFollowed && !isCalm ? ' moving' : ''}`}
              aria-label={labelOf(sign, catalog)}
              onMouseDown={keepFocus}
              onClick={go}
              onTouchEnd={tapWithSecondFinger(go)}
            >
              <span class="sign-arrow">
                <svg viewBox="0 0 30 28" aria-hidden="true">
                  <path d="M3 10h10V3l14 11-14 11v-7H3z" />
                </svg>
              </span>
              <span class="bubble">
                <svg viewBox="0 0 32 32" aria-hidden="true">
                  {DRAWINGS[object] ?? ANY_STORY}
                </svg>
                {needs && (
                  <svg class={`sign-time ${needs}`} viewBox="0 0 24 24" aria-hidden="true">
                    {TIME_DRAWINGS[needs]}
                  </svg>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
