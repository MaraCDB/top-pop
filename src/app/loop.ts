/**
 * Calls the function before every drawing of the page with the milliseconds since the previous one, and returns the function that stops it.
 * An error in the function goes to the console and ends the loop, which then calls `onBroken`.
 */
export function startLoop(onFrame: (milliseconds: number) => void, onBroken: () => void): () => void {
  let previous: number | undefined;
  let isStopped = false;
  let request = requestAnimationFrame(run);

  function run(time: number): void {
    try {
      if (previous !== undefined) onFrame(time - previous);
    } catch (error) {
      console.error(error);
      onBroken();
      return;
    }
    previous = time;
    if (!isStopped) request = requestAnimationFrame(run);
  }

  return () => {
    isStopped = true;
    cancelAnimationFrame(request);
  };
}
