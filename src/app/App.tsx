import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { describeVisit } from '../core/lines';
import type { RoomPanel } from '../core/names';
import type { AvatarLook, GuestName, Point } from '../core/sheets';
import type { Sign } from '../core/signs';
import type { Visitable } from '../core/spots';
import type { GameState } from '../core/state';
import { buyPiece } from '../core/tickets';
import { DEFAULT_LOOK } from '../scene/avatar';
import type { World } from '../scene/world';
import { openStorage } from '../save/storage';
import { BackToLab } from '../ui/BackToLab';
import { CatchesPage } from '../ui/CatchesPage';
import { ClockButton } from '../ui/ClockButton';
import { ConsoleFrame } from '../ui/ConsoleFrame';
import { Creator } from '../ui/Creator';
import { Curtain } from '../ui/Curtain';
import { DevelopmentRibbon } from '../ui/DevelopmentRibbon';
import { FishingPanel } from '../ui/FishingPanel';
import { FlowerBenchPanel } from '../ui/FlowerBenchPanel';
import { FrameSwitch } from '../ui/FrameSwitch';
import { FullScreenButton } from '../ui/FullScreenButton';
import { GuestGame } from '../ui/GuestGame';
import { HintLine } from '../ui/HintLine';
import { Hud } from '../ui/Hud';
import { Joystick } from '../ui/Joystick';
import { Laptop } from '../ui/Laptop';
import { LoadingScreen } from '../ui/LoadingScreen';
import { NoteButton } from '../ui/MissionNote';
import { Notice } from '../ui/Notice';
import { PanelFrame } from '../ui/PanelFrame';
import { Pictures } from '../ui/Pictures';
import { Signs } from '../ui/Signs';
import { StoryPanels } from '../ui/StoryPanels';
import { TicketNote } from '../ui/TicketNote';
import { TitleScreen } from '../ui/TitleScreen';
import { cancelEarlyTap, dropEarlyTap, useTapSettle } from '../ui/use-tap-settle';
import { Visits } from '../ui/Visits';
import { createControls } from './controls';
import { hasBrowserBars, hasTouch, isInstalledGame, onBrowserBarsChange, reloadPage } from './device';
import type { Game } from './game';
import type { Installer } from './install';
import { startLoop } from './loop';
import { useDailyTicket } from './use-daily-ticket';
import { useFrame } from './use-frame';
import { useGameValue } from './use-game-value';
import { useGuest } from './use-guest';
import { useInstallInvite } from './use-install-invite';
import { useStory } from './use-story';
import { useUnrolling } from './use-unrolling';
import { useVisits, type PierPanel } from './use-visits';
import { useWorld } from './use-world';

type CityPanel = PierPanel | 'flower-bench' | RoomPanel;
type Screen = 'loading' | 'undrawable' | 'broken' | 'stale' | 'playing' | 'unrolling' | 'visiting' | 'story' | 'creator' | 'title' | CityPanel | 'guest' | 'guest-failed';

interface AppProps {
  game: Game;
  storage?: Storage | null;
  installer?: Installer | null;
  onCity?: (world: World, canvas: HTMLCanvasElement) => () => void;
  withTitle?: boolean;
}

