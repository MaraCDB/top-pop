import { useLayoutEffect, useRef } from 'preact/hooks';
import type { World } from '../scene/world';
import { keepSaves } from './device';
import type { Game } from './game';
import type { Installer } from './install';
import type { StoryPlay } from './use-story';

interface InstallInvite {
  game: Game;
  world: World | null;
  installer: Installer | null;
  story: StoryPlay;
  isTouch: boolean;
  isFree: boolean;
  hasNews: boolean;
}

/**
 * Invites the player, once, to install the game on a touch device, after the first finished chapter and only while the browser offers it. The invite opens when the player gets the city or a room back, `isFree`: at the end of the loading, of a panel or of the curtain, never during the news of an unrolled piece or in the middle of a trip, which it would stop.
 * Returns the function for the answer of the player, true to install. Only an answer, or the game installed in another way, counts as the one invite.
 */
export function useInstallInvite({ game, world, installer, story, isTouch, isFree, hasNews }: InstallInvite): (wantsGame: boolean) => void {
  const remember = () => game.change((state) => (state.installInvited ? state : { ...state, installInvited: true }));

  useLayoutEffect(() => {
    const { installInvited, stories } = game.state;
    const isTimely = isTouch && isFree && !hasNews && !world?.status.isTravelling && installer?.isReady;
    if (!isTimely || installInvited || !Object.values(stories).some(({ done }) => done.length > 0)) return;
    story.play({ panel: { kind: 'install' }, action: null });
  }, [isFree]);

  const finish = useRef(() => {});
  finish.current = () => {
    if (story.panel?.kind === 'install') story.close();
    remember();
  };
  useLayoutEffect(
    () =>
      installer?.on((news) => {
        if (news === 'installed') finish.current();
      }),
    [installer],
  );

  return (wantsGame) => {
    if (wantsGame) void installer?.install();
    finish.current();
    keepSaves();
  };
}
