import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { BackToLab } from '../ui/BackToLab';
import { ClockButton } from '../ui/ClockButton';
import { ConsoleFrame } from '../ui/ConsoleFrame';
import { DevelopmentRibbon } from '../ui/DevelopmentRibbon';
import { FrameSwitch } from '../ui/FrameSwitch';
import { Hud } from '../ui/Hud';
import { Joystick } from '../ui/Joystick';
import { LoadingScreen } from '../ui/LoadingScreen';
import { Notice } from '../ui/Notice';
import { dropEarlyTap, useTapSettle } from '../ui/use-tap-settle';
import { Visits } from '../ui/Visits';
import { createControls } from './controls';
import { hasTouch, reloadPage } from './device';
import type { Game } from './game';
import { startLoop } from './loop';
import { useFrame } from './use-frame';
import { useGameValue } from './use-game-value';
import { useVisits } from './use-visits';
import { useWorld } from './use-world';

type Screen = 'loading' | 'undrawable' | 'broken' | 'stale' | 'playing' | 'visiting';

export function App({ game }: { game: Game }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [controls] = useState(createControls);
  const [isTouch] = useState(hasTouch);
  const { frame, chooseFrame } = useFrame();
  const { world, progress, failure } = useWorld(canvas, game, !isTouch);
  const [isLoopBroken, setIsLoopBroken] = useState(false);
  const isRiding = useGameValue(game, ({ state }) => state.riding);
  const time = useGameValue(game, ({ state }) => state.time);
  const isStale = useGameValue(game, ({ saveStatus }) => saveStatus === 'stale');
  const { texts } = game.catalog;

  let screen: Screen = isStale ? 'stale' : 'playing';
  if (!world || progress.done < progress.total) screen = 'loading';
  if (isLoopBroken) screen = 'broken';
  if (failure) screen = failure;
  const { near, opened, settle, openNear, close, stop } = useVisits(game, world, controls, screen);
  if (opened) screen = 'visiting';
  const isRunning = screen === 'playing' || screen === 'visiting';

  const toggleRiding = settle(() => game.change((state) => ({ ...state, riding: !state.riding })));
  const settleClock = useTapSettle(time);
  const switchTime = settle(settleClock(() => game.change((state) => ({ ...state, time: state.time === 'day' ? 'night' : 'day' }))));
  const continueHere = settle(() => {
    game.continueHere();
    if (game.saveStatus === 'stale') reloadPage();
  });
  const reload = settle(reloadPage);

  useEffect(() => controls.listenToKeyboard(), [controls]);

  useLayoutEffect(() => {
    if (screen === 'stale') return controls.connect({ steer() {}, confirm: continueHere, cancel() {} });
    if (screen === 'broken') return controls.connect({ steer() {}, confirm: reload, cancel() {} });
    if (screen === 'visiting') return controls.connect({ steer() {}, confirm: close, cancel: close });
    if (screen === 'playing' && world) return controls.connect({ steer: world.steer, confirm: openNear, cancel: stop });
  }, [controls, game, near, screen, world]);

  useLayoutEffect(() => {
    if (isRunning && world) return startLoop(world.frame, () => setIsLoopBroken(true));
  }, [isRunning, world]);

  return (
    <>
      <DevelopmentRibbon texts={texts} />
      <BackToLab texts={texts} />
      {frame && <FrameSwitch texts={texts} frame={frame} onChoose={chooseFrame} />}
      <ConsoleFrame controls={controls} frame={frame}>
        <canvas ref={canvas} role="img" aria-label={texts['city-view']} onPointerDownCapture={dropEarlyTap(settle)} />
        {screen === 'loading' && <LoadingScreen texts={texts} progress={progress} />}
        {screen !== 'loading' && <Hud texts={texts} isRiding={isRiding} onToggleRiding={screen === 'playing' ? toggleRiding : null} />}
        {screen === 'playing' && <ClockButton texts={texts} time={time} onSwitch={switchTime} />}
        {screen === 'playing' && (isTouch || frame === 'phone') && <Joystick label={texts.joystick} onSteer={controls.point} />}
        {isRunning && <Visits catalog={game.catalog} near={near} opened={opened} onOpen={openNear} onClose={close} />}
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
