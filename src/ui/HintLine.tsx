/**
 * The hint of the followed story, on the screen during the whole game except under an open panel: what to do and where to look.
 */
export function HintLine({ goal, hint }: { goal: string; hint: string }) {
  return (
    <p class="hint-line" role="status">
      <strong>{goal}</strong> {hint}
    </p>
  );
}