export function App({ game, storage = openStorage(), installer = null, onCity, withTitle = false }: AppProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [controls] = useState(createControls);
  const [isTouch] = useState(hasTouch);
  const [isInstalled] = useState(isInstalledGame);
  const [hasBars, setHasBars] = useState(hasBrowserBars);
  const { frame, chooseFrame } = useFrame(storage);
  const { world, progress, failure } = useWorld(canvas, game, !isTouch);
  const [isLoopBroken, setIsLoopBroken] = useState(false);
  const [cityPanel, setCityPanel] = useState<CityPanel | null>(null);
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [isTitleOpen, setIsTitleOpen] = useState(withTitle);
  const hasPlayer = useGameValue(game, ({ state }) => state.player !== null);
  const isRiding = useGameValue(game, ({ state }) => state.riding);
  const picture = useGameValue(game, ({ state }) => state.picture);
  const wardrobe = useGameValue(game, ({ state }) => state.wardrobe);
  const time = useGameValue(game, ({ state }) => state.time);
  const isStale = useGameValue(game, ({ saveStatus }) => saveStatus === 'stale');
  const { isUnrolling, hasNews } = useUnrolling(world);
  const { hasTicket, dismiss: dismissTicket } = useDailyTicket(game);
  const { guest, hasFailed, container, open: openGuest, dismissFailure, settleExit } = useGuest(game, controls);
  const { texts } = game.catalog;

  let screen: Screen = isUnrolling ? 'unrolling' : (cityPanel ?? (isCreatorOpen || !hasPlayer ? 'creator' : 'playing'));
  if (isTitleOpen) screen = 'title';
  if (isStale) screen = 'stale';
  if (!world || progress.done < progress.total) screen = 'loading';
  if (isLoopBroken) screen = 'broken';
  if (failure) screen = failure;
  if (guest) screen = 'guest';
  if (hasFailed) screen = 'guest-failed';
  const story = useStory(game, world, controls, screen);
  if (story.panel) screen = 'story';
  const openFromCity = (name: GuestName) => {
    if (name === 'flower-shop' && game.state.flowerShop.state) setCityPanel('flower-bench');
    else openGuest(name);
  };
  const openCreator = () => setIsCreatorOpen(true);
  const { near, opened, place, isCovered, settle, openNear, close, leave, stop } = useVisits(game, world, controls, screen, story.play, openFromCity, setCityPanel, openCreator, setCityPanel);
  if (opened) screen = 'visiting';
  const answerInstall = useInstallInvite({ game, world, installer, story, isTouch, isFree: screen === 'playing' && !isCovered, hasNews });
  const isAtCityPanel = screen === 'fishing' || screen === 'catches' || screen === 'flower-bench' || screen === 'pictures' || screen === 'laptop';
  const isCreating = screen === 'creator';
  const isPreviewing = isCreating || screen === 'laptop';
  const isTitled = screen === 'title';
  const isRunning = screen === 'playing' || screen === 'unrolling' || screen === 'visiting' || screen === 'story' || isAtCityPanel;
  const hint = hasNews ? { goal: texts['new-piece'], hint: texts['new-piece-forever'] } : story.followed;
  const placeSigns = useRef<(() => void) | null>(null);
  const passFishingTime = useRef<((ms: number) => void) | null>(null);
  const countPlay = useRef<(ms: number) => void>(() => {});
  countPlay.current = (ms) => story.countPlay(ms, screen === 'playing' && !isCovered);

  const toggleRiding = settle(() => game.change((state) => ({ ...state, riding: !state.riding })));
  const settleClock = useTapSettle(time);
  const switchTime = settle(settleClock(() => game.change((state) => ({ ...state, time: state.time === 'day' ? 'night' : 'day' }))));
  const continueHere = settle(() => {
    game.continueHere();
    reloadPage();
  });
  const reload = settle(reloadPage);
  const wakeUp = settle(dismissFailure);
  const closeCityPanel = settle(() => setCityPanel(null));
  const pickPicture = (picked: GameState['picture']) =>
    settle(() => {
      game.change((state) => (state.picture === picked ? state : { ...state, picture: picked }));
    })();
  const takePiece = (id: string) => settle(() => game.change((state) => buyPiece(state, id)))();
  const startFromTitle = settle(() => setIsTitleOpen(false));
  const finishCreator = (player: NonNullable<GameState['player']>) =>
    settle(() => {
      game.change((state) => ({ ...state, player }));
      setIsCreatorOpen(false);
    })();
  const cancelCreator = hasPlayer ? settle(() => setIsCreatorOpen(false)) : undefined;
  const previewLook = (look: AvatarLook) => world?.previewPlayer(look);
  const turnLook = (angle: number) => world?.turnPreview(angle);
  const playFlowers = () => {
    setCityPanel(null);
    if (game.saveStatus !== 'stale') openGuest('flower-shop');
  };
  const restartFlowers = () => {
    game.restartFlowerShop();
    playFlowers();
  };
  const goToSign = (sign: Sign) =>
    settle(() => {
      if (screen !== 'playing') return;
      stop();
      story.goToSign(sign);
    })();
  const cancelTapOnExit = cancelEarlyTap(settleExit);
  const steer = (direction: Point | null) => {
    if (direction && document.activeElement instanceof HTMLElement) document.activeElement.blur();
    world?.steer(direction);
  };
  const describe = (visitable: Visitable | null) => visitable && describeVisit(visitable, game.state, game.catalog, game.now());

  useEffect(() => controls.listenToKeyboard(), [controls]);

  useEffect(() => onBrowserBarsChange(setHasBars), []);

  useLayoutEffect(() => {
    if (!isPreviewing || !world) return;
    world.previewPlayer(game.state.player?.look ?? DEFAULT_LOOK);
    return () => world.previewPlayer(null);
  }, [isPreviewing, world]);

  useEffect(() => (world ? onCity?.(world, canvas.current!) : undefined), [world]);

  useLayoutEffect(() => {
    if (screen === 'stale') return controls.connect({ steer() {}, confirm: continueHere, cancel() {} });
    if (screen === 'broken') return controls.connect({ steer() {}, confirm: reload, cancel() {} });
    if (screen === 'guest-failed') return controls.connect({ steer() {}, confirm: wakeUp, cancel: wakeUp });
    if (screen === 'visiting') return controls.connect({ steer() {}, confirm: close, cancel: close });
    if (screen === 'unrolling' && world) return controls.connect({ steer() {}, confirm: world.skipShow, cancel() {} });
    if (screen === 'playing' && world) return controls.connect({ steer, confirm: openNear, cancel: place ? leave : stop });
  }, [controls, game, isCovered, near, place, screen, world]);

  useLayoutEffect(() => {
    if (!(isRunning || isCreating || isTitled) || !world) return;
    const drawFrame = (ms: number) => {
      world.frame(ms);
      placeSigns.current?.();
      countPlay.current(ms);
      passFishingTime.current?.(ms);
    };
    return startLoop(drawFrame, () => setIsLoopBroken(true));
  }, [isRunning, isCreating, isTitled, world]);

  return (
    <>
      <div class={hasBars ? 'page-top' : 'page-top without-ribbon'} onClickCapture={cancelTapOnExit} onTouchEndCapture={cancelTapOnExit}>
        {hasBars && screen !== 'guest' && <DevelopmentRibbon texts={texts} />}
        {screen !== 'guest' && !isInstalled && (
          <div class="first-row">
            <BackToLab texts={texts} />
            <FullScreenButton texts={texts} />
          </div>
        )}
      </div>
      {frame && <FrameSwitch texts={texts} frame={frame} onChoose={chooseFrame} />}
      <ConsoleFrame controls={controls} frame={frame}>
        <canvas ref={canvas} role="img" aria-label={place ? game.catalog.places[place].name : texts['city-view']} onPointerDownCapture={dropEarlyTap(settle)} />
        {isRunning && world && !isUnrolling && <Signs catalog={game.catalog} signs={story.signs} world={world} isCalm={game.isCalm} placeSigns={placeSigns} onSign={goToSign} />}
        <Curtain isClosed={isCovered} />
        {screen === 'loading' && <LoadingScreen texts={texts} progress={progress} />}
        {screen !== 'loading' && screen !== 'guest' && (
          <Hud texts={texts} isRiding={isRiding} onToggleRiding={screen === 'playing' ? toggleRiding : null} onLeave={place && !isCovered && !isCreating ? leave : null} />
        )}
        {screen === 'playing' && <ClockButton texts={texts} time={time} onSwitch={switchTime} />}
        {screen === 'playing' && (isTouch || frame === 'phone') && <Joystick label={texts.joystick} onSteer={controls.point} />}
        {isRunning && <NoteButton texts={texts} isHidden={screen !== 'playing'} onOpen={settle(story.openNote)} />}
        {screen === 'playing' && hint && <HintLine goal={hint.goal} hint={hint.hint} />}
        {screen === 'playing' && !isCovered && !world?.status.isTravelling && hasTicket && <TicketNote texts={texts} onGone={dismissTicket} />}
        {isRunning && (
          <Visits texts={texts} near={isUnrolling ? null : describe(near)} opened={describe(opened)} isInterrupted={story.panel !== null || isAtCityPanel} onOpen={openNear} onClose={close} />
        )}
        {story.panel && <StoryPanels catalog={game.catalog} controls={controls} story={story} onInstallAnswer={answerInstall} />}
        {screen === 'fishing' && <FishingPanel game={game} controls={controls} passTime={passFishingTime} onClose={closeCityPanel} />}
        {screen === 'catches' && (
          <PanelFrame controls={controls} title={texts['catches-board']} closeLabel={texts.close} isScrolled onClose={closeCityPanel}>
            <CatchesPage catalog={game.catalog} state={game.state} />
          </PanelFrame>
        )}
        {screen === 'title' && <TitleScreen texts={texts} controls={controls} onStart={startFromTitle} />}
        {screen === 'creator' && <Creator texts={texts} controls={controls} initial={game.state.player} pieces={wardrobe.pieces} onPreview={previewLook} onTurn={turnLook} onDone={finishCreator} onCancel={cancelCreator} />}
        {screen === 'flower-bench' && <FlowerBenchPanel texts={texts} controls={controls} onPlay={playFlowers} onRestart={restartFlowers} onClose={closeCityPanel} />}
        {screen === 'pictures' && <Pictures texts={texts} controls={controls} current={picture} onPick={pickPicture} onClose={closeCityPanel} />}
        {screen === 'laptop' && <Laptop texts={texts} controls={controls} wardrobe={wardrobe} look={game.state.player?.look ?? DEFAULT_LOOK} onPreview={previewLook} onBuy={takePiece} onClose={closeCityPanel} />}
        {screen === 'guest' && <GuestGame texts={texts} container={container} />}
        {screen === 'guest-failed' && <Notice text={texts['guest-failed']} action={texts['close-panel']} onAction={wakeUp} />}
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
