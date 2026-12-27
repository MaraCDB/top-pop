export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Returns where to draw a sign: at its point when it is inside the box, with a null `angle`, otherwise on the edge of the box towards the point, with the angle of its arrow in radians (0 to the right, clockwise).
 */
export function pinToEdge({ left, top }: { left: number; top: number }, isOnScreen: boolean, box: Box): { left: number; top: number; angle: number | null } {
  const halfWidth = box.width / 2;
  const halfHeight = box.height / 2;
  const centre = { left: box.left + halfWidth, top: box.top + halfHeight };
  const across = left - centre.left;
  const down = top - centre.top;
  const reach = Math.max(Math.abs(across) / halfWidth, Math.abs(down) / halfHeight);
  if (isOnScreen && reach <= 1) return { left, top, angle: null };
  if (reach === 0) return { ...centre, angle: 0 };
  return { left: centre.left + across / reach, top: centre.top + down / reach, angle: Math.atan2(down, across) };
}
