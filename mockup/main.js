import * as THREE from 'three';
import { bake, ball, box, extrude, group, live, material, outlineWidth, part, ring, roundedShape, slab, star, ticks, tube } from './kit.js';
import { createCity } from './city.js';
import { query, watchFrames } from './fps.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('canvas');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, query.get('dpr') === '1' ? 1 : 2));
renderer.localClippingEnabled = true;
renderer.shadowMap.enabled = query.get('shadows') !== 'off';
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#bfe6ee');
const camera = new THREE.PerspectiveCamera(32, 1.6, 2, 900);
const hemisphere = new THREE.HemisphereLight('#ffffff', '#b9a9d8', 1.7);
const sun = new THREE.DirectionalLight('#fff4dc', 1.9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(hemisphere, sun, sun.target);

/* ---------- toys: they stand closed, the front drops and becomes the ground ---------- */
const WIDTH = 16, HEIGHT = 11, DEPTH = 4, FLOOR = 0.9, GAP = 22;
const TOY_ROW = 600;
const toys = [];
function buildShell(parent, info) {
  const root = group(parent);
  const outer = roundedShape(WIDTH, HEIGHT + FLOOR, info.radius);
  outer.holes.push(roundedShape(WIDTH - 1.6, HEIGHT - 1, Math.max(0.4, info.radius - 0.8)));
  part(extrude(outer, DEPTH), info.shell, [0, (HEIGHT + FLOOR) / 2, 0], root);
  part(slab(WIDTH - 0.6, HEIGHT + FLOOR - 0.6, 0.5, info.radius), info.backdrop, [0, (HEIGHT + FLOOR) / 2, -DEPTH / 2 + 0.3], root);
  const hinge = group(root, 0, FLOOR, DEPTH / 2);
  part(slab(WIDTH - 0.3, HEIGHT - 0.2, 0.8, info.radius), info.front, [0, HEIGHT / 2, 0.42], hinge);
  part(slab(WIDTH - 1.2, HEIGHT - 1, 0.1, info.radius), info.ground, [0, HEIGHT / 2, 0.01], hinge, { flat: true });
  info.outside(group(hinge, 0, HEIGHT / 2, 0.85), group(root));
  return { root, hinge };
}
function makeToy(info) {
  const { root, hinge } = buildShell(scene, info);
  root.position.x = TOY_ROW + toys.length * GAP;
  const inside = group(root, 0, FLOOR, DEPTH / 2);
  const toy = { ...info, root, hinge, inside, open: 0, wanted: 0, blocks: [], spots: [] };
  info.build?.(inside, toy);
  toy.spots.forEach((spot) => bake(live(spot.node)));
  for (const node of [hinge, inside]) bake(live(node));
  bake(root);
  root.visible = inside.visible = false;
  toys.push(toy);
}

/* ---------- characters ---------- */
const look = { skin: '#c98a5e', hair: '#3a2420', cut: 'ricci', top: '#ffc629', bottom: '#2f6fd0', extra: 'cuffie' };
function person(parent, choice) {
  const body = group(parent);
  const legs = [-0.24, 0.24].map((x) => {
    const leg = group(body, x, 0.75, 0);
    part(box(0.36, 0.7, 0.4, 0.14), choice.bottom, [0, -0.3, 0], leg);
    part(box(0.4, 0.24, 0.6, 0.11), '#ffffff', [0, -0.63, 0.08], leg);
    return leg;
  });
  part(tube(0.4, 0.55, 0.85), choice.top, [0, 1.1, 0], body);
  part(tube(0.555, 0.57, 0.28), choice.bottom, [0, 0.79, 0], body);
  const arms = [-1, 1].map((side) => {
    const arm = group(body, side * 0.47, 1.38, 0);
    arm.rotation.z = side * 0.35;
    part(new THREE.CapsuleGeometry(0.14, 0.42, 6, 12), choice.top, [0, -0.24, 0], arm);
    part(ball(0.16), choice.skin, [0, -0.58, 0], arm);
    return arm;
  });
  const head = group(body, 0, 2.25, 0);
  part(ball(0.82), choice.skin, [0, 0, 0], head, { scale: [1.06, 0.96, 0.98] });
  for (const side of [-1, 1]) {
    part(ball(0.11), '#23264d', [side * 0.3, -0.03, 0.75], head, { scale: [1, 1.35, 0.5], flat: true });
    part(ball(0.035), '#ffffff', [side * 0.3 + 0.035, 0.05, 0.81], head, { flat: true, glow: 0.6 });
    part(ball(0.12), '#ef7a6b', [side * 0.5, -0.27, 0.63], head, { scale: [1.1, 0.7, 0.35], flat: true });
    part(ball(0.15), choice.skin, [side * 0.86, -0.05, 0], head);
  }
  part(ring(0.15, 0.028, Math.PI), '#23264d', [0, -0.24, 0.765], head, { rotation: [0.25, 0, Math.PI], flat: true });
  const cap = () => part(new THREE.SphereGeometry(0.9, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), choice.hair, [0, 0.08, -0.1], head, { rotation: [-0.32, 0, 0], scale: [1.04, 1, 1] });
  if (choice.cut === 'ricci') {
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, y = 1 - (i / 26) * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y));
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z < 0.45 || y > 0.62) part(ball(0.33), choice.hair, [x * 0.8, y * 0.78 + 0.1, z * 0.76 - 0.08], head);
    }
  } else if (choice.cut === 'caschetto') {
    cap();
    part(box(0.34, 1.05, 1.1, 0.17), choice.hair, [-0.83, -0.12, -0.18], head);
    part(box(0.34, 1.05, 1.1, 0.17), choice.hair, [0.83, -0.12, -0.18], head);
    part(box(1.6, 1.1, 0.4, 0.2), choice.hair, [0, -0.12, -0.68], head);
  } else if (choice.cut === 'coda') {
    cap();
    part(ball(0.2), choice.top, [0, 0.55, -0.88], head);
    part(new THREE.CapsuleGeometry(0.26, 0.7, 6, 14), choice.hair, [0, 0.12, -1.2], head, { rotation: [0.45, 0, 0] });
  } else {
    cap();
    for (let i = 0; i < 5; i++) part(new THREE.ConeGeometry(0.25, 0.6, 12), choice.hair, [(i - 2) * 0.3, 0.98 - Math.abs(i - 2) * 0.12, 0.1], head, { rotation: [0.25, 0, (2 - i) * 0.25] });
  }
  if (choice.extra === 'cuffie') {
    part(ring(1.02, 0.08, Math.PI), '#ef4f3c', [0, 0, 0], head);
    for (const side of [-1, 1]) part(tube(0.3, 0.3, 0.24), '#ef4f3c', [side * 1.0, 0, 0], head, { rotation: [0, 0, Math.PI / 2] });
  } else if (choice.extra === 'occhiali') {
    for (const side of [-1, 1]) part(ring(0.24, 0.045), '#16918d', [side * 0.3, -0.02, 0.84], head);
    part(box(0.16, 0.06, 0.06, 0.02), '#16918d', [0, 0, 0.86], head);
  } else if (choice.extra === 'cappellino') {
    part(new THREE.SphereGeometry(0.98, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), '#2f6fd0', [0, 0.2, 0], head);
    part(tube(0.6, 0.6, 0.1), '#2f6fd0', [0, 0.47, 0.8], head, { scale: [1, 1, 0.8] });
  }
  [...legs, ...arms, head, body].forEach((node) => bake(live(node)));
  return { body, legs, arms, head };
}
const avatar = group(scene);
let rig;
const scooter = group(avatar);
part(box(0.7, 0.14, 1.9, 0.07), '#16918d', [0, 0.3, 0.1], scooter);
part(tube(0.06, 0.06, 1.5), '#ffffff', [0, 1, 0.98], scooter, { rotation: [-0.12, 0, 0] });
part(box(1, 0.13, 0.13, 0.06), '#ef4f3c', [0, 1.72, 0.9], scooter);
for (const z of [-0.75, 1.05]) part(tube(0.22, 0.22, 0.16), '#23264d', [0, 0.22, z], scooter, { rotation: [0, 0, Math.PI / 2] });
bake(live(scooter));
function rebuildAvatar() {
  if (rig) avatar.remove(rig.body);
  rig = person(avatar, look);
  rig.body.position.y = scooter.visible ? 0.36 : 0;
}
const pet = group(scene);
{
  part(ball(0.52), '#7fd0c0', [0, 0.52, 0], pet, { scale: [1, 0.92, 1.05] });
  part(ball(0.33), '#fff3d6', [0, 0.42, 0.26], pet, { scale: [1, 1, 0.85] });
  for (const side of [-1, 1]) {
    part(ball(0.2), '#7fd0c0', [side * 0.36, 0.92, 0], pet, { scale: [1, 1, 0.7] });
    part(ball(0.12), '#fff3d6', [side * 0.36, 0.92, 0.09], pet, { scale: [1, 1, 0.6], flat: true });
    part(ball(0.075), '#23264d', [side * 0.18, 0.66, 0.49], pet, { scale: [1, 1.3, 0.6], flat: true });
    part(ball(0.15), '#4aa896', [side * 0.26, 0.1, 0.22], pet, { scale: [1, 0.6, 1.4] });
  }
  part(ball(0.06), '#ef4f3c', [0, 0.55, 0.57], pet, { flat: true });
  part(star(0.27, 0.12), '#ffc629', [0, 0.55, -0.66], pet);
}
bake(pet);

