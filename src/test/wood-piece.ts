import type { Anchor, PieceSheet } from '../core/sheets';

/**
 * Builds a rolled piece with one straight street, 36 units long, that joins the city at the given anchor.
 */
export function woodPiece(anchor: Anchor = { x: 50, z: 0, angle: 0 }): PieceSheet {
  return {
    id: 'wood',
    name: 'Bosco',
    anchor,
    outline: [
      [-0.6, -14],
      [-0.6, 0],
      [-0.6, 14],
      [8, 16],
      [28, 16],
      [36, 8],
      [36, -8],
      [28, -16],
      [8, -16],
    ],
    streets: [
      {
        id: 'wood-street',
        points: [
          [0, 0],
          [12, 0],
          [28, 0],
        ],
      },
    ],
    nodes: [],
    opens: { stars: { nilo: 3 } },
    lockedLine: 'Il bosco è ancora arrotolato.',
  };
}
