import { z } from 'zod';
import { USUAL_ROOM } from './areas';
import { AVATAR_OPTIONS, GUEST_GAMES, ROOM_PANELS, type CatchDrawingName, type ShapeName, type SlotName } from './names';
import { groupSheets, sheetFolder, type Catalog, type SheetFolder } from './sheets';

const isString = (value: unknown) => typeof value === 'string';
const shapeName = z.custom<ShapeName>(isString);
const slotName = z.custom<SlotName>(isString);
const catchDrawingName = z.custom<CatchDrawingName>(isString);
const reportedByCatalogCheck = <Value>(isValid: (value: unknown) => boolean) => z.custom<Value>(isValid).optional() as unknown as z.ZodType<Value>;
const requiredSignObject = reportedByCatalogCheck<ShapeName>(isString);
const twoHints = reportedByCatalogCheck<[string, string]>((value) => Array.isArray(value) && value.every(isString));

const time = z.enum(['day', 'night']);
const seasonId = z.enum(['spring', 'summer', 'autumn', 'winter']);
const starLevel = z.literal([1, 2, 3]);
const texts = z.array(z.string());

const pointShape = { x: z.number(), z: z.number() };
const point = z.strictObject(pointShape);
const spot = z.strictObject({ ...pointShape, area: z.string() });
const anchor = z.strictObject({ ...pointShape, angle: z.literal([0, 90, 180, 270]) });

const condition = z.strictObject({
  cityLevel: z.number().optional(),
  stars: z.record(z.string(), starLevel).optional(),
  unrolled: z.string().optional(),
});

const line = z.strictObject({
  text: z.string(),
  when: z
    .strictObject({
      time: time.optional(),
      season: seasonId.optional(),
      day: z.string().optional(),
      storyDone: z.string().optional(),
      stars: z.strictObject({ resident: z.string(), atLeast: starLevel }).optional(),
    })
    .optional(),
});

const rectangleShape = { halfWidth: z.number(), halfDepth: z.number() };
const block = z.union([z.strictObject({ radius: z.number() }), z.strictObject(rectangleShape)]);

const sceneNode = z.strictObject({
  ...pointShape,
  id: z.string(),
  shape: shapeName,
  angle: z.number().optional(),
  scale: z.number().optional(),
  color: slotName.optional(),
  label: z.string().optional(),
  variant: z.string().optional(),
  block: block.optional(),
  lines: z.array(line).optional(),
  name: z.string().optional(),
  leadsTo: z.string().optional(),
  playsGame: z.enum(GUEST_GAMES).optional(),
  changesLook: z.boolean().optional(),
  opensPanel: z.enum(ROOM_PANELS).optional(),
});

const zone = { nodes: z.array(sceneNode), entry: point };
const change = z.strictObject({ node: z.string(), variant: z.string() });
const unrollShow = z.strictObject({ pop: z.array(z.string()), finish: z.enum(['birds', 'wave', 'gulls']) });

export const pieceSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  anchor,
  outline: z.array(z.tuple([z.number(), z.number()])),
  streets: z.array(
    z.strictObject({ id: z.string(), points: z.array(z.tuple([z.number(), z.number()])), closed: z.boolean().optional(), isTrail: z.boolean().optional() }),
  ),
  nodes: z.array(sceneNode),
  ground: z.enum(['grass', 'beach-sand']).optional(),
  water: z.array(z.strictObject({ ...pointShape, ...rectangleShape })).optional(),
  opens: condition,
  lockedLine: z.string(),
  readyLine: z.string().optional(),
  show: unrollShow.optional(),
  winterShow: unrollShow.optional(),
  tune: z.string().optional(),
});

export const placeSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['room', 'shop', 'lookout', 'closed', 'soon']),
  at: spot,
  door: point,
  shape: shapeName,
  block: block.optional(),
  color: slotName.optional(),
  variant: z.string().optional(),
  opens: condition,
  lockedLine: z.string().optional(),
  lines: z.array(line),
  interior: z
    .strictObject({
      ...zone,
      size: z.strictObject({ width: z.number().min(USUAL_ROOM.width), depth: z.number().min(USUAL_ROOM.depth) }).optional(),
      balcony: z.strictObject(zone).optional(),
    })
    .optional(),
  tune: z.string().optional(),
  boardNote: z.string().optional(),
});

export const avatarLookSchema = z.strictObject({
  skin: z.enum(AVATAR_OPTIONS.skin),
  hairStyle: z.enum(AVATAR_OPTIONS.hairStyle),
  hairColor: z.enum(AVATAR_OPTIONS.hairColor),
  top: z.enum(AVATAR_OPTIONS.top),
  bottom: z.enum(AVATAR_OPTIONS.bottom),
  accessory: z.enum(AVATAR_OPTIONS.accessory),
  topShape: z.enum(AVATAR_OPTIONS.topShape).optional(),
  bottomShape: z.enum(AVATAR_OPTIONS.bottomShape).optional(),
  headPiece: z.enum(AVATAR_OPTIONS.headPiece).optional(),
  bodyPiece: z.enum(AVATAR_OPTIONS.bodyPiece).optional(),
  backPiece: z.enum(AVATAR_OPTIONS.backPiece).optional(),
});

