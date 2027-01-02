import { findZone, listZones, roomSize, USUAL_ROOM, type Zone } from './areas';
import { distanceBetween, toWorld } from './geometry';
import { buildCityArea, buildRoomArea, isUncovered, SPEEDS } from './movement';
import { CATCH_DRAWINGS, SHAPE_NAMES, SLOT_NAMES, VARIANT_NAMES } from './names';
import { findBlockedSteps } from './playthrough';
import type { Catalog, Change, Condition, Line, LookLayer, PlaceSheet, Point, SceneNode, ShapeName, SheetFolder, Spot, Step, StorySheet } from './sheets';
import { EXIT_REACH, exitOf, frontOfPerson, nearestVisitable, visitUsableNode, type Visitable } from './spots';
import { buildStreetGraph, findDetachedStreets, findRoute } from './streets';
import { simulateTrip, type Trip } from './trips';

const HIDDEN = 'hidden';
const GAME_ONLY_INSIDE = 'solo dentro un luogo un nodo apre un gioco';
const LOOK_ONLY_INSIDE = 'solo dentro un luogo un nodo cambia l’aspetto';
const PANEL_ONLY_INSIDE = 'solo dentro un luogo un nodo apre un pannello';
const MAX_TEXT_LENGTH = 140;
const MIN_GUIDE_DISTANCE = 3;
const MIN_EXIT_DISTANCE = 3;
const TRIP_FRAME_SECONDS = 1 / 30;

function walkInside({ place, entry, isBalcony }: Zone, target: Point): Trip {
  return simulateTrip(entry, [target], buildRoomArea(place, {}, isBalcony), SPEEDS.room.walking, TRIP_FRAME_SECONDS);
}

function isWithinReachInside(catalog: Catalog, zone: Zone, node: SceneNode): boolean {
  const visitable = visitUsableNode(zone.id, true, false, node);
  return nearestVisitable({ area: zone.id, ...walkInside(zone, visitable.front).at }, [visitable], catalog) !== null;
}

/**
 * Returns a function that walks from the door of `home`, with every piece open, and tells whether a spot can be reached and no obstacle covers it; spots of unknown areas count as reached, because they are reported elsewhere.
 */
function createReachCheck(catalog: Catalog): (spot: Spot) => boolean {
  const { pieces, places } = catalog;
  const home = Object.hasOwn(places, 'home') ? places.home : undefined;
  if (!home || !Object.hasOwn(pieces, home.at.area)) return () => true;
  const start = toWorld(pieces[home.at.area].anchor, home.door);
  const cityArea = buildCityArea(catalog, Object.keys(pieces), {});
  const graph = buildStreetGraph(Object.values(pieces));

  return (spot) => {
    if (Object.hasOwn(pieces, spot.area)) {
      const target = toWorld(pieces[spot.area].anchor, spot);
      return (
        isUncovered(cityArea, target) &&
        simulateTrip(start, findRoute(graph, start, target, cityArea), cityArea, SPEEDS.city.walking, TRIP_FRAME_SECONDS).ended === 'arrived'
      );
    }
    const zone = findZone(spot.area, catalog);
    if (!zone) return true;
    const target = { x: spot.x, z: spot.z };
    return isUncovered(buildRoomArea(zone.place, {}, zone.isBalcony), target) && walkInside(zone, target).ended === 'arrived';
  };
}

/**
 * Checks references, texts and story rules across the whole catalog and returns one Italian message for each problem.
 */
