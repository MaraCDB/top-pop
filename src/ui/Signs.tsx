import type { JSX, RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { findZone } from '../core/areas';
import type { Catalog } from '../core/sheets';
import type { Sign } from '../core/signs';
import { wayTo } from '../core/spots';
import type { World } from '../scene/world';
import { TIME_DRAWINGS } from './ClockButton';
import { keepFocus } from './keep-focus';
import { pinToEdge } from './pin-to-edge';
import { tapWithSecondFinger } from './second-finger';

interface SignsProps {
  catalog: Catalog;
  signs: Sign[];
  world: Pick<World, 'status' | 'project'>;
  isCalm: boolean;
  placeSigns: RefObject<(() => void) | null>;
  onSign: (sign: Sign) => void;
}

const SIGN_HEIGHT = { city: 5, room: 4.2, balcony: 4.2, show: 5 };
const WAY_OUT_SIGN = { beside: 3.4, height: 0.4 };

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

function angleFromBubble(bubble: HTMLElement, tip: { left: number; top: number }, target: { left: number; top: number }): number {
  const across = target.left - tip.left - bubble.offsetLeft - bubble.offsetWidth / 2;
  const down = target.top - tip.top - bubble.offsetTop - bubble.offsetHeight / 2;
  return Math.atan2(down, across);
}

/**
 * The speech bubbles over the houses, the residents and the rolls: a tap takes the player there. The followed one moves and, when its point is off the screen, stays at the edge with an arrow; the others are hidden there. A point on the screen but under the controls keeps its sign, at the edge too. A sun or a moon tells the time of day to change to.
 * While the player stands in a room, the sign of the way out stays low beside the doormat, so that it does not cover who has just come in, and in place of the tail it has an arrow that points at the doormat.
 * The page calls `placeSigns` after every drawing of the city, so that the bubbles follow it without a new render.
 */
export function Signs({ catalog, signs, world, isCalm, placeSigns, onSign }: SignsProps) {
  const area = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const place = () => {
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = area.current!;
      const box = { left: offsetLeft, top: offsetTop, width: offsetWidth, height: offsetHeight };
      const { where, view } = world.status;
      const here = findZone(where.area, catalog);
      signs.forEach(({ spot, isFollowed }, index) => {
        const bubble = layer.current!.children[index] as HTMLElement;
        const way = wayTo(spot, where, catalog);
        const isWayOut = here !== undefined && !here.isBalcony && findZone(spot.area, catalog)?.place !== here.place;
        const { visible, ...point } = isWayOut
          ? world.project({ ...way, x: way.x + WAY_OUT_SIGN.beside }, WAY_OUT_SIGN.height)
          : world.project(way, SIGN_HEIGHT[view]);
        const { left, top, angle } = pinToEdge(point, visible, box);
        bubble.hidden = angle !== null && !isFollowed && !visible;
        bubble.classList.toggle('at-edge', isWayOut || angle !== null);
        bubble.style.transform = `translate(${left}px, ${top}px)`;
        const arrow = isWayOut ? angleFromBubble(bubble, { left, top }, world.project(way, 0)) : (angle ?? 0);
        bubble.style.setProperty('--arrow', `${arrow}rad`);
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
              <span class="sign-arrow" />
            </button>
          );
        })}
      </div>
    </>
  );
}
