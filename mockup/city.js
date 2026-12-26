import * as THREE from 'three';
import { bake, ball, blob, box, extrude, group, live, part, ring, roundedShape, sign, star, ticks, tube } from './kit.js';
import { query } from './fps.js';

const GRASS = '#7ccf4f', GRASS_DARK = '#5fb53f', ASPHALT = '#5a5f73', KERB = '#d9dde6', WHITE = '#ffffff', SAND = '#f0d9a4';
const RED = '#e5342b', BLUE = '#2f7fd6', YELLOW = '#ffc629', GREEN = '#2f9e4f', INK = '#23264d', WOOD = '#a8663a';
const LEAVES = ['#3fa34d', '#2f8f46', '#58b84a'];
const ROAD = 5.4, THICKNESS = 2;
const PIECE = { start: 50, end: 80, halfDepth: 13 };
const FLAT = { flat: true };

/* ---------- streets ---------- */
const curve = (points, closed = false) => new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed);
const ROUNDABOUT = { x: -10, z: 0, radius: 5.5 };
const JUNCTIONS = [[2, -20], [0, 19], [-36, 0], [37, 0], [-15.5, 0], [-4.5, 0], [-10, -5.5], [-10, 5.5]];
const loop = curve([[-36, 0], [-33, -17], [-16, -23], [2, -20], [18, -23], [34, -17], [37, 0], [33, 17], [16, 23], [0, 19], [-16, 23], [-33, 17]], true);
const circle = curve(Array.from({ length: 12 }, (_, i) => [ROUNDABOUT.x + Math.cos((i * Math.PI) / 6) * ROUNDABOUT.radius, ROUNDABOUT.z + Math.sin((i * Math.PI) / 6) * ROUNDABOUT.radius]), true);
const streets = [
  loop, circle,
  curve([[-36, 0], [-26, 0.8], [-15.5, 0]]),
  curve([[2, -20], [-3, -12], [-10, -5.5]]),
  curve([[0, 19], [-5, 12], [-10, 5.5]]),
  curve([[37, 0], [24, -3], [10, 3], [-4.5, 0]]),
  curve([[37, 0], [43, 0], [PIECE.start, 0]]),
];
const pieceStreet = curve([[PIECE.start, 0], [62, 0], [74, 0]]);
function sample(line, spacing) {
  const count = Math.max(2, Math.round(line.getLength() / spacing));
  return Array.from({ length: count + 1 }, (_, i) => {
    const point = line.getPointAt(i / count), tangent = line.getTangentAt(i / count);
    return { x: point.x, z: point.z, tx: tangent.x, tz: tangent.z };
  });
}
function ribbon(points, width, y) {
  const positions = [], half = width / 2;
  const edge = ({ x, z, tx, tz }, side) => [x - tz * side * half, y, z + tx * side * half];
  for (let i = 1; i < points.length; i++) {
    const a = edge(points[i - 1], -1), b = edge(points[i - 1], 1), c = edge(points[i], -1), d = edge(points[i], 1);
    positions.push(...a, ...b, ...c, ...b, ...d, ...c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return geometry;
}
const distanceTo = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function paveStreet(parent, line, crossings) {
  const points = sample(line, 0.5);
  part(ribbon(points, ROAD + 0.9, 0.03), KERB, [0, 0, 0], parent, FLAT);
  part(ribbon(points, ROAD, 0.07), ASPHALT, [0, 0, 0], parent, FLAT);
  for (let i = 2; i + 3 < points.length; i += 6) {
    const middle = points[i + 1];
    const busy = JUNCTIONS.some(([x, z]) => Math.hypot(x - middle.x, z - middle.z) < 4) || crossings.some((crossing) => distanceTo(crossing, middle) < 2.6);
    if (!busy) part(ribbon(points.slice(i, i + 4), 0.28, 0.11), WHITE, [0, 0, 0], parent, FLAT);
  }
}
function paintCrossing(parent, { x, z, tx, tz }) {
  for (let i = -2; i <= 2; i++) {
    const center = { x: x - tz * i, z: z + tx * i };
    const ends = [-1, 1].map((side) => ({ x: center.x + tx * side, z: center.z + tz * side, tx, tz }));
    part(ribbon(ends, 0.55, 0.11), WHITE, [0, 0, 0], parent, FLAT);
  }
}

/* ---------- small models ---------- */
const lying = { rotation: [-Math.PI / 2, 0, 0], flat: true };
function mat(parent, x, z, width, depth, color, y = 0.05, radius = 0.6) {
  return part(new THREE.ShapeGeometry(roundedShape(width, depth, Math.min(radius, width / 2.01, depth / 2.01))), color, [x, y, z], parent, lying);
}
function tree(parent, x, z, size, color) {
  const node = group(parent, x, 0, z);
  node.scale.setScalar(size);
  part(tube(0.2, 0.28, 1.4, 10), WOOD, [0, 0.7, 0], node);
  part(blob(1.05), color, [0, 2.1, 0], node);
  part(blob(0.7), color, [0.6, 1.6, 0.25], node);
  part(blob(0.66), color, [-0.55, 1.7, 0.2], node);
}
function pine(parent, x, z, size) {
  const node = group(parent, x, 0, z);
  node.scale.setScalar(size);
  part(tube(0.2, 0.25, 0.8, 10), WOOD, [0, 0.4, 0], node);
  [[1.25, 1.5, 1.3], [1, 1.3, 2.2], [0.7, 1.2, 3]].forEach(([radius, height, y]) => part(new THREE.ConeGeometry(radius, height, 14), LEAVES[1], [0, y, 0], node));
}
function bush(parent, x, z, size, color) {
  part(blob(0.8 * size), color, [x, 0.35 * size, z], parent, { scale: [1.2, 0.85, 1] });
  part(blob(0.55 * size), color, [x + 0.8 * size, 0.25 * size, z + 0.15], parent);
}
function fence(parent, x, z, count, angle = 0) {
  const node = group(parent, x, 0, z);
  node.rotation.y = angle;
  for (let i = 0; i < count; i++) part(box(0.3, 1.1, 0.18, 0.08), WOOD, [i * 0.7, 0.55, 0], node);
  part(box(count * 0.7, 0.18, 0.12, 0.05), WOOD, [((count - 1) * 0.7) / 2, 0.7, -0.12], node);
}
function car(parent, color, x = 0, z = 0, angle = 0) {
  const node = group(parent, x, 0, z);
  node.rotation.y = angle;
  part(box(1.5, 0.7, 2.9, 0.3), color, [0, 0.65, 0], node);
  part(box(1.3, 0.7, 1.5, 0.3), '#bfe9f7', [0, 1.2, -0.15], node);
  part(box(1.32, 0.18, 1.35, 0.08), color, [0, 1.55, -0.15], node);
  for (const side of [-1, 1]) for (const front of [-0.9, 0.9]) part(tube(0.36, 0.36, 0.3, 14), INK, [side * 0.72, 0.36, front], node, { rotation: [0, 0, Math.PI / 2] });
  for (const side of [-1, 1]) part(ball(0.16), '#fff3b0', [side * 0.45, 0.72, 1.42], node);
  return node;
}
function gable(width, depth, height) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0).lineTo(width / 2, 0).lineTo(0, height).lineTo(-width / 2, 0);
  return extrude(shape, depth, 0.12);
}
function house(parent, { x, z, width = 5.4, depth = 4, height = 3, wall, roof, name, awning }) {
  const node = group(parent, x, 0, z), front = depth / 2;
  part(box(width, height, depth, 0.2), wall, [0, height / 2, 0], node);
  part(gable(width + 1.2, depth + 1, width * 0.42), roof, [0, height - 0.1, 0], node);
  part(box(0.8, 1.7, 0.8, 0.1), WHITE, [width * 0.27, height + width * 0.3, -0.6], node);
  part(box(1.2, 1.7, 0.25, 0.1), roof, [0, 0.85, front], node);
  part(ball(0.1), YELLOW, [0.38, 0.85, front + 0.16], node);
  for (const side of [-1, 1]) {
    part(box(1.25, 1.1, 0.2, 0.1), WHITE, [side * width * 0.31, 1.15, front], node);
    part(box(0.95, 0.8, 0.2, 0.08), '#9fdcf2', [side * width * 0.31, 1.15, front + 0.06], node);
  }
  if (awning) for (let i = 0; i < 6; i++) part(box(width / 6, 0.16, 1.1, 0.06), i % 2 ? WHITE : roof, [(-width * 5) / 12 + (i * width) / 6, 1.95, front + 0.5], node, { rotation: [0.35, 0, 0] });
  if (name) sign(node, name, width * 0.94, 1.15, [0, height - 0.25, front + 0.45]);
  return node;
}

