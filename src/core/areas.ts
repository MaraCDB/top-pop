import type { Catalog, PlaceSheet, Point, SceneNode } from './sheets';

export interface Zone {
  id: string;
  place: PlaceSheet;
  nodes: SceneNode[];
  entry: Point;
  isBalcony: boolean;
}

/**
 * Returns the areas inside a place: the room, which has the id of the place, and the balcony over it, if there is one. The balcony has the same coordinates as the room, only higher.
 */
export function listZones(place: PlaceSheet): Zone[] {
  const { id, interior } = place;
  if (!interior) return [];
  const { nodes, entry, balcony } = interior;
  const room = { id, place, nodes, entry, isBalcony: false };
  return balcony ? [room, { id: `${id}-balcony`, place, ...balcony, isBalcony: true }] : [room];
}

/**
 * Returns the room or the balcony with this id, or undefined for a piece of the city, a place without an interior or an unknown area.
 */
export function findZone(area: string, { places }: Catalog): Zone | undefined {
  return Object.values(places)
    .flatMap(listZones)
    .find(({ id }) => id === area);
}
