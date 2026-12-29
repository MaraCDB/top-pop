export interface FlowerShopGame {
  garden: unknown[];
  potStyles: unknown[];
  foundSeeds: unknown[];
  [key: string]: unknown;
}

export interface FlowerShopSave {
  state: FlowerShopGame | null;
  seeds: string[];
}

export const NEW_FLOWER_SHOP: FlowerShopSave = { state: null, seeds: [] };

function listOrEmpty(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function fieldsOf(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/**
 * Builds the flower shop part of the save from an untrusted value, without ever refusing it.
 * The state belongs to the flower shop game, so an object is kept whole and only its missing or broken lists become empty; any other value gives `null`.
 * The seeds keep their readable names, once each.
 */
export function repairFlowerShop(value: unknown): FlowerShopSave {
  const save = fieldsOf(value);
  if (save === null) return NEW_FLOWER_SHOP;
  const game = fieldsOf(save.state);
  return {
    state: game && { ...game, garden: listOrEmpty(game.garden), potStyles: listOrEmpty(game.potStyles), foundSeeds: listOrEmpty(game.foundSeeds) },
    seeds: [...new Set(listOrEmpty(save.seeds).filter((seed) => typeof seed === 'string'))],
  };
}
