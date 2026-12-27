import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { nearestDoor } from '../core/spots';
import { BackToLab } from '../ui/BackToLab';
import { ConsoleFrame } from '../ui/ConsoleFrame';
import { DevelopmentRibbon } from '../ui/DevelopmentRibbon';
import { FrameSwitch } from '../ui/FrameSwitch';
import { Hud } from '../ui/Hud';
import { Joystick } from '../ui/Joystick';
import { LoadingScreen } from '../ui/LoadingScreen';
import { Notice } from '../ui/Notice';
import { useTapSettle } from '../ui/use-tap-settle';
import { createControls } from './controls';
import { hasTouch, reloadPage } from './device';
import type { Game } from './game';
import { startLoop } from './loop';
import { useFrame } from './use-frame';
import { useGameValue } from './use-game-value';
import { useWorld } from './use-world';

type Screen = 'loading' | 'undrawable' | 'broken' | 'stale' | 'playing';

export function App({ game }: { game: Game }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [controls] = useState(createControls);
  const [isTouch] = useState(hasTouch);
  const { frame, chooseFrame } = useFrame();
  const { world, progress, failure } = useWorld(canvas, game, !isTouch);
  const [isLoopBroken, setIsLoopBroken] = useState(false);
  const isRiding = useGameValue(game, ({ state }) => state.riding);
  const isStale = useGameValue(game, ({ saveStatus }) => saveStatus === 'stale');
  const { texts } = game.catalog;

  let screen: Screen = isStale ? 'stale' : 'playing';
  if (!world || progress.done < progress.total) screen = 'loading';
  if (isLoopBroken) screen = 'broken';
  if (failure) screen = failure;
  const settle = useTapSettle(screen);

  const toggleRiding = settle(() => game.change((state) => ({ ...state, riding: !state.riding })));
  const continueHere = settle(() => {
    game.continueHere();
    if (game.saveStatus === 'stale') reloadPage();
  });
  const reload = settle(reloadPage);

  useEffect(() => controls.listenToKeyboard(), [controls]);

  useLayoutEffect(() => {
    if (screen === 'stale') return controls.connect({ steer() {}, confirm: continueHere, cancel() {} });
    if (screen === 'broken') return controls.connect({ steer() {}, confirm: reload, cancel() {} });
    if (screen !== 'playing' || !world) return;
    const disconnect = controls.connect({
      steer: world.steer,
      confirm() {
        const door = nearestDoor(world.status.where, game.catalog);
        if (door) world.goTo(door);
      },
      cancel: () => world.goTo(world.status.where),
    });
    const stopLoop = startLoop(world.frame, () => setIsLoopBroken(true));
    return () => {
      stopLoop();
      disconnect();
    };
  }, [controls, game, screen, world]);

  return (
    <>
      <DevelopmentRibbon texts={texts} />
      <BackToLab texts={texts} />
      {frame && <FrameSwitch texts={texts} frame={frame} onChoose={chooseFrame} />}
      <ConsoleFrame controls={controls} frame={frame}>
        <canvas ref={canvas} role="img" aria-label={texts['city-view']} />
        {screen === 'loading' && <LoadingScreen texts={texts} progress={progress} />}
        {screen !== 'loading' && <Hud texts={texts} isRiding={isRiding} onToggleRiding={screen === 'playing' ? toggleRiding : null} />}
        {screen === 'playing' && (isTouch || frame === 'phone') && <Joystick label={texts.joystick} onSteer={controls.point} />}
        {screen === 'stale' && <Notice text={texts['stale-notice']} action={texts['continue-here']} onAction={continueHere} />}
        {screen === 'broken' && <Notice text={texts['broken-notice']} action={texts.reload} onAction={reload} />}
        {screen === 'undrawable' && (
          <p class="message" role="alert">
            {texts['missing-webgl']}
          </p>
        )}
      </ConsoleFrame>
    </>
  );
}
