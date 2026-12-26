export const query = new URLSearchParams(location.search);

/** With `?fps`, shows frame times and render counts of the latest 3000 frames; a tap on the box restarts the measure. */
export function watchFrames(renderer) {
  if (!query.has('fps')) return;
  renderer.info.autoReset = false;
  const context = renderer.getContext();
  const debug = context.getExtension('WEBGL_debug_renderer_info');
  const graphicsCard = context.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : context.RENDERER);
  const panel = document.createElement('div');
  panel.id = 'fps';
  panel.style.cssText = 'position:fixed;left:8px;top:156px;z-index:10;width:210px;padding:8px 10px;border-radius:8px;background:#23264de6;color:#fff;font:12px/1.35 monospace;white-space:pre-wrap;user-select:none';
  let intervals = [], previous, shownAt = 0;
  const show = () => {
    const sorted = [...intervals].sort((a, b) => a - b);
    const average = sorted.reduce((sum, interval) => sum + interval, 0) / sorted.length;
    const { calls, triangles } = renderer.info.render;
    panel.textContent = [
      `campioni ${sorted.length}`,
      `media ${average.toFixed(1)} ms`,
      `p95 ${sorted[Math.ceil(sorted.length * 0.95) - 1].toFixed(1)} ms`,
      `peggiore ${sorted.at(-1).toFixed(1)} ms`,
      `draw call ${calls}`,
      `triangoli ${triangles}`,
      `pixel ratio ${renderer.getPixelRatio()}`,
      graphicsCard,
    ].join('\n');
  };
  panel.onclick = () => { intervals = []; previous = undefined; shownAt = 0; };
  document.addEventListener('visibilitychange', () => (previous = undefined));
  document.body.append(panel);
  const measure = (time) => {
    if (previous !== undefined) intervals.push(time - previous);
    if (intervals.length > 3000) intervals.shift();
    previous = time;
    if (intervals.length && time - shownAt > 300) {
      shownAt = time;
      show();
    }
    renderer.info.reset();
    requestAnimationFrame(measure);
  };
  requestAnimationFrame(measure);
}
