/**
 * Goes from 0 to 1 passing a little beyond 1 before it settles there, as something that springs up.
 */
export const overshoot = (share: number): number => 1 + 2.2 * (share - 1) ** 3 + 1.2 * (share - 1) ** 2;