/* ---------- places and shops ---------- */
const PLACES = {
  casa: { x: -25, z: -7.5, label: 'Casa tua' },
  parco: { x: 13, z: -5.5, label: 'Parco' },
  disco: { x: -21, z: 14, label: 'Discoteca' },
  luna: { x: 19, z: 14, label: 'Luna park' },
  capitali: { x: 64, z: -7, label: 'Capitali' },
};
const SHOPS = [
  { name: 'Scuola', x: -13.5, z: -13.5, width: 7, wall: '#ffd76a', roof: RED, text: 'Oggi la campanella ha suonato la sigla di un cartone. Nessuno sa chi è stato.' },
  { name: 'Videoteca', x: 6.5, z: 12, wall: WHITE, roof: BLUE, awning: true, text: 'Una cassetta è tornata senza etichetta. La signora Ines giura che dentro c’è la città vista dall’alto.' },
  { name: 'Pizzeria', x: 25, z: -12, wall: '#ffe9c2', roof: RED, awning: true, text: 'Il forno è acceso e la gara dei gusti strani è aperta. In testa c’è la pizza al mandarino.' },
  { name: 'Edicola', x: 6, z: -14, wall: '#ffd76a', roof: BLUE, awning: true, text: 'Sono finite le figurine numero 27. Qualcuno le sta collezionando tutte.' },
  { name: 'Forno', x: -29.5, z: 8.5, wall: '#ffe9c2', roof: RED, text: 'Il pane di oggi ha la forma di una stella. Quello di domani è un segreto.' },
  { name: 'Fioraio', x: -44, z: 5, width: 4.8, wall: WHITE, roof: GREEN, text: 'Le margherite si girano sempre verso il luna park. Chissà che cosa vedono.' },
];

