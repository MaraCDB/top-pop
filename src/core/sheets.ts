import type { z } from 'zod';
import type { CatchDrawingName, GuestName, ShapeName, SlotName } from './names';
import type {
  avatarLookSchema,
  catchSchema,
  chapterSchema,
  daySchema,
  itemSchema,
  lightLookSchema,
  lookLayerSchema,
  pieceSchema,
  placeSchema,
  residentSchema,
  seasonSchema,
  stepBaseSchema,
  stepSchema,
  storySchema,
  surpriseSchema,
} from './schema';

export type { CatchDrawingName, GuestName, ShapeName, SlotName };

export type PieceSheet = z.infer<typeof pieceSchema>;
export type PlaceSheet = z.infer<typeof placeSchema>;
export type ResidentSheet = z.infer<typeof residentSchema>;
export type StorySheet = z.infer<typeof storySchema>;
export type SeasonSheet = z.infer<typeof seasonSchema>;
export type DaySheet = z.infer<typeof daySchema>;
export type SurpriseSheet = z.infer<typeof surpriseSchema>;
export type CatchSheet = z.infer<typeof catchSchema>;
export type ItemSheet = z.infer<typeof itemSchema>;

export type AvatarLook = z.infer<typeof avatarLookSchema>;
export type Chapter = z.infer<typeof chapterSchema>;
export type StepBase = z.infer<typeof stepBaseSchema>;
export type Step = z.infer<typeof stepSchema>;
export type LightLook = z.infer<typeof lightLookSchema>;
export type LookLayer = z.infer<typeof lookLayerSchema>;
export type Look = Required<Omit<LookLayer, 'palette' | 'glow' | 'light'>> & {
  palette: Record<SlotName, string>;
  glow: Record<SlotName, number>;
  light: LightLook;
};

export type SceneNode = PieceSheet['nodes'][number];
export type Line = PlaceSheet['lines'][number];
export type Condition = PieceSheet['opens'];
export type Block = NonNullable<SceneNode['block']>;
export type Anchor = PieceSheet['anchor'];
export type Spot = PlaceSheet['at'];
export type Point = PlaceSheet['door'];
export type RoomSize = NonNullable<NonNullable<PlaceSheet['interior']>['size']>;
export type Change = Chapter['changes'][number];
export type UnrollShow = NonNullable<PieceSheet['show']>;
export type Time = NonNullable<Chapter['time']>;
export type SeasonId = SeasonSheet['id'];
export type Crown = NonNullable<LookLayer['crown']>;

export interface Catalog {
  pieces: Record<string, PieceSheet>;
  places: Record<string, PlaceSheet>;
  residents: Record<string, ResidentSheet>;
  stories: Record<string, StorySheet>;
  seasons: Record<string, SeasonSheet>;
  days: Record<string, DaySheet>;
  surprises: Record<string, SurpriseSheet>;
  catches: Record<string, CatchSheet>;
  items: Record<string, ItemSheet>;
  texts: Record<string, string>;
}

export type SheetFolder = keyof Catalog;

/**
 * Returns the name of the folder that holds the sheet at the given path.
 */
export function sheetFolder(path: string): string {
  return path.split('/').at(-2) ?? '';
}

/**
 * Groups sheet files into a catalog: the folder gives the sheet type and the file name its id, while the `texts` files are merged into one map.
 */
export function groupSheets(files: Record<string, unknown>): { catalog: Catalog; errors: string[] } {
  const catalog: Catalog = {
    pieces: {},
    places: {},
    residents: {},
    stories: {},
    seasons: {},
    days: {},
    surprises: {},
    catches: {},
    items: {},
    texts: {},
  };
  const errors: string[] = [];
  for (const [path, content] of Object.entries(files)) {
    const folder = sheetFolder(path);
    if (!Object.hasOwn(catalog, folder)) {
      errors.push(`${path}: cartella di schede sconosciuta "${folder}"`);
    } else if (folder === 'texts') {
      for (const [key, text] of Object.entries(content as Record<string, string>)) {
        if (Object.hasOwn(catalog.texts, key)) errors.push(`${path}, campo ${key}: chiave di testo doppia`);
        catalog.texts[key] = text;
      }
    } else {
      const fileName = path.slice(path.lastIndexOf('/') + 1, -'.json'.length);
      (catalog[folder as SheetFolder] as Record<string, unknown>)[fileName] = content;
    }
  }
  return { catalog, errors };
}
