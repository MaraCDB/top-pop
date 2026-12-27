/**
 * Calls the function before every drawing of the page with the milliseconds since the previous one, and returns the function that stops it.
 */
export function startLoop(onFrame: (milliseconds: number) => void): () => void {
  let previous: number | undefined;
  let isStopped = false;
  let request = requestAnimationFrame(run);

  function run(time: number): void {
    if (previous !== undefined) onFrame(time - previous);
    previous = time;
    if (!isStopped) request = requestAnimationFrame(run);
  }

  return () => {
    isStopped = true;
    cancelAnimationFrame(request);
  };
}