/** Builds the street map; `buildMini(parent, id)` must add the closed toy of a place. */
export function createCity(scene, buildMini) {
  const root = group(scene), still = group(root);
  const boxes = [], circles = [], spots = [];

  const edge = curve([[50, -15], [50, 0], [50, 15], [45, 28], [30, 34], [12, 31.5], [-8, 35], [-30, 33], [-46, 29], [-51, 13], [-48.5, -3], [-51, -18], [-42, -31], [-22, -35], [0, -32.5], [22, -35], [42, -31]], true).getSpacedPoints(160);
  const baseShape = new THREE.Shape(edge.map(({ x, z }) => new THREE.Vector2(x, -z)));
  part(extrude(baseShape, THICKNESS, 0.5), GRASS, [0, -THICKNESS / 2, 0], still, { rotation: [-Math.PI / 2, 0, 0] });

  const roadPoints = [...streets, pieceStreet].flatMap((line) => sample(line, 1));
  const nearestRoad = (spot) => roadPoints.reduce((best, point) => (distanceTo(point, spot) < distanceTo(best, spot) ? point : best));
  const crossings = Object.entries(PLACES).filter(([id]) => id !== 'capitali').map(([, spot]) => nearestRoad({ x: spot.x, z: spot.z + 7 }));
  streets.forEach((line) => paveStreet(still, line, crossings));
  crossings.forEach((crossing) => paintCrossing(still, crossing));

  function addPlace(parent, id) {
    const { x, z, label } = PLACES[id];
    const node = live(group(parent, x, 0, z)), toy = group(node);
    toy.scale.setScalar(0.5);
    buildMini(toy, id);
    sign(node, label, 6, 1.4, [0, 0.95, 2], { board: YELLOW, tilt: -0.5 });
    bake(node);
    boxes.push({ x, z: z + 0.6, halfWidth: 4.2, halfDepth: 1.9 });
    return { id, kind: 'place', name: label, x, z: z + 4.2, node, pin: [x, 1.6, z + 2] };
  }
  for (const id of ['casa', 'parco', 'disco', 'luna']) {
    const spot = addPlace(root, id), road = nearestRoad(spot), start = PLACES[id].z + 1;
    mat(still, spot.x, (start + road.z) / 2, 3, Math.abs(road.z - start), SAND, 0.02);
    spots.push(spot);
  }
  for (const shop of SHOPS) {
    const { x, z, width = 5.4, name, text } = shop;
    const node = live(house(root, shop));
    bake(node);
    boxes.push({ x, z, halfWidth: width / 2 + 0.3, halfDepth: 2.4 });
    mat(still, x, z + 3.2, 2, 2.6, SAND, 0.02);
    spots.push({ id: name, kind: 'shop', name, text, x, z: z + 4, node });
  }
  for (const [x, z, wall, roof] of [[-24, -14.6, WHITE, BLUE], [14, -14.5, WHITE, GREEN], [44, 10, '#ffd76a', RED], [-42.5, -20, WHITE, RED], [42.5, -23, '#ffe9c2', BLUE]]) {
    house(still, { x, z, width: 4.4, depth: 3.4, height: 2.5, wall, roof });
    boxes.push({ x, z, halfWidth: 2.5, halfDepth: 2.1 });
  }

  /* landmarks */
  const island = group(still, ROUNDABOUT.x, 0, ROUNDABOUT.z);
  part(tube(2.3, 2.5, 0.5), KERB, [0, 0.25, 0], island);
  part(tube(2, 2, 0.2), GRASS_DARK, [0, 0.5, 0], island);
  part(tube(0.22, 0.3, 2.4, 14), WHITE, [0, 1.6, 0], island);
  const topStar = live(group(root, ROUNDABOUT.x, 3.9, ROUNDABOUT.z));
  part(star(1.5, 0.6), YELLOW, [0, 0, 0], topStar);
  bake(topStar);
  circles.push({ x: ROUNDABOUT.x, z: ROUNDABOUT.z, radius: 2.6 });

  mat(still, -13, 12, 6.4, 5.4, SAND, 0.03, 2.6);
  mat(still, -13, 12, 5.4, 4.4, '#4fbfe6', 0.07, 2.1);
  circles.push({ x: -13, z: 12, radius: 2.6 });
  mat(still, 28.5, 6.5, 9, 6, '#f08c3a', 0.04, 0.4);
  mat(still, 28.5, 6.5, 8.2, 5.2, WHITE, 0.07, 0.3);
  mat(still, 28.5, 6.5, 7.9, 4.9, '#f08c3a', 0.1, 0.2);
  mat(still, 28.5, 6.5, 0.15, 4.9, WHITE, 0.13, 0.01);
  for (const side of [-1, 1]) {
    part(tube(0.1, 0.12, 2.6, 10), INK, [28.5 + side * 4.2, 1.3, 6.5], still);
    part(box(0.2, 1.1, 1.6, 0.08), WHITE, [28.5 + side * 4, 2.7, 6.5], still);
    part(ring(0.35, 0.06), RED, [28.5 + side * 3.6, 2.3, 6.5], still, { rotation: [Math.PI / 2, 0, 0] });
  }
  mat(still, 0, 27.4, 13, 5.2, ASPHALT, 0.04, 0.8);
  for (let i = 0; i < 6; i++) mat(still, -5.5 + i * 2.2, 27.6, 0.16, 4, WHITE, 0.08, 0.05);
  car(still, YELLOW, -4.4, 27.6, Math.PI); car(still, GREEN, 2.2, 27.6);
  boxes.push({ x: -4.4, z: 27.6, halfWidth: 0.9, halfDepth: 1.6 }, { x: 2.2, z: 27.6, halfWidth: 0.9, halfDepth: 1.6 });

  for (const [x, z, radius] of [[-31, -28.5, 4.6], [-24, -30, 3.6], [-6, -29, 4], [11, -29.5, 3.4], [29, -29, 4.8]]) {
    part(blob(radius), GRASS_DARK, [x, -0.6, z], still, { scale: [1.35, 0.95, 0.8] });
    boxes.push({ x, z, halfWidth: radius * 1.25, halfDepth: radius * 0.75 });
  }
  part(tube(0.25, 0.5, 9, 16), WHITE, [44, 4.5, -12], still);
  circles.push({ x: 44, z: -12, radius: 0.9 });
  const blades = live(group(root, 44, 9, -11.4));
  part(ball(0.45), WHITE, [0, 0, 0], blades);
  for (let i = 0; i < 3; i++) part(box(0.5, 4, 0.16, 0.08), WHITE, [Math.sin(i * 2.094) * 2.1, Math.cos(i * 2.094) * 2.1, 0], blades, { rotation: [0, 0, -i * 2.094] });
  bake(blades);
  fence(still, -34, 28, 7, 0.1); fence(still, 14, 29, 6, -0.15); fence(still, 40, 20, 5, 1.1); fence(still, -47, -6, 5, 1.5); fence(still, -6, 14.5, 3, 0.9);

  /* greenery, always in the same spots */
  let seed = 41;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const insideBase = (x, z, scale = 1) => {
    let inside = false;
    for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) {
      const a = edge[i], b = edge[j];
      if ((a.z * scale > z) !== (b.z * scale > z) && x < ((b.x - a.x) * scale * (z - a.z * scale)) / ((b.z - a.z) * scale) + a.x * scale) inside = !inside;
    }
    return inside;
  };
  const planted = [];
  for (let attempt = 0; attempt < 900 && planted.length < Number(query.get('trees') ?? 95); attempt++) {
    const spot = { x: random() * 100 - 50, z: random() * 68 - 34 };
    const crowded = !insideBase(spot.x, spot.z, 0.95) || roadPoints.some((point) => distanceTo(point, spot) < 4.3)
      || boxes.some((item) => Math.abs(item.x - spot.x) < item.halfWidth + 1.4 && Math.abs(item.z - spot.z) < item.halfDepth + 1.6)
      || circles.some((item) => distanceTo(item, spot) < item.radius + 1.4) || spots.some((item) => distanceTo(item, spot) < 3.6)
      || planted.some((item) => distanceTo(item, spot) < 2.4) || (Math.abs(spot.x - 28.5) < 5.6 && Math.abs(spot.z - 6.5) < 4.2) || (Math.abs(spot.x) < 7.6 && Math.abs(spot.z - 27.4) < 3.6);
    if (crowded) continue;
    planted.push(spot);
    const kind = random(), size = 0.8 + random() * 0.45, color = LEAVES[Math.floor(random() * 3)];
    if (spot.x > 45 && Math.abs(spot.z) < 18) continue;
    if (kind < 0.45) tree(still, spot.x, spot.z, size, color);
    else if (kind < 0.62) pine(still, spot.x, spot.z, size);
    else if (kind < 0.85) bush(still, spot.x, spot.z, size, color);
    else for (let i = 0; i < 4; i++) part(blob(0.2), [RED, YELLOW, WHITE][i % 3], [spot.x + Math.cos(i * 1.6) * 0.6, 0.18, spot.z + Math.sin(i * 1.6) * 0.5], still);
    if (kind < 0.62) circles.push({ ...spot, radius: 0.7 });
  }
  bake(still);

  /* ---------- the rolled-up zone ---------- */
  const cut = new THREE.Plane(new THREE.Vector3(-1, 0, 0), PIECE.start);
  const piece = group(root);
  part(extrude(roundedShape(36, PIECE.halfDepth * 2, 5), THICKNESS, 0.5), GRASS, [62, -THICKNESS / 2, 0], piece, { rotation: [-Math.PI / 2, 0, 0] });
  paveStreet(piece, pieceStreet, []);
  part(new THREE.CircleGeometry(4.4, 36), KERB, [74, 0.05, 0], piece, lying);
  part(new THREE.CircleGeometry(4, 36), ASPHALT, [74, 0.09, 0], piece, lying);
  mat(piece, 64, -4, 3, 3, SAND, 0.02);
  bake(piece, [cut]);
  piece.visible = false;

  const ROLL_RADIUS = 2.6;
  const roll = live(group(root, PIECE.start + ROLL_RADIUS, ROLL_RADIUS - THICKNESS, 0));
  const lengthwise = { rotation: [Math.PI / 2, 0, 0] };
  part(tube(ROLL_RADIUS, ROLL_RADIUS, PIECE.halfDepth * 2, 36), GRASS, [0, 0, 0], roll, lengthwise);
  part(tube(2.64, 2.64, ROAD + 0.9, 36), KERB, [0, 0, 0], roll, { ...lengthwise, flat: true });
  part(tube(2.68, 2.68, ROAD, 36), ASPHALT, [0, 0, 0], roll, { ...lengthwise, flat: true });
  for (const z of [-8, 8]) part(tube(2.75, 2.75, 1, 36), RED, [0, 0, z], roll, lengthwise);
  for (const side of [-1, 1]) for (const radius of [2, 1.35, 0.7]) part(ring(radius, 0.12), GRASS_DARK, [0, 0, side * PIECE.halfDepth], roll);
  bake(roll);
  const lock = live(group(root, PIECE.start + ROLL_RADIUS, ROLL_RADIUS * 2 - THICKNESS + 1.2, 0));
  part(ring(0.75, 0.2, Math.PI), WHITE, [0, 0.6, 0], lock);
  part(box(2.2, 1.8, 0.8, 0.25), YELLOW, [0, -0.2, 0], lock);
  part(tube(0.25, 0.25, 0.3), INK, [0, -0.15, 0.36], lock, lengthwise);
  bake(lock);
  const rollSpot = { id: 'roll', kind: 'roll', name: 'Zona arrotolata', x: 46.5, z: 1, node: roll, pin: [PIECE.start, 0, 15], narrowPin: [PIECE.start, 0, -29] };
  spots.push(rollSpot);
  const rollBox = { x: PIECE.start + 2.5, z: 0, halfWidth: 2.8, halfDepth: PIECE.halfDepth };
  boxes.push(rollBox);

  const pieceTown = live(group(root));
  const boxesBefore = boxes.length;
  const capitals = addPlace(pieceTown, 'capitali');
  const pieceBoxes = boxes.splice(boxesBefore);
  const pieceTrees = [[55, 8], [60, 10], [67, 9.5], [76, 9], [55, -9], [75, -9.5]];
  const greenery = live(group(pieceTown));
  pieceTrees.forEach(([x, z], i) => (i % 2 ? pine(greenery, x, z, 1) : tree(greenery, x, z, 1.1, LEAVES[i % 3])));
  bake(greenery);
  pieceTown.visible = false;
  let unrolled = 0, unrolling = false;
  function unroll() {
    if (unrolling) return;
    unrolling = piece.visible = true;
    lock.visible = false;
    spots.splice(spots.indexOf(rollSpot), 1);
  }
  function advanceRoll(dt) {
    if (!unrolling || unrolled >= 1) return;
    unrolled = Math.min(1, unrolled + dt / 3);
    const progress = Math.min(1, unrolled / 0.75), front = PIECE.start + (PIECE.end - PIECE.start) * progress;
    const size = 1 - progress * 0.7;
    cut.constant = front + 0.01;
    roll.scale.set(size, size, 1);
    roll.position.set(front + ROLL_RADIUS * size * 0.6, ROLL_RADIUS * size - THICKNESS, 0);
    roll.rotation.z = -progress * 12;
    roll.visible = progress < 1;
    const rise = Math.max(0, (unrolled - 0.75) / 0.25);
    pieceTown.visible = rise > 0;
    pieceTown.scale.y = Math.max(0.001, 1 + 2.2 * (rise - 1) ** 3 + 1.2 * (rise - 1) ** 2);
    if (unrolled < 1) return;
    boxes.splice(boxes.indexOf(rollBox), 1);
    boxes.push(...pieceBoxes);
    pieceTrees.forEach(([x, z]) => circles.push({ x, z, radius: 0.7 }));
    spots.push(capitals);
  }

  /* ---------- traffic ---------- */
  const lane = sample(loop, 0.5).slice(1);
  const traffic = [[RED, 40], [BLUE, 210]].map(([color, position]) => {
    const node = live(car(root, color));
    bake(node);
    return { node, position };
  });
  function drive(dt, player) {
    for (const vehicle of traffic) {
      const ahead = lane[Math.floor(vehicle.position + 6) % lane.length];
      if (distanceTo(ahead, player) > 3.4 && distanceTo(vehicle.node.position, player) > 2.4) vehicle.position = (vehicle.position + dt * 11) % lane.length;
      const { x, z, tx, tz } = lane[Math.floor(vehicle.position)], next = lane[Math.ceil(vehicle.position) % lane.length], blend = vehicle.position % 1;
      vehicle.node.position.set(THREE.MathUtils.lerp(x, next.x, blend) - tz * 1.35, 0.07, THREE.MathUtils.lerp(z, next.z, blend) + tx * 1.35);
      vehicle.node.rotation.y = Math.atan2(tx, tz);
    }
  }
  ticks.push((time) => { topStar.rotation.y = Math.sin(time * 0.8) * 0.3; blades.rotation.z = -time * 0.9; lock.rotation.y = Math.sin(time * 1.5) * 0.5; });

  /* ---------- finding the way ---------- */
  const nodes = [...streets, pieceStreet].flatMap((line, street) => {
    const points = sample(line, 2);
    return points.map((point, i) => ({ ...point, street, links: [], previous: i > 0 }));
  });
  nodes.forEach((node, i) => {
    if (node.previous) { node.links.push(nodes[i - 1]); nodes[i - 1].links.push(node); }
    for (let j = 0; j < i; j++) if (nodes[j].street !== node.street && distanceTo(nodes[j], node) < 1.6) { node.links.push(nodes[j]); nodes[j].links.push(node); }
  });
  const loopEnds = nodes.filter((node) => node.street === 0);
  loopEnds[0].links.push(loopEnds.at(-1)); loopEnds.at(-1).links.push(loopEnds[0]);
  /** Returns the points to follow along the streets from one spot to another. */
  function route(from, to) {
    const target = { x: to.x, z: to.z };
    if (distanceTo(from, target) < 9) return [target];
    const usable = nodes.filter((node) => unrolled >= 1 || node.street < streets.length);
    const closest = (spot) => usable.reduce((best, node) => (distanceTo(node, spot) < distanceTo(best, spot) ? node : best));
    const start = closest(from), end = closest(target);
    const cost = new Map([[start, 0]]), before = new Map(), open = new Set([start]);
    while (open.size) {
      const node = [...open].reduce((best, item) => (cost.get(item) < cost.get(best) ? item : best));
      if (node === end) break;
      open.delete(node);
      for (const link of node.links) {
        if (unrolled < 1 && link.street >= streets.length) continue;
        const total = cost.get(node) + distanceTo(node, link);
        if (total < (cost.get(link) ?? Infinity)) { cost.set(link, total); before.set(link, node); open.add(link); }
      }
    }
    const path = [target];
    for (let node = end; node; node = before.get(node)) path.unshift({ x: node.x, z: node.z });
    while (path.length > 2 && distanceTo(from, path[1]) < distanceTo(path[0], path[1]) + 1) path.shift();
    return path;
  }
  const onPiece = ({ x, z }) => unrolled >= 1 && x > 44 && x < PIECE.end - 1.5 && Math.abs(z) < PIECE.halfDepth - 1.5;
  /** Moves `spot` out of buildings and keeps it on the carpet; `before` is its last valid position. */
  function collide(spot, before) {
    const radius = 0.7;
    for (const { x, z, halfWidth, halfDepth } of boxes) {
      const dx = spot.x - x, dz = spot.z - z, gapX = halfWidth + radius - Math.abs(dx), gapZ = halfDepth + radius - Math.abs(dz);
      if (gapX <= 0 || gapZ <= 0) continue;
      if (gapX < gapZ) spot.x += Math.sign(dx) * gapX;
      else spot.z += Math.sign(dz) * gapZ;
    }
    const moveX = spot.x - before.x, moveZ = spot.z - before.z, step = Math.hypot(moveX, moveZ);
    for (const item of circles) {
      const dx = spot.x - item.x, dz = spot.z - item.z, distance = Math.hypot(dx, dz) || 0.01, limit = item.radius + radius;
      if (distance >= limit) continue;
      const side = dx * moveZ < dz * moveX ? -1 : 1, slide = (side * step * 0.7) / distance;
      spot.x = item.x + (dx / distance) * limit - dz * slide;
      spot.z = item.z + (dz / distance) * limit + dx * slide;
    }
    const allowed = (x, z) => insideBase(x, z, 0.96) || onPiece({ x, z });
    if (allowed(spot.x, spot.z)) return;
    if (allowed(spot.x, before.z)) spot.z = before.z;
    else if (allowed(before.x, spot.z)) spot.x = before.x;
    else Object.assign(spot, { x: before.x, z: before.z });
  }

  return {
    root, spots, route, collide, unroll,
    get open() { return unrolled >= 1; },
    get unrolling() { return unrolling && unrolled < 1; },
    update(dt, player) { advanceRoll(dt); drive(dt, player); },
  };
}
