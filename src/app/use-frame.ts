import { useEffect, useState } from 'preact/hooks';
import { loadFrame, saveFrame, type FrameName } from '../save/frame-choice';
import { hasRoomForFrames, onRoomForFramesChange } from './device';

/**
 * Returns the frame to draw around the screen and the function that changes it. `frame` is null when the page has no room for a choice.
 */
export function useFrame(storage: Storage | null): { frame: FrameName | null; chooseFrame: (frame: FrameName) => void } {
  const [hasRoom, setHasRoom] = useState(hasRoomForFrames);
  const [chosen, setChosen] = useState(() => loadFrame(storage));

  useEffect(() => onRoomForFramesChange(setHasRoom), []);

  return {
    frame: hasRoom ? chosen : null,
    chooseFrame(frame) {
      setChosen(frame);
      saveFrame(storage, frame);
    },
  };
}