/* ---------- small scenery ---------- */
function tree(parent, x, z, size = 1, color = '#2fa66a') {
  const node = group(parent, x, 0, z);
  node.scale.setScalar(size);
  part(tube(0.18, 0.26, 1.3), '#8a5a3c', [0, 0.65, 0], node);
  part(ball(0.95), color, [0, 1.95, 0], node);
  part(ball(0.62), color, [0.55, 1.5, 0.25], node);
  part(ball(0.58), color, [-0.5, 1.6, 0.2], node);
  return node;
}
const flavours = {};

/* ---------- TV: home ---------- */
makeToy({
  id: 'casa', name: 'Televisore', place: 'Casa tua', radius: 1.8, shell: '#16918d', front: '#1ba8a2', ground: '#e7a765', backdrop: '#ffd66b', sky: '#cdeae6',
  outside(face, extras) {
    part(slab(10.6, 8, 0.5, 1.6), '#23264d', [-1.8, 0, 0.1], face);
    part(slab(9.5, 6.9, 0.5, 1.4), '#8fd3e8', [-1.8, 0, 0.25], face, { glow: 0.25 });
    part(star(1.7, 0.3), '#ffc629', [-1.8, 0, 0.6], face);
    for (const y of [2.6, 0.4]) part(tube(0.8, 0.8, 0.7), '#ffc629', [5.7, y, 0.2], face, { rotation: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 4; i++) part(box(2.2, 0.24, 0.2), '#0f6f6c', [5.7, -1.6 - i * 0.6, 0.1], face);
    for (const side of [-1, 1]) {
      part(tube(0.11, 0.11, 5), '#ffffff', [side * 1.5, 14, 0], extras, { rotation: [0, 0, side * -0.6] });
      part(ball(0.32), '#ef4f3c', [side * 2.95, 16.1, 0], extras);
    }
  },
  build(place, toy) {
    part(slab(7, 4.6, 0.14, 2), '#6a48b8', [0.6, 0.08, 5.6], place, { rotation: [-Math.PI / 2, 0, 0], flat: true });
    part(slab(4, 3.2, 0.3, 0.5), '#ffffff', [0.2, 6.3, -3.2], place);
    part(slab(3.4, 2.6, 0.3, 0.3), '#8fd3e8', [0.2, 6.3, -3.1], place, { glow: 0.3 });
    const sofa = group(place, 0.4, 0, 2.2);
    part(box(5, 1, 1.8, 0.35), '#ef4f3c', [0, 0.7, 0], sofa);
    part(box(5, 1.7, 0.7, 0.33), '#ef4f3c', [0, 1.4, -0.8], sofa);
    for (const x of [-2.4, 2.4]) part(box(0.7, 1.4, 1.9, 0.33), '#d23c2b', [x, 0.8, 0], sofa);
    part(box(1, 1, 0.4, 0.2), '#ffc629', [-1.4, 1.6, -0.1], sofa, { rotation: [-0.2, 0, 0.2] });
    const jukebox = group(place, -5.4, 0, 2.4);
    part(box(2.2, 2.7, 1.3, 0.3), '#6a48b8', [0, 1.35, 0], jukebox);
    part(tube(1.1, 1.1, 1.3), '#6a48b8', [0, 2.6, 0], jukebox, { rotation: [Math.PI / 2, 0, 0] });
    part(ring(0.85, 0.13, Math.PI), '#ffc629', [0, 2.6, 0.66], jukebox, { glow: 0.6 });
    part(tube(0.55, 0.55, 0.12), '#23264d', [0, 2.5, 0.68], jukebox, { rotation: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 4; i++) part(box(0.3, 0.8, 0.12), ['#ef4f3c', '#ffc629', '#7fd0c0', '#ffffff'][i], [-0.6 + i * 0.4, 1, 0.68], jukebox);
    const telescope = group(place, 5.4, 0, 3);
    for (let i = 0; i < 3; i++) part(tube(0.07, 0.07, 2.1), '#8a5a3c', [Math.cos(i * 2.1) * 0.45, 0.95, Math.sin(i * 2.1) * 0.45], telescope, { rotation: [Math.sin(i * 2.1) * -0.42, 0, Math.cos(i * 2.1) * 0.42] });
    part(tube(0.38, 0.28, 2.2), '#2f6fd0', [0, 2.35, 0], telescope, { rotation: [-0.9, 0, 0.35] });
    part(tube(0.44, 0.44, 0.3), '#ffc629', [-0.27, 2.95, -0.75], telescope, { rotation: [-0.9, 0, 0.35] });
    const plant = group(place, -5.6, 0, 8.3);
    part(tube(0.55, 0.4, 0.8), '#ffffff', [0, 0.4, 0], plant);
    for (let i = 0; i < 6; i++) part(ball(0.4), '#2fa66a', [Math.cos(i) * 0.4, 1.2 + (i % 3) * 0.35, Math.sin(i) * 0.4], plant, { scale: [0.6, 1.4, 0.6] });
    toy.blocks.push([0.4, 2.2, 2.4], [-5.4, 2.4, 1.4], [5.4, 3, 1], [-5.6, 8.3, 0.8]);
    toy.spots.push({ id: 'jukebox', node: jukebox, x: -5.4, z: 4.6 }, { id: 'telescope', node: telescope, x: 5.2, z: 4.9 });
    ticks.push((time) => { jukebox.scale.y = dancing > 0 ? 1 + Math.abs(Math.sin(time * 8)) * 0.07 : 1; });
  },
});

/* ---------- lunch box: park ---------- */
makeToy({
  id: 'parco', name: 'Cestino della merenda', place: 'Il parco', radius: 1.2, shell: '#d23c2b', front: '#ef4f3c', ground: '#7cc96b', backdrop: '#8fd3e8', sky: '#c9ecf4', start: { x: -2.2, z: 8 },
  outside(face, extras) {
    part(slab(11.4, 7.4, 0.3, 1), '#ffc629', [0, -0.4, 0.05], face);
    part(ball(2), '#ffffff', [0, -0.4, 0.2], face, { scale: [1, 1, 0.25] });
    part(ball(1.1), '#ff9d2e', [0, -0.4, 0.5], face, { scale: [1, 1, 0.4] });
    for (let i = 0; i < 9; i++) part(box(0.5, 1.2, 0.3), '#ff9d2e', [Math.sin(i * 0.698) * 2.75, -0.4 + Math.cos(i * 0.698) * 2.75, 0.25], face, { rotation: [0, 0, -i * 0.698] });
    for (const x of [-4.6, 4.6]) part(box(1.2, 1.5, 0.5), '#ffffff', [x, 4.7, 0.2], face);
    part(ring(2.4, 0.34, Math.PI), '#23264d', [0, 11.8, 0], extras, { scale: [1.2, 0.9, 1] });
  },
  build(place, toy) {
    part(slab(3, 8.6, 0.1, 1.2), '#f3d9a0', [0.2, 0.06, 5.6], place, { rotation: [-Math.PI / 2, 0, 0], flat: true });
    for (const [x, y, r] of [[-5, 1.2, 2.6], [0, 0.6, 3], [5, 1.2, 2.8]]) part(ball(r), '#4fb56e', [x, y - 0.6, -2.9], place, { scale: [1.2, 1, 0.22] });
    for (const [x, y] of [[-4, 7], [3.5, 7.8]]) for (let i = 0; i < 3; i++) part(ball(0.65 + (i === 1) * 0.3), '#ffffff', [x + i * 0.8 - 0.8, y, -2.9], place, { scale: [1, 1, 0.4] });
    tree(place, -6, 1.4, 1.35); tree(place, 6.2, 1.2, 1.2, '#1f9a73'); tree(place, 6.2, 8.4, 0.95); tree(place, -6.3, 8.8, 0.8, '#1f9a73');
    const kiosk = group(place, -2.9, 0, 2);
    part(box(3, 1.5, 1.7, 0.2), '#ffffff', [0, 0.75, 0], kiosk);
    part(box(3.3, 0.2, 2, 0.1), '#6a48b8', [0, 1.55, 0], kiosk);
    for (const x of [-1.3, 1.3]) part(tube(0.08, 0.08, 1.8), '#ffffff', [x, 2.4, 0], kiosk);
    for (let i = 0; i < 6; i++) part(box(0.56, 0.24, 2.2, 0.1), i % 2 ? '#ffffff' : '#ef4f3c', [-1.4 + i * 0.56, 3.35, 0], kiosk, { rotation: [0.12, 0, 0] });
    part(new THREE.ConeGeometry(0.5, 1.4, 18), '#e7a765', [0, 4.1, 0], kiosk, { rotation: [Math.PI, 0, 0] });
    flavours.normal = live(part(ball(0.62), '#fff3d6', [0, 5.05, 0], kiosk));
    flavours.secret = group(kiosk, 0, 5.05, 0);
    ['#6a48b8', '#16918d', '#ffc629'].forEach((color, i) => part(ball(0.72 - i * 0.12), color, [0, i * 0.75, 0], flavours.secret));
    part(star(0.4, 0.2), '#ef4f3c', [0, 2.45, 0], flavours.secret, { glow: 0.4 });
    bake(live(flavours.secret));
    flavours.secret.scale.setScalar(0.72);
    flavours.secret.visible = false;
    const nilo = group(place, 0.1, 0, 3);
    person(nilo, { skin: '#f0c19c', hair: '#b7512c', cut: 'spazzola', top: '#ffffff', bottom: '#ef4f3c', extra: 'occhiali' });
    const mark = part(star(0.34, 0.18), '#ffc629', [0, 3.9, 0], nilo, { glow: 0.5 });
    const pond = group(place, 3.7, 0, 5.4);
    part(tube(1.75, 1.9, 0.4), '#ffffff', [0, 0.2, 0], pond);
    part(tube(1.5, 1.5, 0.1), '#49b8dc', [0, 0.42, 0], pond);
    part(tube(0.28, 0.4, 1.3), '#ffffff', [0, 0.8, 0], pond);
    const drops = Array.from({ length: 8 }, () => live(part(ball(0.13), '#8fd3e8', [0, 1.6, 0], pond)));
    const jar = group(place, 6.2, 0, 3.4);
    part(tube(0.34, 0.34, 0.7), '#c39bff', [0, 0.45, 0], jar, { glow: 0.5 });
    part(tube(0.38, 0.38, 0.18), '#ffc629', [0, 0.88, 0], jar);
    for (let i = 0; i < 16; i++) part(ball(0.13), ['#ef4f3c', '#ffc629', '#ffffff'][i % 3], [-6.6 + ((i * 3.7) % 5), 0.15, 5 + ((i * 1.9) % 5)], place);
    toy.blocks.push([-2.9, 2, 2], [3.7, 5.4, 2.3], [-6, 1.4, 0.7], [6.2, 8.4, 0.6]);
    toy.spots.push({ id: 'nilo', node: nilo, x: 2.3, z: 3.2 }, { id: 'jar', node: jar, x: 6, z: 4.5 });
    jar.visible = false; toy.jar = jar; toy.mark = mark;
    ticks.push((time) => {
      drops.forEach((drop, i) => {
        const phase = (time * 0.7 + i / 8) % 1, a = i * 0.785;
        drop.position.set(Math.cos(a) * phase * 1.2, 1.45 + Math.sin(phase * Math.PI) * 0.8 - phase, Math.sin(a) * phase * 1.2);
      });
      mark.rotation.y = Math.sin(time * 2) * 0.6;
      jar.position.y = 0.15 + Math.sin(time * 3) * 0.12;
    });
  },
});

/* ---------- walkman: disco ---------- */
const discoLights = [];
makeToy({
  id: 'disco', name: 'Walkman', place: 'La discoteca', radius: 0.9, shell: '#4d3192', front: '#6a48b8', ground: '#3a2a78', backdrop: '#2c2350', sky: '#55408f', dark: true,
  outside(face, extras) {
    part(slab(11, 6, 0.4, 0.8), '#23264d', [-1, 0.6, 0.05], face);
    part(slab(9.6, 4.6, 0.3, 0.5), '#ffc629', [-1, 0.6, 0.2], face);
    part(slab(8.6, 1.3, 0.2, 0.3), '#ffffff', [-1, 2, 0.4], face);
    const reels = [-3.2, 1.2].map((x) => {
      const reel = group(face, x, 0, 0.4);
      part(tube(1, 1, 0.3), '#ffffff', [0, 0, 0], reel, { rotation: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 3; i++) part(box(0.24, 1.6, 0.16, 0.05), '#23264d', [0, 0, 0.18], reel, { rotation: [0, 0, i * 1.047] });
      bake(live(reel));
      return reel;
    });
    ticks.push((time) => reels.forEach((reel) => (reel.rotation.z = -time)));
    for (let i = 0; i < 4; i++) part(box(1.3, 1.1, 0.5), ['#ef4f3c', '#ff9d2e', '#ff9d2e', '#ff9d2e'][i], [6.2, 3.4 - i * 1.7, 0.1], face);
    part(slab(7, 0.8, 0.2, 0.3), '#16918d', [-1, -4, 0.05], face);
    part(ring(3.4, 0.26, Math.PI), '#23264d', [0, 12.6, -0.4], extras);
    for (const side of [-1, 1]) part(tube(1.2, 1.2, 0.9), '#ff9d2e', [side * 3.4, 12.7, -0.4], extras, { rotation: [0, 0, Math.PI / 2] });
  },
  build(place, toy) {
    const colors = ['#ef4f3c', '#ffc629', '#16918d', '#c39bff'];
    const tiles = [];
    for (let row = 0; row < 4; row++) for (let column = 0; column < 6; column++) {
      const tile = part(box(1.45, 0.16, 1.45, 0.07), colors[(row + column) % 4], [-3.9 + column * 1.55, 0.1, 3.6 + row * 1.55], place, { glow: 0.35, flat: true });
      tiles.push([tile, row + column]);
    }
    let beat = -1;
    ticks.push((time) => {
      const next = Math.floor(time * 2);
      if (next === beat || !place.visible) return;
      beat = next;
      for (const [tile, offset] of tiles) {
        tile.userData.color = colors[(offset + beat) % 4];
        tile.material = material(tile.userData.color, 0.35);
      }
    });
    for (const x of [-5.9, 5.9]) {
      part(box(2.3, 4, 1.7, 0.25), '#23264d', [x, 2, 1.3], place);
      for (const [y, r] of [[1.2, 0.8], [3, 0.5]]) part(tube(r, r * 0.8, 0.25), '#ffc629', [x, y, 2.2], place, { rotation: [Math.PI / 2, 0, 0] });
    }
    const desk = group(place, 0, 0, 1);
    part(box(5, 1.5, 1.4, 0.25), '#ef4f3c', [0, 0.75, 0], desk);
    for (const x of [-1.3, 1.3]) part(tube(0.8, 0.8, 0.14), '#23264d', [x, 1.55, 0], desk);
    const vera = group(place, 0, 0.35, -0.4);
    const veraRig = person(vera, { skin: '#7d4a30', hair: '#c39bff', cut: 'caschetto', top: '#16918d', bottom: '#23264d', extra: 'cuffie' });
    const mirror = group(place, 0, 7.4, 1.5);
    part(new THREE.IcosahedronGeometry(1, 1), '#e8f4ff', [0, 0, 0], mirror, { glow: 0.2 });
    part(tube(0.05, 0.05, 2), '#ffffff', [0, 1.9, 0], mirror);
    for (const [color, x] of [['#ff5fa2', -5], ['#4de0ff', 5], ['#ffc629', 0]]) {
      const light = new THREE.PointLight(color, 0, 26, 1.2);
      light.position.set(x, 6, 6);
      place.add(light);
      discoLights.push(light);
    }
    toy.blocks.push([0, 1, 2.6], [-5.9, 1.3, 1.6], [5.9, 1.3, 1.6]);
    toy.spots.push({ id: 'vera', node: vera, x: 0, z: 4 });
    ticks.push((time) => {
      mirror.rotation.y = time;
      veraRig.body.position.y = Math.abs(Math.sin(time * 5)) * 0.2;
      veraRig.arms[1].rotation.z = 2.4 + Math.sin(time * 5) * 0.3;
      discoLights.forEach((light, i) => (light.position.x = Math.sin(time + i * 2.1) * 6));
    });
  },
});

/* ---------- music box: funfair ---------- */
makeToy({
  id: 'luna', name: 'Carillon', place: 'Il luna park', radius: 0.6, shell: '#e2a100', front: '#ffc629', ground: '#f6b08e', backdrop: '#5a63c9', sky: '#cfd3f7',
  outside(face, extras) {
    part(slab(13.4, 8.6, 0.2, 0.5), '#ef4f3c', [0, 0, 0.02], face);
    part(slab(12.4, 7.6, 0.2, 0.4), '#fff3d6', [0, 0, 0.12], face);
    for (let i = 0; i < 8; i++) part(ball(0.75), i % 2 ? '#ef4f3c' : '#16918d', [Math.cos(i * 0.785) * 2.5, Math.sin(i * 0.785) * 2.5, 0.25], face, { scale: [1, 1, 0.35] });
    part(star(1.6, 0.35), '#ffc629', [0, 0, 0.35], face);
    for (const [x, y] of [[-5.3, 3], [5.3, 3], [-5.3, -3], [5.3, -3]]) part(ball(0.4), '#ffc629', [x, y, 0.3], face);
    const crank = group(extras, 8.2, 6, 0);
    part(tube(0.24, 0.24, 1.4), '#ffffff', [0.5, 0, 0], crank, { rotation: [0, 0, Math.PI / 2] });
    part(box(0.35, 2.4, 0.4), '#ffffff', [1.2, 1, 0], crank);
    part(ball(0.55), '#ef4f3c', [1.7, 2.1, 0], crank);
    bake(live(crank));
    ticks.push((time) => (crank.rotation.x = time * 1.5));
  },
  build(place, toy) {
    const wheel = group(place, -3.7, 4.1, 0.8);
    part(ring(3, 0.16), '#ef4f3c', [0, 0, 0], wheel);
    part(tube(0.45, 0.45, 0.6), '#ffc629', [0, 0, 0], wheel, { rotation: [Math.PI / 2, 0, 0] });
    const cabins = Array.from({ length: 8 }, (_, i) => {
      const a = i * 0.785;
      if (i < 4) part(box(0.13, 6, 0.13, 0.05), '#ffffff', [0, 0, 0], wheel, { rotation: [0, 0, a] });
      const cabin = group(wheel, Math.cos(a) * 3, Math.sin(a) * 3, 0.2);
      part(box(0.95, 0.75, 0.95, 0.25), ['#ffc629', '#16918d', '#c39bff', '#ff9d2e'][i % 4], [0, -0.45, 0], cabin);
      bake(live(cabin));
      return cabin;
    });
    bake(live(wheel));
    for (const side of [-1, 1]) part(tube(0.14, 0.2, 4.6), '#ffffff', [-3.7 + side * 1.1, 2.05, 0.3], place, { rotation: [0, 0, side * 0.5] });
    const carousel = group(place, 3.6, 0, 3.2);
    part(tube(2.5, 2.6, 0.35), '#16918d', [0, 0.18, 0], carousel);
    const spin = group(carousel);
    part(tube(0.4, 0.4, 4.2), '#ffc629', [0, 2.2, 0], spin);
    part(new THREE.ConeGeometry(2.8, 1.5, 16), '#ef4f3c', [0, 4.95, 0], spin);
    part(tube(2.8, 2.8, 0.25, 16), '#ffffff', [0, 4.2, 0], spin);
    part(ball(0.3), '#ffc629', [0, 5.8, 0], spin);
    const rides = Array.from({ length: 5 }, (_, i) => {
      const a = i * 1.257, ride = group(spin, Math.cos(a) * 1.8, 1.2, Math.sin(a) * 1.8);
      ride.rotation.y = -a;
      part(tube(0.05, 0.05, 3.4), '#ffffff', [0, 1, 0], ride);
      part(new THREE.CapsuleGeometry(0.28, 0.55, 6, 12), ['#c39bff', '#ff9d2e', '#7fd0c0', '#ffffff', '#ffc629'][i], [0, 0, 0], ride, { rotation: [Math.PI / 2, 0, 0] });
      part(ball(0.28), '#ffffff', [0, 0.35, 0.5], ride);
      bake(live(ride));
      return ride;
    });
    bake(live(spin));
    const stand = group(place, -4.6, 0, 7.4);
    part(box(2.6, 1.2, 1.3, 0.2), '#6a48b8', [0, 0.6, 0], stand);
    for (let i = 0; i < 6; i++) part(tube(0.24, 0.24, 0.55), ['#ef4f3c', '#ffffff'][i % 2], [i < 3 ? -0.6 + i * 0.6 : i < 5 ? -0.3 + (i - 3) * 0.6 : 0, 1.48 + (i > 2) * 0.56 + (i > 4) * 0.56, 0], stand);
    for (let i = 0; i < 13; i++) part(ball(0.2), ['#ffc629', '#ef4f3c', '#7fd0c0'][i % 3], [-7 + i * 1.17, 8.6 - Math.sin((i / 12) * Math.PI) * 1.1, -0.4], place, { glow: 0.7 });
    toy.blocks.push([-3.7, 0.8, 1.8], [3.6, 3.2, 3], [-4.6, 7.4, 1.7]);
    toy.spots.push({ id: 'stand', node: stand, x: -2.3, z: 8 });
    ticks.push((time) => {
      wheel.rotation.z = time * 0.25;
      cabins.forEach((cabin) => (cabin.rotation.z = -wheel.rotation.z));
      spin.rotation.y = time * 0.6;
      rides.forEach((ride, i) => (ride.position.y = 1.25 + Math.sin(time * 2.5 + i * 2) * 0.3));
    });
  },
});

/* ---------- camera: locked ---------- */
makeToy({
  id: 'capitali', name: 'Macchina fotografica', place: 'Le capitali del mondo', radius: 1.4, shell: '#2458a8', front: '#2f6fd0', ground: '#ffffff', backdrop: '#8fd3e8', sky: '#d6e6f8', locked: true,
  outside(face, extras) {
    part(slab(15.4, 3, 0.2, 0.6), '#ffffff', [0, -3.4, 0.03], face);
    part(tube(3.1, 3.3, 1), '#ffffff', [0, 0.3, 0.4], face, { rotation: [Math.PI / 2, 0, 0] });
    part(tube(2.4, 2.4, 0.8), '#23264d', [0, 0.3, 0.8], face, { rotation: [Math.PI / 2, 0, 0] });
    part(ball(1.7), '#8fd3e8', [0, 0.3, 1], face, { scale: [1, 1, 0.4] });
    part(ball(0.35), '#ffffff', [-0.6, 0.95, 1.6], face, { glow: 0.6, flat: true });
    part(slab(3, 1.8, 0.5, 0.3), '#fff3d6', [-5, 3.5, 0.15], face, { glow: 0.3 });
    part(tube(0.7, 0.7, 0.8), '#ef4f3c', [5.2, 3.4, 0.2], face, { rotation: [Math.PI / 2, 0, 0] });
    part(box(3.2, 1.2, 2.6, 0.3), '#2458a8', [0, 12.3, 0], extras);
    const lock = group(extras, 5, 3.3, 3.4);
    part(ring(0.75, 0.2, Math.PI), '#ffffff', [0, 0.7, 0], lock);
    part(box(2.2, 1.8, 0.7, 0.25), '#ffc629', [0, -0.2, 0], lock);
    part(tube(0.25, 0.25, 0.2), '#23264d', [0, -0.15, 0.36], lock, { rotation: [Math.PI / 2, 0, 0] });
  },
});

part(box(260, 2, 60, 0.6), '#3f59b5', [TOY_ROW + 44, -1.01, 12], scene, { flat: true });
const studio = group(scene, -260, 0, 0);
part(tube(2.2, 2.4, 0.5), '#ef4f3c', [0, 0.25, 0], studio);
part(tube(2, 2, 0.1), '#ffc629', [0, 0.52, 0], studio);
part(box(60, 1, 40), '#3f59b5', [0, -0.5, 0], studio, { flat: true });

const toyOf = (id) => toys.find((toy) => toy.id === id);
const city = createCity(scene, (parent, id) => buildShell(parent, toyOf(id)));
const floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 400), new THREE.ShadowMaterial({ color: '#23264d', opacity: 0.22 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -2;
floor.receiveShadow = true;
city.root.add(floor);

/* ---------- game state ---------- */
const CITY_SCALE = 0.72;
let mode = 'city', current = null, quest = 0, dancing = 0, goal = null, pending = null, route = [], near = null, riding = true, kioskView = 0;
let curtain = 0, afterCurtain = null;
const keys = new Set();
const cityPlace = { x: -22, z: 0.6 }, roomPlace = { x: 0, z: 7 };
const petPlace = { x: -24, z: 1 };
const skyColor = new THREE.Color('#bfe6ee');
const outdoors = () => mode === 'city' || mode === 'map';
const placeNow = () => (mode === 'world' ? roomPlace : cityPlace);

const button = (label, action, kind = '') => {
  const node = document.createElement('button');
  node.className = `btn ${kind}`;
  node.textContent = label;
  node.onclick = () => { action(); node.blur(); };
  return node;
};
function heading(title, text, action) {
  const words = document.createElement('div');
  words.className = 'plate';
  words.append(Object.assign(document.createElement('h1'), { textContent: title }), Object.assign(document.createElement('p'), { textContent: text }));
  $('#top').replaceChildren(words, ...(action ? [action] : []));
}
const hint = (text) => ($('#hint').textContent = text);
function talk(name, text, choices) {
  const row = Object.assign(document.createElement('div'), { className: 'row' });
  row.append(...choices.map(([label, action], i) => button(label, () => { closeTalk(); action?.(); }, i ? '' : 'main')));
  $('#talk').replaceChildren(Object.assign(document.createElement('h2'), { textContent: name }), Object.assign(document.createElement('p'), { textContent: text }), row);
  $('#talk').hidden = false;
  $('#nav').hidden = $('#hint').hidden = $('#pins').hidden = true;
}
function closeTalk() {
  $('#talk').hidden = true;
  $('#nav').hidden = $('#hint').hidden = $('#pins').hidden = false;
}
const stop = () => { goal = pending = null; route = []; };
function behindCurtain(action) {
  if (calm) return action();
  if (!afterCurtain) afterCurtain = action;
}
function setRiding(value) {
  scooter.visible = value;
  rig.body.position.y = value ? 0.36 : 0;
}
const rideButton = () => {
  const node = button(scooter.visible ? 'A piedi' : 'Monopattino', () => {
    setRiding(!scooter.visible);
    if (mode === 'city') riding = scooter.visible;
    node.textContent = scooter.visible ? 'A piedi' : 'Monopattino';
  });
  return node;
};

/* ---------- city ---------- */
const spotAction = { place: (spot) => `Entra: ${spot.name}`, shop: (spot) => `Guarda: ${spot.name}`, roll: () => 'Guarda il rotolo' };
function showCityNav() {
  $('#nav').replaceChildren(...(near ? [button(spotAction[near.kind](near), () => arrive(near), 'main')] : []), button('Mappa', showMap), rideButton());
}
function showCity() {
  if (current) { current.wanted = current.open = 0; current.root.visible = false; }
  current = null; mode = 'city'; near = null;
  stop(); closeTalk(); setRiding(riding);
  $('#panel').hidden = true;
  $('#pins').replaceChildren();
  heading('Top Pop Ville', '');
  hint(quest === 3 && !city.open ? 'Il rotolo in fondo alla strada si può aprire' : 'Tocca un luogo per andarci, o guida con le frecce');
  showCityNav();
}
function showMap() {
  mode = 'map'; stop();
  heading('Mappa', 'Scegli dove andare', button('Chiudi', showCity));
  hint('');
  $('#nav').replaceChildren(button('Personaggio', showCreator), button('Calendario', showCalendar));
  $('#pins').replaceChildren(...city.spots.filter((spot) => spot.kind !== 'shop').map((spot) => {
    const node = button(spot.name, () => { showCity(); driveTo(spot); }, 'pin');
    node.spot = spot;
    return node;
  }));
}
function driveTo(spot) {
  route = city.route(cityPlace, spot);
  goal = route.shift();
  pending = spot.kind ? spot : null;
}
function arrive(spot) {
  stop();
  if (spot.kind === 'shop') return talk(spot.name, spot.text, [['Va bene']]);
  if (spot.kind === 'roll') return visitRoll();
  const toy = toyOf(spot.id);
  if (toy.locked) return talk('Le capitali del mondo', 'La macchina fotografica è pronta per il primo viaggio, a Parigi. Nel mockup il viaggio non c’è ancora.', [['Va bene']]);
  behindCurtain(() => enter(toy));
}
function visitRoll() {
  if (quest === 3) {
    return talk('Zona arrotolata', 'Nilo ti ha lasciato il nastro da sciogliere. Pronti a vedere che cosa c’è sotto?', [['Srotola', () => { city.unroll(); dancing = 4; hint('Un pezzo di città nuovo, da adesso per sempre'); }], ['Più tardi']]);
  }
  talk('Zona arrotolata', 'Questo pezzo di città è ancora chiuso. Si srotola quando aiuti Nilo a ritrovare il gusto segreto.', [['Portami da Nilo', () => driveTo(city.spots.find((spot) => spot.id === 'parco'))], ['Più tardi']]);
}
function enter(toy) {
  current = toy; mode = 'world'; near = null; kioskView = 0;
  toy.root.visible = true; toy.wanted = 1;
  stop(); setRiding(false);
  $('#pins').replaceChildren();
  Object.assign(roomPlace, toy.start ?? { x: 1, z: 7.2 });
  avatar.rotation.y = pet.rotation.y = 0;
  heading(toy.place, '', button('Città', leave));
  $('#nav').replaceChildren(rideButton());
  hint({ casa: 'Tocca il juke-box o il telescopio', parco: quest === 3 ? 'Il chiosco adesso è cambiato' : 'Tocca Nilo, ha perso qualcosa', disco: 'Tocca Vera alla consolle', luna: 'Tocca il banco dei barattoli' }[toy.id]);
  Object.assign(petPlace, { x: roomPlace.x - 1.7, z: roomPlace.z + 0.4 });
}
function leave() {
  behindCurtain(() => {
    Object.assign(petPlace, { x: cityPlace.x - 1.6, z: cityPlace.z + 0.6 });
    avatar.rotation.y = 0;
    showCity();
  });
}

/* ---------- stories ---------- */
function use(id) {
  const park = toyOf('parco');
  const search = ['Lo cerco io', () => { quest = 1; park.jar.visible = true; hint('Cerca vicino alla fontana'); }];
  const story = {
    nilo() {
      if (quest === 0) return talk('Nilo, gelataio', 'Il gusto segreto è scappato! Era in un barattolo viola. Ho sentito uno splash e poi più niente.', [search, ['Che gusto era?', () => talk('Nilo, gelataio', 'Se te lo dico non è più segreto. Però sa di sabato mattina.', [search])]]);
      if (quest === 1) return talk('Nilo, gelataio', 'Niente ancora? Prova dietro la fontana.', [['Vado']]);
      if (quest === 2) return talk('Nilo, gelataio', 'È lui! Allora da oggi il chiosco cambia. Guarda in alto.', [['Guarda il chiosco', () => {
        quest = 3; kioskView = 5; flavours.normal.visible = false; flavours.secret.visible = true; dancing = 4; park.mark.visible = false;
        hint('Il gusto Sabato Mattina resta nel parco per sempre. In città ora si può aprire il rotolo');
      }]]);
      talk('Nilo, gelataio', 'Con il chiosco che va così bene, sto pensando di fare un viaggio. Hai già aperto il rotolo in fondo alla strada?', [['A presto']]);
    },
    jar() {
      if (quest !== 1) return hint('Un barattolo viola. Di chi sarà?');
      quest = 2; park.jar.visible = false; hint('Trovato! Riportalo a Nilo');
    },
    pet() {
      talk('Briciola', 'La mia pancia fa un rumore strano. Inventiamo una ricetta?', [
        ['Pizza e fragole', () => { dancing = 3; talk('Briciola', 'Pizzafragola! Adesso le mie orecchie sanno di forno. Aggiunta al ricettario.', [['Evviva']]); }],
        ['Zuppa di nuvole', () => { dancing = 3; talk('Briciola', 'Leggerissima. Se comincio a volare, tienimi per una zampa.', [['Promesso']]); }],
      ]);
    },
    jukebox() { dancing = 6; hint('Con la musica giusta arriva un ospite a sorpresa'); },
    telescope() { talk('Telescopio', 'C’è una luce che lampeggia sopra il parco. Di notte potresti andare a vedere cos’è.', [['Andrò a vedere']]); },
    vera() { dancing = 6; talk('Vera, DJ', 'Mi manca un suono per finire la canzone. Qualcosa che nessuno ha mai registrato. Hai idee?', [['Il verso di Briciola'], ['La fontana del parco']]); },
    stand() { talk('Tiro ai barattoli', 'Nel gioco finito qui parte il minigioco. In palio c’è una lampada a forma di ruota panoramica per casa tua.', [['Ho capito']]); },
  };
  story[id]?.();
}
function goTo(spot) {
  goal = { x: spot.x, z: spot.z };
  pending = spot;
}
function interactNearest() {
  if (!$('#talk').hidden) return $('#talk button')?.click();
  if (mode === 'city') return near && arrive(near);
  if (mode !== 'world') return;
  const nearby = [...current.spots, { id: 'pet', ...petPlace }].filter((spot) => spot.id !== 'jar' || spot.node.visible)
    .map((spot) => ({ spot, distance: Math.hypot(spot.x - roomPlace.x, spot.z - roomPlace.z) })).sort((a, b) => a.distance - b.distance);
  const found = nearby.find((item) => item.spot.id !== 'pet' && item.distance < 2) ?? nearby.find((item) => item.distance < 2.6);
  if (found) use(found.spot.id);
}

/* ---------- panels ---------- */
function openPanel(title, ...content) {
  $('#panel').replaceChildren(Object.assign(document.createElement('h2'), { textContent: title }), ...content, button('Fatto', showCity, 'main close'));
  $('#panel').hidden = false;
  $('#panel').scrollTop = 0;
  $('#top').replaceChildren(); $('#nav').replaceChildren(); $('#pins').replaceChildren(); hint('');
}
function option(title, key, values) {
  const block = document.createElement('div');
  const row = Object.assign(document.createElement('div'), { className: 'row' });
  for (const [value, label] of values) {
    const isColor = value.startsWith('#');
    const node = button(isColor ? '' : label, () => {
      look[key] = value; rebuildAvatar(); dancing = 0.6;
      for (const other of row.children) other.setAttribute('aria-pressed', other === node);
    });
    if (isColor) { node.className = 'sw'; node.style.background = value; node.setAttribute('aria-label', label); }
    node.setAttribute('aria-pressed', look[key] === value);
    row.append(node);
  }
  block.append(Object.assign(document.createElement('h3'), { textContent: title }), row);
  return block;
}
function showCreator() {
  mode = 'creator';
  setRiding(false);
  const paints = [['#ffc629', 'Giallo'], ['#ef4f3c', 'Rosso'], ['#16918d', 'Verde acqua'], ['#2f6fd0', 'Blu'], ['#6a48b8', 'Viola'], ['#ffffff', 'Bianco']];
  openPanel('Il tuo personaggio',
    option('Pelle', 'skin', [['#f6d3b8', 'Molto chiara'], ['#f0c19c', 'Chiara'], ['#c98a5e', 'Ambrata'], ['#9a6240', 'Bruna'], ['#6b3f2a', 'Scura']]),
    option('Capelli', 'cut', [['ricci', 'Ricci'], ['caschetto', 'Caschetto'], ['coda', 'Coda'], ['spazzola', 'A punte']]),
    option('Colore dei capelli', 'hair', [['#3a2420', 'Castano scuro'], ['#b7512c', 'Rame'], ['#f2c14e', 'Biondo'], ['#16918d', 'Verde acqua'], ['#c39bff', 'Lilla']]),
    option('Sopra', 'top', paints), option('Sotto', 'bottom', paints),
    option('Accessorio', 'extra', [['cuffie', 'Cuffie'], ['occhiali', 'Occhiali'], ['cappellino', 'Cappellino'], ['niente', 'Niente']]));
}
function showCalendar() {
  const list = Object.assign(document.createElement('ul'), { className: 'days' });
  for (const [day, month, title, text] of [
    ['17', 'gennaio', 'Giornata della pizza', 'Il pizzaiolo sfida il quartiere al gusto più assurdo.'],
    ['17', 'febbraio', 'Giornata del gatto', 'Gatti ovunque. Uno di loro è un vicino travestito.'],
    ['3', 'maggio', 'Giornata del sole', 'La tua ombra è scappata. Va convinta a tornare.'],
    ['16', 'maggio', 'Giornata della luce', 'Blackout in città: si gira con la torcia.'],
  ]) {
    const item = document.createElement('li');
    item.innerHTML = `<b>${day}<small>${month}</small></b><span><strong>${title}</strong>${text}</span>`;
    list.append(item);
  }
  openPanel('Giornate speciali', Object.assign(document.createElement('p'), { textContent: 'Se ne salti una la ritrovi nell’album e la giochi quando vuoi.' }), list);
}

/* ---------- input ---------- */
const raycaster = new THREE.Raycaster();
canvas.addEventListener('pointerdown', (event) => {
  if (!$('#talk').hidden || !$('#panel').hidden || afterCurtain) return;
  const area = canvas.getBoundingClientRect();
  raycaster.setFromCamera(new THREE.Vector2(((event.clientX - area.left) / area.width) * 2 - 1, 1 - ((event.clientY - area.top) / area.height) * 2), camera);
  const ground = (y) => raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());
  if (outdoors()) {
    const touched = city.spots.map((spot) => ({ spot, hit: raycaster.intersectObject(spot.node)[0] })).filter((item) => item.hit).sort((a, b) => a.hit.distance - b.hit.distance)[0];
    const target = touched?.spot ?? ground(0);
    if (mode === 'map') showCity();
    if (target) driveTo(target);
    return;
  }
  if (mode !== 'world' || current.open < 1) return;
  if (raycaster.intersectObject(pet)[0]) return goTo({ id: 'pet', x: roomPlace.x, z: roomPlace.z });
  for (const spot of current.spots) if (spot.node.visible && raycaster.intersectObject(spot.node)[0]) return goTo(spot);
  const point = ground(FLOOR);
  if (point) { goal = { x: point.x - current.root.position.x, z: point.z - DEPTH / 2 }; pending = null; }
});
function press(key) {
  if (afterCurtain) return;
  if (key === 'Enter') return interactNearest();
  if (key === 'Escape') {
    if (!$('#talk').hidden) return closeTalk();
    return mode === 'world' ? leave() : mode !== 'city' && showCity();
  }
  keys.add(key);
}
addEventListener('keydown', (event) => {
  if (event.target.closest?.('button') && event.key === 'Enter') return;
  if (!/^Arrow|^Enter$|^Escape$/.test(event.key)) return;
  event.preventDefault();
  if (!event.repeat) press(event.key);
});
addEventListener('keyup', (event) => keys.delete(event.key));
addEventListener('blur', () => keys.clear());
document.querySelectorAll('[data-key]').forEach((node) => {
  node.addEventListener('pointerdown', () => press(node.dataset.key));
  for (const name of ['pointerup', 'pointerleave', 'pointercancel']) node.addEventListener(name, () => keys.delete(node.dataset.key));
});
$('#views').addEventListener('click', ({ target }) => {
  if (!target.dataset.view) return;
  document.body.dataset.view = target.dataset.view;
  markViews();
});
const markViews = () => document.querySelectorAll('#views button').forEach((node) => node.setAttribute('aria-pressed', node.dataset.view === document.body.dataset.view));

/* ---------- loop ---------- */
new ResizeObserver(() => {
  const { clientWidth, clientHeight } = canvas;
  if (!clientHeight) return;
  renderer.setSize(clientWidth, clientHeight, false);
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
}).observe(canvas);

const BACK_WALL = 0.6;
function stayInRoom(spot, step, before) {
  spot.x = THREE.MathUtils.clamp(spot.x, -6.8, 6.8);
  spot.z = THREE.MathUtils.clamp(spot.z, BACK_WALL, 9.8);
  const moveX = spot.x - before.x, moveZ = spot.z - before.z;
  for (const [x, z, radius] of current.blocks) {
    const dx = spot.x - x, dz = spot.z - z, distance = Math.hypot(dx, dz) || 0.01;
    if (distance >= radius) continue;
    const deadEnd = z - radius < BACK_WALL && dz < 0;
    const side = (deadEnd ? dx < 0 : dx * moveZ < dz * moveX) ? -1 : 1, slide = (side * step * 0.7) / distance;
    spot.x = x + (dx / distance) * radius - dz * slide;
    spot.z = z + (dz / distance) * radius + dx * slide;
  }
}
const progress = { goal: null, time: 0, x: 0, z: 0, nearest: 0, idle: 0 };
function isStalled(spot, speed, dt) {
  const distance = Math.hypot(goal.x - spot.x, goal.z - spot.z);
  if (progress.goal !== goal) Object.assign(progress, { goal, time: 0, x: spot.x, z: spot.z, nearest: distance, idle: 0 });
  progress.time += dt;
  progress.idle += dt;
  if (distance < progress.nearest - 0.05) Object.assign(progress, { nearest: distance, idle: 0 });
  if (progress.idle > 1) return true;
  if (progress.time < 0.3) return false;
  const stalled = Math.hypot(spot.x - progress.x, spot.z - progress.z) < progress.time * speed * 0.15;
  Object.assign(progress, { time: 0, x: spot.x, z: spot.z });
  return stalled;
}
function walk(dt, time) {
  const spot = placeNow(), inCity = mode === 'city';
  const direction = { x: keys.has('ArrowRight') - keys.has('ArrowLeft'), z: keys.has('ArrowDown') - keys.has('ArrowUp') };
  if (direction.x || direction.z) stop();
  else if (goal) {
    if (route.length && Math.hypot(goal.x - spot.x, goal.z - spot.z) < 1.5) goal = route.shift();
    direction.x = goal.x - spot.x; direction.z = goal.z - spot.z;
  }
  const length = Math.hypot(direction.x, direction.z);
  const moving = length > 0.15 && $('#talk').hidden && !afterCurtain;
  if (moving) {
    const speed = inCity ? (scooter.visible ? 13 : 7) : scooter.visible ? 8.5 : 4.5;
    const step = goal ? Math.min(length, dt * speed) : dt * speed;
    const before = { ...spot };
    spot.x += (direction.x / length) * step;
    spot.z += (direction.z / length) * step;
    if (inCity) city.collide(spot, before); else stayInRoom(spot, step, before);
    if (goal && (Math.hypot(spot.x - before.x, spot.z - before.z) < step * 0.1 || isStalled(spot, speed, dt))) { goal = null; route = []; }
    const angle = Math.atan2(direction.x, direction.z);
    avatar.rotation.y += Math.atan2(Math.sin(angle - avatar.rotation.y), Math.cos(angle - avatar.rotation.y)) * Math.min(1, dt * 12);
  } else if (goal && $('#talk').hidden) goal = null;
  if (!goal && pending && !moving) {
    const reached = pending;
    pending = null;
    if (!inCity) use(reached.id);
    else if (Math.hypot(reached.x - spot.x, reached.z - spot.z) < 3) arrive(reached);
  }
  const gap = Math.hypot(spot.x - petPlace.x, spot.z - petPlace.z);
  if (gap > 1.7) {
    const pace = (dt * Math.min(inCity ? 16 : 9, gap * 2.6)) / gap;
    petPlace.x += (spot.x - petPlace.x) * pace;
    petPlace.z += (spot.z - petPlace.z) * pace;
    pet.rotation.y = Math.atan2(spot.x - petPlace.x, spot.z - petPlace.z);
  }
  const hop = gap > 1.7 || dancing > 0 ? Math.abs(Math.sin(time * 9)) * 0.35 : 0;
  const x = inCity ? 0 : current.root.position.x, y = inCity ? 0.1 : FLOOR + 0.06, z = inCity ? 0 : DEPTH / 2;
  avatar.position.set(x + spot.x, y, z + spot.z);
  pet.position.set(x + petPlace.x, y + hop, z + petPlace.z);
  return moving;
}
function lookForSpot() {
  const found = city.spots.map((spot) => ({ spot, distance: Math.hypot(spot.x - cityPlace.x, spot.z - cityPlace.z) })).filter((item) => item.distance < 3.4).sort((a, b) => a.distance - b.distance)[0]?.spot ?? null;
  if (found === near) return;
  near = found;
  showCityNav();
}
const pinPoint = new THREE.Vector3();
function placePins() {
  const { clientWidth, clientHeight } = canvas;
  for (const node of $('#pins').children) {
    pinPoint.set(...((camera.aspect < 1 && node.spot.narrowPin) || node.spot.pin)).project(camera);
    const margin = node.offsetWidth / 2 + 16;
    node.style.left = `${THREE.MathUtils.clamp((pinPoint.x * 0.5 + 0.5) * clientWidth, margin, clientWidth - margin)}px`;
    node.style.top = `${(0.5 - pinPoint.y * 0.5) * clientHeight}px`;
  }
}
let shadowArea = '';
function aimSun(aim) {
  const area = outdoors() ? 'city' : 'room', half = outdoors() ? 78 : 26;
  if (area !== shadowArea) {
    shadowArea = area;
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half * 0.8, bottom: -half * 0.8, near: 1, far: half * 4 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = half * 0.002;
  }
  const x = outdoors() ? 14 : aim.x, z = outdoors() ? 0 : 4, reach = half / 26;
  sun.target.position.set(x, 0, z);
  sun.position.set(x - 14 * reach, 34 * reach, z + 24 * reach);
}
const eye = new THREE.Vector3(), aim = new THREE.Vector3(), wantedEye = new THREE.Vector3(), wantedAim = new THREE.Vector3();
let started = false, elapsed = 0;
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  dancing = Math.max(0, dancing - dt);
  kioskView = Math.max(0, kioskView - dt);
  if (afterCurtain) {
    curtain = Math.min(1, curtain + dt * 2.6);
    if (curtain === 1) { const action = afterCurtain; afterCurtain = null; action(); }
  } else curtain = Math.max(0, curtain - dt * 2.2);
  $('#curtain').hidden = curtain === 0;
  $('#curtain').style.setProperty('--hole', `${(1 - curtain) * 72}%`);
  if (!calm) ticks.forEach((tick) => tick(elapsed));
  if (current) {
    current.open = calm ? current.wanted : THREE.MathUtils.clamp(current.open + Math.sign(current.wanted - current.open) * dt * 0.9, 0, 1);
    const fall = Math.min(1, current.open / 0.65), rise = Math.max(0, (current.open - 0.6) / 0.4);
    current.hinge.rotation.x = (fall * fall * (3 - 2 * fall) * Math.PI) / 2;
    current.inside.visible = rise > 0;
    current.inside.scale.y = Math.max(0.001, 1 + 2.2 * (rise - 1) ** 3 + 1.2 * (rise - 1) ** 2);
  }
  const inRoom = mode === 'world' && current.open > 0.9;
  city.root.visible = outdoors();
  if (outdoors()) city.update(calm ? Math.min(dt, 0.02) : dt, cityPlace);
  avatar.visible = inRoom || outdoors() || mode === 'creator';
  pet.visible = inRoom || outdoors();
  avatar.scale.setScalar(outdoors() ? CITY_SCALE : 1);
  pet.scale.setScalar(outdoors() ? CITY_SCALE : 1);
  const moving = (inRoom || mode === 'city') && walk(dt, elapsed);
  if (mode === 'city') lookForSpot();
  if (mode === 'creator') { avatar.position.set(studio.position.x, 0.58, 0); avatar.rotation.y = calm ? 0 : Math.sin(elapsed * 0.7) * 0.5; }
  const swing = moving && !scooter.visible ? Math.sin(elapsed * 11) * 0.75 : 0;
  rig.legs.forEach((leg, i) => (leg.rotation.x = i ? swing : -swing));
  rig.arms.forEach((arm, i) => {
    arm.rotation.x = scooter.visible ? -1.1 : i ? -swing : swing;
    arm.rotation.z = (i ? 1 : -1) * (dancing > 0 ? 2.2 + Math.sin(elapsed * 9) * 0.4 : 0.35);
  });
  rig.head.rotation.z = dancing > 0 ? Math.sin(elapsed * 9) * 0.12 : 0;

  const aspect = camera.aspect, tangent = Math.tan((camera.fov * Math.PI) / 360), narrow = aspect < 1;
  const fit = (halfWidth, halfHeight) => Math.max(halfWidth / (tangent * aspect), halfHeight / tangent);
  if (mode === 'world') {
    const x = current.root.position.x + (narrow ? (kioskView > 0 ? -2.4 : THREE.MathUtils.clamp(roomPlace.x, -3, 3)) : 0);
    wantedAim.set(x, narrow ? 2.6 : 3.1, DEPTH / 2 + 3.6);
    wantedEye.set(0, 0.62, 1).normalize().multiplyScalar(fit(narrow ? 5.6 : 9.6, 8.2)).add(wantedAim);
  } else if (mode === 'creator') {
    wantedAim.set(studio.position.x + (narrow ? 0 : 1.6), narrow ? 0.4 : 2, 0);
    wantedEye.set(0, 0.16, 1).normalize().multiplyScalar(fit(narrow ? 1.9 : 3.4, narrow ? 4 : 2.6)).add(wantedAim);
  } else if (mode === 'map') {
    wantedAim.set(city.open ? 13 : 2.5, 0, 0);
    wantedEye.set(0, narrow ? 2.2 : 1.25, 1).normalize().multiplyScalar(fit(city.open ? 76 : 59, 37)).add(wantedAim);
  } else {
    wantedAim.set(city.unrolling ? 62 : cityPlace.x, 1.5, city.unrolling ? 0 : cityPlace.z - 2);
    wantedEye.set(0, 0.95, 1).normalize().multiplyScalar(fit(narrow ? 9 : 19, city.unrolling ? 17 : 11.5)).add(wantedAim);
  }
  const far = Math.abs(wantedAim.x - aim.x) > 150;
  const ease = !started || calm || far ? 1 : 1 - Math.exp(-dt * 4);
  started = true;
  eye.lerp(wantedEye, ease); aim.lerp(wantedAim, ease);
  camera.position.copy(eye); camera.lookAt(aim);
  outlineWidth.value = outdoors() ? THREE.MathUtils.clamp(eye.distanceTo(aim) * 0.0016, 0.06, 0.16) : 0.06;
  aimSun(aim);
  skyColor.set(mode === 'world' ? current.sky : mode === 'creator' ? '#cdeae6' : '#bfe6ee');
  scene.background.lerp(skyColor, ease);
  const dark = mode === 'world' && current.dark;
  hemisphere.intensity += ((dark ? 1.1 : 1.7) - hemisphere.intensity) * ease;
  sun.intensity += ((dark ? 0.7 : 1.9) - sun.intensity) * ease;
  discoLights.forEach((light) => (light.intensity = dark && current.open > 0.9 ? 16 : 0));
  renderer.render(scene, camera);
  if (mode === 'map') placePins();
}
rebuildAvatar();
markViews();
showCity();
renderer.setAnimationLoop(frame);
watchFrames(renderer);

window.mockup = { renderer, scene, camera, frame, toys, city, use, arrive, driveTo, get mode() { return mode; }, get quest() { return quest; }, get place() { return placeNow(); } };