export function checkCatalog(catalog: Catalog, releasedIds: string[] = []): string[] {
  const errors: string[] = [];
  const nodeFiles = new Map<string, string>();
  const nodeShapes = new Map<string, ShapeName>();
  const chapterFiles = new Map<string, string>();
  const objectFiles = new Map<string, string>();

  const report = (file: string, field: string, message: string) => errors.push(`${file}, campo ${field}: ${message}`);
  const sheetsOf = <Folder extends SheetFolder>(folder: Folder) =>
    Object.entries(catalog[folder]).map(([id, sheet]) => ({ id, file: `${folder}/${id}.json`, sheet: sheet as Catalog[Folder][string] }));

  function claimId(files: Map<string, string>, kind: string, id: string, file: string, field: string) {
    const owner = files.get(id);
    if (owner) report(file, field, `id di ${kind} "${id}" doppio, già usato in ${owner}`);
    else files.set(id, file);
  }

  function claimLocalIds(file: string, field: string, entries: { id: string }[]) {
    const ids = new Set<string>();
    entries.forEach(({ id }, index) => {
      if (ids.has(id)) report(file, `${field}.${index}.id`, `id "${id}" doppio`);
      ids.add(id);
    });
  }

  function checkReference(file: string, field: string, kind: string, exists: boolean, id: string) {
    if (!exists) report(file, field, `${kind} "${id}" non esiste`);
  }

  const checkSheetReference = (file: string, field: string, kind: string, folder: SheetFolder, id: string) =>
    checkReference(file, field, kind, Object.hasOwn(catalog[folder], id), id);
  const checkNodeReference = (file: string, field: string, id: string) => checkReference(file, field, 'il nodo', nodeFiles.has(id), id);
  const checkShape = (file: string, field: string, shape: string) =>
    checkReference(file, field, 'la forma', (SHAPE_NAMES as readonly string[]).includes(shape), shape);
  function checkVariant(file: string, field: string, shape: ShapeName, variant: string | undefined) {
    const known = VARIANT_NAMES[shape];
    if (known && variant !== undefined && variant !== HIDDEN) checkReference(file, field, `l'aspetto di ${shape}`, known.includes(variant), variant);
  }
  function checkChange(file: string, field: string, { node, variant }: Change) {
    checkNodeReference(file, `${field}.node`, node);
    const shape = nodeShapes.get(node);
    if (shape) checkVariant(file, `${field}.variant`, shape, variant);
  }
  const checkSlot = (file: string, field: string, slot: string) =>
    checkReference(file, field, 'il colore', (SLOT_NAMES as readonly string[]).includes(slot), slot);

  function checkText(file: string, field: string, text: string) {
    if (!text.trim()) report(file, field, 'testo vuoto');
    else if (text.length > MAX_TEXT_LENGTH) report(file, field, `testo di ${text.length} caratteri, il massimo è ${MAX_TEXT_LENGTH}`);
  }

  function checkCanFinish(file: string, field: string, list: unknown[], reason: string) {
    if (list.length === 0) report(file, field, `la storia non può finire: ${reason}`);
  }

  function checkTextList(file: string, field: string, list: string[]) {
    if (list.length === 0) report(file, field, 'testo vuoto');
    list.forEach((text, index) => checkText(file, `${field}.${index}`, text));
  }

  function checkLines(file: string, field: string, lines: Line[]) {
    lines.forEach(({ text, when }, index) => {
      checkText(file, `${field}.${index}.text`, text);
      if (when?.day !== undefined) checkSheetReference(file, `${field}.${index}.when.day`, 'la giornata', 'days', when.day);
      if (when?.storyDone !== undefined) {
        checkSheetReference(file, `${field}.${index}.when.storyDone`, 'la storia', 'stories', when.storyDone);
      }
      if (when?.stars) checkSheetReference(file, `${field}.${index}.when.stars.resident`, "l'abitante", 'residents', when.stars.resident);
    });
  }

  function checkUsualLine(file: string, field: string, lines: Line[]) {
    if (lines.every(({ when }) => when)) report(file, field, 'serve almeno una frase senza "when"');
  }

  function checkCondition(file: string, field: string, condition: Condition) {
    if (condition.unrolled !== undefined) checkSheetReference(file, `${field}.unrolled`, 'il pezzo', 'pieces', condition.unrolled);
    for (const resident of Object.keys(condition.stars ?? {})) {
      checkSheetReference(file, `${field}.stars`, "l'abitante", 'residents', resident);
    }
  }

  const isKnownArea = (area: string) => Object.hasOwn(catalog.pieces, area) || findZone(area, catalog) !== undefined;
  const checkSpot = (file: string, field: string, { area }: Spot) => checkReference(file, `${field}.area`, "l'area", isKnownArea(area), area);
  const isInReach = (spot: Spot, visitable: Visitable) => nearestVisitable(spot, [visitable], catalog) !== null;

  function checkMeeting(file: string, field: string, { guide, cast }: Step, resident: string) {
    const at = cast?.find((actor) => actor.resident === resident)?.at ?? catalog.residents[resident]?.at;
    if (!at || !isKnownArea(at.area) || !isKnownArea(guide.area)) return;
    if (!isInReach(guide, { kind: 'resident', id: resident, front: frontOfPerson(at, catalog.pieces[at.area]?.anchor) })) {
      report(file, `${field}.guide`, `la guida è troppo lontana da "${resident}"`);
    }
  }

  function checkSearch(file: string, field: string, { guide, at, object, isInSight }: Extract<Step, { kind: 'find' }>) {
    if (isInSight) {
      if (!isInReach(guide, { kind: 'object', id: object, front: at })) report(file, `${field}.guide`, "dalla guida non si raccoglie l'oggetto, che è in vista");
    } else if (guide.area === at.area && distanceBetween(guide, at) < MIN_GUIDE_DISTANCE) {
      report(file, `${field}.guide`, `la guida è a meno di ${MIN_GUIDE_DISTANCE} unità dall'oggetto da trovare`);
    }
  }

  function checkNode(file: string, field: string, node: SceneNode) {
    checkShape(file, `${field}.shape`, node.shape);
    checkVariant(file, `${field}.variant`, node.shape, node.variant);
    if (node.color !== undefined) checkSlot(file, `${field}.color`, node.color);
    if (node.label !== undefined) checkText(file, `${field}.label`, node.label);
    if (node.name !== undefined) checkText(file, `${field}.name`, node.name);
    checkLines(file, `${field}.lines`, node.lines ?? []);
    if (node.lines && node.leadsTo === undefined) checkUsualLine(file, `${field}.lines`, node.lines);
  }

  function checkInterior(file: string, place: PlaceSheet) {
    const zones = listZones(place);
    const exits = [...zones.map(({ id }) => id), place.at.area];
    for (const zone of zones) {
      const field = zone.isBalcony ? 'interior.balcony.nodes' : 'interior.nodes';
      zone.nodes.forEach((node, index) => {
        const { block, lines, leadsTo, playsGame, changesLook, opensPanel, name } = node;
        if (block && !('radius' in block)) report(file, `${field}.${index}.block`, 'in un interno gli ostacoli sono solo rotondi');
        if (leadsTo !== undefined && (leadsTo === zone.id || !exits.includes(leadsTo))) {
          report(file, `${field}.${index}.leadsTo`, `da qui non si arriva a "${leadsTo}"`);
        }
        if (!lines && leadsTo === undefined && playsGame === undefined && !changesLook && opensPanel === undefined) return;
        if (name === undefined) report(file, `${field}.${index}.name`, 'una cosa da guardare o da usare vuole un nome');
        if (!isWithinReachInside(catalog, zone, node)) report(file, `${field}.${index}`, `"${node.id}" irraggiungibile`);
      });
    }
    const [room, balcony] = zones;
    if (room && distanceBetween(room.entry, exitOf(place)) - EXIT_REACH < MIN_EXIT_DISTANCE) {
      report(file, 'interior.entry', `chi entra parte a meno di ${MIN_EXIT_DISTANCE} unità dal punto in cui si esce`);
    }
    if (!balcony) return;
    if (roomSize(place).width !== USUAL_ROOM.width) {
      report(file, 'interior.size', `una stanza con la balconata è larga ${USUAL_ROOM.width} unità`);
    }
    const isLinked = (from: Zone, to: Zone) => from.nodes.some(({ leadsTo }) => leadsTo === to.id);
    if (!isLinked(room, balcony)) report(file, 'interior.nodes', 'manca la scala per salire sulla balconata');
    if (!isLinked(balcony, room)) report(file, 'interior.balcony.nodes', 'manca la scala per scendere dalla balconata');
  }

  function checkLayer(file: string, layer: LookLayer) {
    for (const slot of Object.keys(layer.palette ?? {})) checkSlot(file, 'layer.palette', slot);
    for (const slot of Object.keys(layer.glow ?? {})) checkSlot(file, 'layer.glow', slot);
    for (const node of Object.keys(layer.variants ?? {})) checkNodeReference(file, 'layer.variants', node);
  }

  function checkStep(file: string, field: string, step: Step) {
    checkText(file, `${field}.goal`, step.goal);
    if (step.hints?.length === 2) checkTextList(file, `${field}.hints`, step.hints);
    else report(file, `${field}.hints`, 'ogni passo vuole due hint');
    checkSpot(file, `${field}.guide`, step.guide);
    step.cast?.forEach(({ resident, at }, index) => {
      checkSheetReference(file, `${field}.cast.${index}.resident`, "l'abitante", 'residents', resident);
      checkSpot(file, `${field}.cast.${index}.at`, at);
    });
    step.changes?.forEach((change, index) => checkChange(file, `${field}.changes.${index}`, change));
    switch (step.kind) {
      case 'talk':
      case 'deliver':
        checkSheetReference(file, `${field}.resident`, "l'abitante", 'residents', step.resident);
        checkTextList(file, `${field}.lines`, step.lines);
        checkMeeting(file, field, step, step.resident);
        break;
      case 'find':
        checkShape(file, `${field}.shape`, step.shape);
        checkSpot(file, `${field}.at`, step.at);
        checkText(file, `${field}.line`, step.line);
        checkSearch(file, field, step);
        break;
      case 'choose':
        checkSheetReference(file, `${field}.resident`, "l'abitante", 'residents', step.resident);
        checkText(file, `${field}.question`, step.question);
        checkCanFinish(file, `${field}.options`, step.options, 'scelta senza risposte');
        claimLocalIds(file, `${field}.options`, step.options);
        step.options.forEach(({ text, reply, changes }, index) => {
          checkText(file, `${field}.options.${index}.text`, text);
          checkText(file, `${field}.options.${index}.reply`, reply);
          changes?.forEach((change, changeIndex) => checkChange(file, `${field}.options.${index}.changes.${changeIndex}`, change));
        });
        checkMeeting(file, field, step, step.resident);
        break;
      case 'use':
        checkNodeReference(file, `${field}.node`, step.node);
        checkText(file, `${field}.line`, step.line);
        break;
      case 'order':
        checkText(file, `${field}.prompt`, step.prompt);
        checkCanFinish(file, `${field}.pieces`, step.pieces, 'ordine senza pezzi');
        claimLocalIds(file, `${field}.pieces`, step.pieces);
        step.pieces.forEach(({ text }, index) => checkText(file, `${field}.pieces.${index}.text`, text));
        break;
    }
  }

  function checkReward(file: string, field: string, story: StorySheet, chapter: string, itemId: string) {
    checkSheetReference(file, field, "l'oggetto", 'items', itemId);
    const earnedBy = catalog.items[itemId]?.earnedBy;
    if (!earnedBy) return;
    const isFromHere =
      ('chapter' in earnedBy && earnedBy.chapter === chapter) || ('day' in earnedBy && catalog.days[earnedBy.day]?.story === story.id);
    if (!isFromHere) report(file, field, `l'oggetto "${itemId}" dichiara un'altra provenienza`);
  }

  const folders = Object.keys(catalog) as SheetFolder[];
  for (const folder of folders.filter((name) => name !== 'texts')) {
    for (const { id, file, sheet } of sheetsOf(folder)) {
      const sheetId = (sheet as { id: string }).id;
      if (sheetId !== id) report(file, 'id', `l'id "${sheetId}" è diverso dal nome del file`);
    }
  }

  const nodeLists = [
    ...sheetsOf('pieces').map(({ file, sheet }) => ({ file, field: 'nodes', nodes: sheet.nodes })),
    ...sheetsOf('places').map(({ file, sheet }) => ({ file, field: 'interior.nodes', nodes: sheet.interior?.nodes ?? [] })),
    ...sheetsOf('places').map(({ file, sheet }) => ({ file, field: 'interior.balcony.nodes', nodes: sheet.interior?.balcony?.nodes ?? [] })),
    ...sheetsOf('surprises').map(({ file, sheet }) => ({ file, field: 'node', nodes: [sheet.node] })),
  ];
  for (const { file, field, nodes } of nodeLists) {
    nodes.forEach((node, index) => {
      claimId(nodeFiles, 'nodo', node.id, file, `${field}.${index}.id`);
      nodeShapes.set(node.id, node.shape);
    });
  }
  for (const { file, sheet } of sheetsOf('stories')) {
    sheet.chapters.forEach((chapter, index) => claimId(chapterFiles, 'capitolo', chapter.id, file, `chapters.${index}.id`));
  }
  for (const { file, field, nodes } of nodeLists) {
    nodes.forEach((node, index) => checkNode(file, `${field}.${index}`, node));
  }

  for (const { file, sheet } of sheetsOf('pieces')) {
    checkText(file, 'name', sheet.name);
    checkText(file, 'lockedLine', sheet.lockedLine);
    if (sheet.readyLine !== undefined) checkText(file, 'readyLine', sheet.readyLine);
    checkCondition(file, 'opens', sheet.opens);
    claimLocalIds(file, 'streets', sheet.streets);
    sheet.streets.forEach(({ points }, index) => {
      if (points.length < 2) report(file, `streets.${index}.points`, 'una strada vuole almeno due punti');
    });
    sheet.nodes.forEach(({ shape, block, lines, leadsTo, playsGame, changesLook, opensPanel }, index) => {
      if (leadsTo !== undefined) report(file, `nodes.${index}.leadsTo`, 'solo dentro un luogo un nodo porta altrove');
      if (playsGame !== undefined) report(file, `nodes.${index}.playsGame`, GAME_ONLY_INSIDE);
      if (changesLook !== undefined) report(file, `nodes.${index}.changesLook`, LOOK_ONLY_INSIDE);
      if (opensPanel !== undefined) report(file, `nodes.${index}.opensPanel`, PANEL_ONLY_INSIDE);
      if (!lines) return;
      if (shape !== 'friend-house') report(file, `nodes.${index}.lines`, 'in città solo una casetta mostra una frase');
      else if (!block) report(file, `nodes.${index}.block`, 'una casetta con una frase vuole un ostacolo');
    });
    sheet.show?.pop.forEach((node, index) => checkNodeReference(file, `show.pop.${index}`, node));
    sheet.winterShow?.pop.forEach((node, index) => checkNodeReference(file, `winterShow.pop.${index}`, node));
  }

  for (const { file, sheet } of sheetsOf('places')) {
    checkText(file, 'name', sheet.name);
    checkSpot(file, 'at', sheet.at);
    checkShape(file, 'shape', sheet.shape);
    checkVariant(file, 'variant', sheet.shape, sheet.variant);
    if (sheet.color !== undefined) checkSlot(file, 'color', sheet.color);
    checkCondition(file, 'opens', sheet.opens);
    checkLines(file, 'lines', sheet.lines);
    if (sheet.lockedLine !== undefined) checkText(file, 'lockedLine', sheet.lockedLine);
    else if (sheet.kind === 'closed') report(file, 'lockedLine', 'un luogo chiuso vuole la sua frase');
    const isAlwaysOpen = sheet.interior !== undefined && Object.keys(sheet.opens).length === 0;
    if (sheet.lockedLine === undefined && !isAlwaysOpen) checkUsualLine(file, 'lines', sheet.lines);
    if (sheet.boardNote !== undefined) checkText(file, 'boardNote', sheet.boardNote);
    if ((sheet.kind === 'room' || sheet.kind === 'lookout') && !sheet.interior) {
      report(file, 'interior', `un luogo di tipo ${sheet.kind} vuole un interno`);
    }
    checkInterior(file, sheet);
  }

  for (const { file, sheet } of sheetsOf('residents')) {
    checkText(file, 'name', sheet.name);
    checkSpot(file, 'at', sheet.at);
    if (sheet.home !== null) {
      checkReference(file, 'home', 'la casa', nodeFiles.has(sheet.home) || Object.hasOwn(catalog.places, sheet.home), sheet.home);
    }
    checkLines(file, 'lines', sheet.lines);
    if (!sheet.onlyInStory) checkUsualLine(file, 'lines', sheet.lines);
    checkLines(file, 'boardNotes', sheet.boardNotes);
  }

  for (const { file, sheet } of sheetsOf('stories')) {
    checkSheetReference(file, 'leader', "l'abitante", 'residents', sheet.leader);
    if (sheet.signObject === undefined) report(file, 'signObject', "manca l'oggetto del segno");
    else checkShape(file, 'signObject', sheet.signObject);
    if (sheet.signAt) checkSpot(file, 'signAt', sheet.signAt);
    const stepFiles = new Map<string, string>();
    checkCanFinish(file, 'chapters', sheet.chapters, 'nessun capitolo');
    sheet.chapters.forEach((chapter, chapterIndex) => {
      const field = `chapters.${chapterIndex}`;
      checkText(file, `${field}.title`, chapter.title);
      checkCondition(file, `${field}.condition`, chapter.condition);
      chapter.cast?.forEach((resident, index) => checkSheetReference(file, `${field}.cast.${index}`, "l'abitante", 'residents', resident));
      checkCanFinish(file, `${field}.steps`, chapter.steps, 'capitolo senza passi');
      chapter.steps.forEach((step, index) => {
        claimId(stepFiles, 'passo', step.id, file, `${field}.steps.${index}.id`);
        checkStep(file, `${field}.steps.${index}`, step);
        if (step.kind === 'find' && objectFiles.get(step.object) !== file) {
          claimId(objectFiles, 'oggetto da trovare', step.object, file, `${field}.steps.${index}.object`);
        }
      });
      chapter.changes.forEach((change, index) => checkChange(file, `${field}.changes.${index}`, change));
      chapter.rewards.forEach((item, index) => checkReward(file, `${field}.rewards.${index}`, sheet, chapter.id, item));
    });
  }

  for (const { file, sheet } of sheetsOf('seasons')) checkLayer(file, sheet.layer);

  for (const { file, sheet } of sheetsOf('days')) {
    checkText(file, 'name', sheet.name);
    checkText(file, 'boardNote', sheet.boardNote);
    checkSheetReference(file, 'story', 'la storia', 'stories', sheet.story);
    checkLayer(file, sheet.layer);
  }

  for (const { id, file, sheet } of sheetsOf('surprises')) {
    checkSpot(file, 'at', sheet.at);
    checkTextList(file, 'lines', sheet.lines);
    if (sheet.node.playsGame !== undefined) report(file, 'node.playsGame', GAME_ONLY_INSIDE);
    if (sheet.node.changesLook !== undefined) report(file, 'node.changesLook', LOOK_ONLY_INSIDE);
    if (sheet.node.opensPanel !== undefined) report(file, 'node.opensPanel', PANEL_ONLY_INSIDE);
    checkText(file, 'sticker', sheet.sticker);
    checkText(file, 'boardNote', sheet.boardNote);
    if (sheet.item !== undefined) {
      checkSheetReference(file, 'item', "l'oggetto", 'items', sheet.item);
      const earnedBy = catalog.items[sheet.item]?.earnedBy;
      if (earnedBy && !('surprise' in earnedBy && earnedBy.surprise === id)) {
        report(file, 'item', `l'oggetto "${sheet.item}" dichiara un'altra provenienza`);
      }
    }
  }

  const catchNumbers = new Set<number>();
  for (const { file, sheet } of sheetsOf('catches')) {
    checkText(file, 'name', sheet.name);
    checkText(file, 'text', sheet.text);
    checkReference(file, 'drawing', 'il disegno', (CATCH_DRAWINGS as readonly string[]).includes(sheet.drawing), sheet.drawing);
    if (catchNumbers.has(sheet.number)) report(file, 'number', `il numero ${sheet.number} è già di un'altra cattura`);
    catchNumbers.add(sheet.number);
  }

  for (const { file, sheet } of sheetsOf('items')) {
    checkText(file, 'name', sheet.name);
    checkShape(file, 'shape', sheet.shape);
    const { earnedBy } = sheet;
    if ('chapter' in earnedBy) {
      checkReference(file, 'earnedBy.chapter', 'il capitolo', chapterFiles.has(earnedBy.chapter), earnedBy.chapter);
    } else if ('day' in earnedBy) {
      checkSheetReference(file, 'earnedBy.day', 'la giornata', 'days', earnedBy.day);
    } else {
      checkSheetReference(file, 'earnedBy.surprise', 'la sorpresa', 'surprises', earnedBy.surprise);
    }
  }

  for (const [key, text] of Object.entries(catalog.texts)) checkText('texts', key, text);

  const pieces = sheetsOf('pieces');
  for (const { piece, street } of findDetachedStreets(pieces.map(({ sheet }) => sheet))) {
    const { file, sheet } = pieces[piece];
    report(file, `streets.${street}`, `la strada "${sheet.streets[street].id}" non è collegata alle altre`);
  }

  const isReachable = createReachCheck(catalog);
  const checkReach = (file: string, field: string, target: string, spot: Spot) => {
    if (!isReachable(spot)) report(file, field, `${target} irraggiungibile`);
  };
  for (const { file, sheet } of sheetsOf('places')) checkReach(file, 'door', 'porta', { ...sheet.door, area: sheet.at.area });
  for (const { file, sheet } of sheetsOf('residents')) checkReach(file, 'at', 'abitante', sheet.at);
  for (const { file, sheet } of sheetsOf('stories')) {
    sheet.chapters.forEach(({ steps }, chapterIndex) =>
      steps.forEach((step, index) => {
        const field = `chapters.${chapterIndex}.steps.${index}`;
        checkReach(file, `${field}.guide`, 'guida', step.guide);
        if (step.kind === 'find') checkReach(file, `${field}.at`, 'oggetto', step.at);
        step.cast?.forEach(({ at }, castIndex) => checkReach(file, `${field}.cast.${castIndex}.at`, 'abitante', at));
      }),
    );
  }

  if (errors.length === 0) {
    for (const { story, chapter, step, isStarted } of findBlockedSteps(catalog)) {
      const { chapters } = catalog.stories[story];
      const chapterIndex = chapters.findIndex(({ id }) => id === chapter);
      const field = `chapters.${chapterIndex}`;
      const file = `stories/${story}.json`;
      if (isStarted) {
        const stepIndex = chapters[chapterIndex].steps.findIndex(({ id }) => id === step);
        const reason = "il luogo è ancora chiuso o l'abitante non c'è a quell'ora";
        report(file, `${field}.steps.${stepIndex}`, `la storia "${story}" si blocca al passo "${step}": ${reason}`);
      } else {
        report(file, `${field}.condition`, `la storia "${story}" si blocca prima del passo "${step}": la condizione non si avvera mai`);
      }
    }
  }

  for (const releasedId of releasedIds) {
    const [folder, id] = releasedId.split('/');
    if (!Object.hasOwn(catalog[folder as SheetFolder] ?? {}, id)) errors.push(`${releasedId}: id già pubblicato e ora sparito`);
  }

  return errors;
}