export const residentSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  look: avatarLookSchema,
  presence: z.enum([...time.options, 'always']),
  home: z.string().nullable(),
  at: spot,
  onlyInStory: z.boolean().optional(),
  lines: z.array(line),
  boardNotes: z.array(line),
});

export const stepBaseSchema = z.strictObject({
  id: z.string(),
  goal: z.string(),
  hints: twoHints,
  guide: spot,
  time: time.optional(),
  cast: z.array(z.strictObject({ resident: z.string(), at: spot, isTurned: z.literal(true).optional() })).optional(),
  changes: z.array(change).optional(),
});

export const stepSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...stepBaseSchema.shape, kind: z.literal('talk'), resident: z.string(), lines: texts }),
  z.strictObject({
    ...stepBaseSchema.shape,
    kind: z.literal('find'),
    object: z.string(),
    shape: shapeName,
    at: spot,
    isInSight: z.literal(true).optional(),
    line: z.string(),
  }),
  z.strictObject({
    ...stepBaseSchema.shape,
    kind: z.literal('deliver'),
    object: z.string(),
    resident: z.string(),
    lines: texts,
  }),
  z.strictObject({
    ...stepBaseSchema.shape,
    kind: z.literal('choose'),
    resident: z.string(),
    question: z.string(),
    options: z.array(z.strictObject({ id: z.string(), text: z.string(), reply: z.string(), changes: z.array(change).optional() })),
  }),
  z.strictObject({ ...stepBaseSchema.shape, kind: z.literal('use'), node: z.string(), line: z.string() }),
  z.strictObject({
    ...stepBaseSchema.shape,
    kind: z.literal('order'),
    prompt: z.string(),
    pieces: z.array(z.strictObject({ id: z.string(), text: z.string() })),
  }),
]);

export const chapterSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  condition,
  time: time.optional(),
  cast: z.array(z.string()).optional(),
  steps: z.array(stepSchema),
  changes: z.array(change),
  rewards: z.array(z.string()),
});

export const storySchema = z.strictObject({
  id: z.string(),
  kind: z.enum(['resident', 'finale', 'day']),
  leader: z.string(),
  signObject: requiredSignObject,
  signAt: spot.optional(),
  isUnfinished: z.literal(true).optional(),
  chapters: z.array(chapterSchema),
});

export const lightLookSchema = z.strictObject({
  sky: z.string(),
  hemisphere: z.number(),
  sun: z.number(),
  sunColor: z.string(),
});

export const lookLayerSchema = z.strictObject({
  palette: z.partialRecord(slotName, z.string()).optional(),
  glow: z.partialRecord(slotName, z.number()).optional(),
  variants: z.record(z.string(), z.string()).optional(),
  crown: z.enum(['green', 'blossom', 'autumn', 'snow']).optional(),
  shopWindow: z.string().optional(),
  particles: z.enum(['none', 'petals', 'leaves', 'snow']).optional(),
  light: lightLookSchema.partial().optional(),
});

export const seasonSchema = z.strictObject({ id: seasonId, layer: lookLayerSchema });

export const daySchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  date: z.string(),
  firstDate: z.string(),
  layer: lookLayerSchema,
  story: z.string(),
  boardNote: z.string(),
});

export const surpriseSchema = z.strictObject({
  id: z.string(),
  at: spot,
  time: z.enum([...time.options, 'always']),
  node: sceneNode,
  lines: texts,
  sticker: z.string(),
  item: z.string().optional(),
  boardNote: z.string(),
});

export const catchSchema = z.strictObject({ id: z.string(), number: z.number(), name: z.string(), drawing: catchDrawingName, text: z.string() });

export const itemSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  shape: shapeName,
  footprint: z.strictObject({ width: z.number(), depth: z.number() }),
  surface: z.enum(['floor', 'wall']),
  earnedBy: z.union([
    z.strictObject({ chapter: z.string() }),
    z.strictObject({ day: z.string() }),
    z.strictObject({ surprise: z.string() }),
  ]),
});

const schemaByFolder: Record<SheetFolder, z.ZodType> = {
  pieces: pieceSchema,
  places: placeSchema,
  residents: residentSchema,
  stories: storySchema,
  seasons: seasonSchema,
  days: daySchema,
  surprises: surpriseSchema,
  catches: catchSchema,
  items: itemSchema,
  texts: z.record(z.string(), z.string()),
};

const italianError = z.locales.it().localeError;

/**
 * Validates the shape of every sheet, keyed by a path ending in `folder/id.json`, and groups the valid ones into a catalog.
 */
export function parseSheets(files: Record<string, unknown>): { catalog: Catalog; errors: string[] } {
  const errors: string[] = [];
  const validFiles: Record<string, unknown> = {};
  for (const [path, content] of Object.entries(files)) {
    const folder = sheetFolder(path);
    const schema = Object.hasOwn(schemaByFolder, folder) ? schemaByFolder[folder as SheetFolder] : undefined;
    const result = schema?.safeParse(content, { error: italianError });
    if (result && !result.success) {
      errors.push(...result.error.issues.map((issue) => `${path}, campo ${issue.path.join('.') || '(scheda)'}: ${issue.message}`));
    } else {
      validFiles[path] = content;
    }
  }
  const grouped = groupSheets(validFiles);
  return { catalog: grouped.catalog, errors: [...errors, ...grouped.errors] };
}
