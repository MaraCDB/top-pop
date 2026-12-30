import type { World } from '../scene/world';
import { createFrameLog } from './frames';

const WRITE_EVERY_MS = 333;
const SHADOWS = { static: 'calcolate', drawn: 'disegnate' };
const OUTLINES = { all: 'tutti', near: 'vicini', none: 'nessuno' };

function readGraphicsCard(canvas: HTMLCanvasElement): string {
  const context = canvas.getContext('webgl2');
  if (!context) return 'scheda grafica sconosciuta';
  const debug = context.getExtension('WEBGL_debug_renderer_info');
  return String(context.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : context.RENDERER));
}

/**
 * Puts on the page the box with the frame times and the render counts of the city, to call once the city is drawn: the time since the page opened is written as its loading time.
 * Frames are not counted while the page is hidden or the city is being built again. A tap on the box starts the measure again.
 * The function it returns stops the measure and removes the box.
 */
export function measureCity(world: World, canvas: HTMLCanvasElement): () => void {
  const loadingSeconds = (performance.now() / 1000).toFixed(1);
  const graphicsCard = readGraphicsCard(canvas);
  const log = createFrameLog();
  const listening = new AbortController();
  const box = document.createElement('button');
  box.type = 'button';
  box.className = 'measure';
  box.setAttribute('aria-label', 'Ricomincia la misura');
  let writtenAt = -Infinity;
  let request = requestAnimationFrame(countFrame);

  function write(): void {
    const { summary } = log;
    const { calls, triangles, quality } = world.status;
    const milliseconds = (value: number | undefined) => (value === undefined ? '-' : `${value.toFixed(1)} ms`);
    box.textContent = [
      `fotogrammi ${summary?.count ?? 0}`,
      `media ${milliseconds(summary?.average)}`,
      `p95 ${milliseconds(summary?.p95)}`,
      `peggiore ${milliseconds(summary?.worst)}`,
      `draw call ${calls}`,
      `triangoli ${triangles}`,
      `pixel ratio ${quality.pixelRatio}`,
      `ombre ${SHADOWS[quality.shadows]}`,
      `alberi ${quality.trees}`,
      `contorni ${OUTLINES[quality.outlines]}`,
      `caricamento ${loadingSeconds} s`,
      graphicsCard,
    ].join('\n');
  }

  function countFrame(time: number): void {
    if (world.status.isReady && !document.hidden) log.add(time);
    else log.pause();
    if (time - writtenAt >= WRITE_EVERY_MS) {
      writtenAt = time;
      write();
    }
    request = requestAnimationFrame(countFrame);
  }

  box.addEventListener('click', () => {
    log.restart();
    write();
  });
  document.addEventListener('visibilitychange', () => log.pause(), { signal: listening.signal });
  write();
  document.body.append(box);

  return () => {
    listening.abort();
    cancelAnimationFrame(request);
    box.remove();
  };
}
