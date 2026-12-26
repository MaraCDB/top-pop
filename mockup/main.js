import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('canvas');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#bfe6ee');
const roomLight = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(32, 1.6, 0.5, 400);
const hemisphere = new THREE.HemisphereLight('#ffffff', '#b9a9d8', 1.7);
const sun = new THREE.DirectionalLight('#fff4dc', 1.9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 100 });
scene.add(hemisphere, sun, sun.target);

/* ---------- materials: three looks for the same models ---------- */
let style = 'plastica';
const materials = new Map();
const toonSteps = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
toonSteps.needsUpdate = true;
const clayBump = (() => {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = (x / size) * Math.PI * 2, b = (y / size) * Math.PI * 2;
    const value = 128 + 50 * Math.sin(3 * a + 2 * Math.sin(2 * b)) * Math.cos(4 * b + Math.sin(3 * a)) + Math.random() * 26;
    data.fill(value, (y * size + x) * 4, (y * size + x) * 4 + 4);
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.repeat.set(0.31, 0.23);
  texture.needsUpdate = true;
  return texture;
})();
const outlineMaterial = new THREE.MeshBasicMaterial({ color: '#23264d', side: THREE.BackSide });
outlineMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.06;');
};
function material(color, glow = 0) {
  const key = `${style}|${color}|${glow}`;
  if (!materials.has(key)) {
    const base = new THREE.Color(color);
    const emissive = { emissive: base, emissiveIntensity: glow };
    materials.set(key, style === 'plastica'
      ? new THREE.MeshPhysicalMaterial({ color: base, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12, envMap: roomLight, envMapIntensity: 0.45, ...emissive })
      : style === 'plastilina'
        ? new THREE.MeshStandardMaterial({ color: base.clone().lerp(new THREE.Color('#fff1e6'), 0.2), roughness: 1, bumpMap: clayBump, bumpScale: 1.1, ...emissive })
        : new THREE.MeshToonMaterial({ color: base, gradientMap: toonSteps, ...emissive }));
  }
  return materials.get(key);
}
const outlineGeometries = new WeakMap();
function outlineGeometry(geometry) {
  if (!outlineGeometries.has(geometry)) {
    let copy = geometry.clone();
    copy.deleteAttribute('normal');
    copy.deleteAttribute('uv');
    copy = mergeVertices(copy, 0.001);
    copy.computeVertexNormals();
    outlineGeometries.set(geometry, copy);
  }
  return outlineGeometries.get(geometry);
}
function restyle(root) {
  const meshes = [];
  root.traverse((node) => node.userData.color && meshes.push(node));
  for (const node of meshes) {
    node.material = material(node.userData.color, node.userData.glow);
    if (style === 'cartoon' && !node.userData.outline && !node.userData.flat) {
      node.userData.outline = new THREE.Mesh(outlineGeometry(node.geometry), outlineMaterial);
      node.add(node.userData.outline);
    }
    if (node.userData.outline) node.userData.outline.visible = style === 'cartoon';
  }
}

/* ---------- modelling helpers ---------- */
function part(geometry, color, position = [0, 0, 0], parent, options = {}) {
  const node = new THREE.Mesh(geometry, material(color, options.glow));
  node.userData = { color, glow: options.glow ?? 0, flat: options.flat };
  node.position.set(...position);
  if (options.rotation) node.rotation.set(...options.rotation);
  if (options.scale) node.scale.set(...options.scale);
  node.castShadow = !options.flat;
  node.receiveShadow = true;
  parent?.add(node);
  return node;
}
const box = (w, h, d, r = 0.15) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const ball = (r) => new THREE.SphereGeometry(r, 24, 18);
const tube = (top, bottom, h, sides = 28) => new THREE.CylinderGeometry(top, bottom, h, sides);
const ring = (r, thickness, arc = Math.PI * 2) => new THREE.TorusGeometry(r, thickness, 10, 36, arc);
function roundedShape(w, h, r) {
  const shape = new THREE.Shape(), x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y).lineTo(x + w - r, y);
  shape.absarc(x + w - r, y + r, r, -Math.PI / 2, 0).lineTo(x + w, y + h - r);
  shape.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2).lineTo(x + r, y + h);
  shape.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI).lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return shape;
}
function extrude(shape, depth) {
  const bevel = Math.min(0.16, depth * 0.3);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
  return geometry.translate(0, 0, -(depth - bevel * 2) / 2);
}
const slab = (w, h, d, r) => extrude(roundedShape(w, h, r), d);
function star(radius, depth, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= points * 2; i++) {
    const r = i % 2 ? radius * 0.52 : radius, a = (i / points) * Math.PI + Math.PI / 2;
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return extrude(shape, depth);
}
const group = (parent, x = 0, y = 0, z = 0) => {
  const node = new THREE.Group();
  node.position.set(x, y, z);
  parent?.add(node);
  return node;
};
const ticks = [];

/* ---------- toys: they stand closed, the front drops and becomes the ground ---------- */
const WIDTH = 16, HEIGHT = 11, DEPTH = 4, FLOOR = 0.9, GAP = 22;
const toys = [];
function makeToy(info) {
  const root = group(scene, toys.length * GAP, 0, 0);
  const outer = roundedShape(WIDTH, HEIGHT + FLOOR, info.radius);
  outer.holes.push(roundedShape(WIDTH - 1.6, HEIGHT - 1, Math.max(0.4, info.radius - 0.8)));
  part(extrude(outer, DEPTH), info.shell, [0, (HEIGHT + FLOOR) / 2, 0], root);
  part(slab(WIDTH - 0.6, HEIGHT + FLOOR - 0.6, 0.5, info.radius), info.backdrop, [0, (HEIGHT + FLOOR) / 2, -DEPTH / 2 + 0.3], root);
  const hinge = group(root, 0, FLOOR, DEPTH / 2);
  part(slab(WIDTH - 0.3, HEIGHT - 0.2, 0.8, info.radius), info.front, [0, HEIGHT / 2, 0.42], hinge);
  part(slab(WIDTH - 1.2, HEIGHT - 1, 0.1, info.radius), info.ground, [0, HEIGHT / 2, 0.01], hinge, { flat: true });
  const face = group(hinge, 0, HEIGHT / 2, 0.85);
  const inside = group(root, 0, FLOOR, DEPTH / 2);
  inside.visible = false;
  const toy = { ...info, root, hinge, inside, open: 0, wanted: 0, blocks: [], spots: [], extras: group(root) };
  root.traverse((node) => (node.userData.toy = toy));
  info.outside(face, toy.extras);
  info.build?.(inside, toy);
  root.traverse((node) => (node.userData.toy = toy));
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
  return { body, legs, arms, head };
}
const avatar = group(scene);
let rig;
const scooter = group(avatar);
part(box(0.7, 0.14, 1.9, 0.07), '#16918d', [0, 0.3, 0.1], scooter);
part(tube(0.06, 0.06, 1.5), '#ffffff', [0, 1, 0.98], scooter, { rotation: [-0.12, 0, 0] });
part(box(1, 0.13, 0.13, 0.06), '#ef4f3c', [0, 1.72, 0.9], scooter);
for (const z of [-0.75, 1.05]) part(tube(0.22, 0.22, 0.16), '#23264d', [0, 0.22, z], scooter, { rotation: [0, 0, Math.PI / 2] });
scooter.visible = false;
function rebuildAvatar() {
  if (rig) avatar.remove(rig.body);
  rig = person(avatar, look);
  rig.body.position.y = scooter.visible ? 0.36 : 0;
  restyle(avatar);
}
const pet = group(scene);
{
  part(ball(0.52), '#7fd0c0', [0, 0.52, 0], pet, { scale: [1, 0.92, 1.05] });
  part(ball(0.33), '#fff3d6', [0, 0.42, 0.26], pet, { scale: [1, 1, 0.85] });
  for (const side of [-1, 1]) {
    part(new THREE.CapsuleGeometry(0.13, 0.4, 6, 12), '#7fd0c0', [side * 0.26, 1.1, -0.03], pet, { rotation: [0, 0, side * -0.35] });
    part(ball(0.075), '#23264d', [side * 0.18, 0.66, 0.49], pet, { scale: [1, 1.3, 0.6], flat: true });
    part(ball(0.15), '#4aa896', [side * 0.26, 0.1, 0.22], pet, { scale: [1, 0.6, 1.4] });
  }
  part(ball(0.06), '#ef4f3c', [0, 0.55, 0.57], pet, { flat: true });
  part(star(0.27, 0.12), '#ffc629', [0, 0.55, -0.66], pet);
}
pet.traverse((node) => (node.userData.spot = 'pet'));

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
  id: 'parco', name: 'Cestino della merenda', place: 'Il parco', radius: 1.2, shell: '#d23c2b', front: '#ef4f3c', ground: '#7cc96b', backdrop: '#8fd3e8', sky: '#c9ecf4',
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
    flavours.normal = part(ball(0.62), '#fff3d6', [0, 5.05, 0], kiosk);
    flavours.secret = group(kiosk, 0, 5.05, 0);
    ['#6a48b8', '#16918d', '#ffc629'].forEach((color, i) => part(ball(0.72 - i * 0.12), color, [0, i * 0.75, 0], flavours.secret));
    part(star(0.4, 0.2), '#ef4f3c', [0, 2.45, 0], flavours.secret, { glow: 0.4 });
    flavours.secret.visible = false;
    const nilo = group(place, 0.1, 0, 3);
    person(nilo, { skin: '#f0c19c', hair: '#b7512c', cut: 'spazzola', top: '#ffffff', bottom: '#ef4f3c', extra: 'occhiali' });
    const mark = part(star(0.34, 0.18), '#ffc629', [0, 3.9, 0], nilo, { glow: 0.5 });
    const pond = group(place, 3.7, 0, 5.4);
    part(tube(1.75, 1.9, 0.4), '#ffffff', [0, 0.2, 0], pond);
    part(tube(1.5, 1.5, 0.1), '#49b8dc', [0, 0.42, 0], pond);
    part(tube(0.28, 0.4, 1.3), '#ffffff', [0, 0.8, 0], pond);
    const drops = Array.from({ length: 8 }, () => part(ball(0.13), '#8fd3e8', [0, 1.6, 0], pond));
    const jar = group(place, 6.2, 0, 3.4);
    part(tube(0.34, 0.34, 0.7), '#c39bff', [0, 0.45, 0], jar, { glow: 0.5 });
    part(tube(0.38, 0.38, 0.18), '#ffc629', [0, 0.88, 0], jar);
    for (let i = 0; i < 16; i++) part(ball(0.13), ['#ef4f3c', '#ffc629', '#ffffff'][i % 3], [-6.6 + ((i * 3.7) % 5), 0.15, 5 + ((i * 1.9) % 5)], place);
    toy.blocks.push([-2.9, 2, 2], [3.7, 5.4, 2.3], [-6, 1.4, 0.7], [6.2, 8.4, 0.6]);
    toy.spots.push({ id: 'nilo', node: nilo, x: 1.5, z: 4 }, { id: 'jar', node: jar, x: 6, z: 4.5 });
    jar.visible = false; toy.jar = jar; toy.mark = mark;
    ticks.push((time) => {
      drops.forEach((drop, i) => {
        const phase = (time * 0.7 + i / 8) % 1, a = i * 0.785;
        drop.position.set(Math.cos(a) * phase * 1.2, 1.45 + Math.sin(phase * Math.PI) * 0.8 - phase, Math.sin(a) * phase * 1.2);
      });
      mark.rotation.y = time * 2;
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
      return cabin;
    });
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
      return ride;
    });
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

part(box(260, 2, 60, 0.6), '#3f59b5', [44, -1.01, 12], scene, { flat: true });
const studio = group(scene, -160, 0, 0);
part(tube(2.2, 2.4, 0.5), '#ef4f3c', [0, 0.25, 0], studio);
part(tube(2, 2, 0.1), '#ffc629', [0, 0.52, 0], studio);
part(box(60, 1, 40), '#3f59b5', [0, -0.5, 0], studio, { flat: true });

/* ---------- game state ---------- */
let mode = 'shelf', selected = 1, current = null, quest = 0, dancing = 0, goal = null, pending = null, shake = 0;
const keys = new Set();
const place = { x: 0, z: 7 };
const petPlace = { x: -1.4, z: 7.4 };
const skyColor = new THREE.Color('#bfe6ee');

const button = (label, action, kind = '') => {
  const node = document.createElement('button');
  node.className = `btn ${kind}`;
  node.textContent = label;
  node.onclick = () => { action(); node.blur(); };
  return node;
};
function heading(title, text, action) {
  const words = document.createElement('div');
  words.className = action ? 'plate' : '';
  words.append(Object.assign(document.createElement('h1'), { textContent: title }), Object.assign(document.createElement('p'), { textContent: text }));
  $('#top').replaceChildren(words, ...(action ? [action] : []));
}
const hint = (text) => ($('#hint').textContent = text);
function talk(name, text, choices) {
  const row = Object.assign(document.createElement('div'), { className: 'row' });
  row.append(...choices.map(([label, action], i) => button(label, () => { closeTalk(); action?.(); }, i ? '' : 'main')));
  $('#talk').replaceChildren(Object.assign(document.createElement('h2'), { textContent: name }), Object.assign(document.createElement('p'), { textContent: text }), row);
  $('#talk').hidden = false;
  $('#nav').hidden = $('#hint').hidden = true;
}
function closeTalk() {
  $('#talk').hidden = true;
  $('#nav').hidden = $('#hint').hidden = false;
}
function showShelf() {
  if (current) current.wanted = 0;
  current = null; mode = 'shelf'; goal = pending = null;
  closeTalk(); $('#panel').hidden = true;
  $('#nav').replaceChildren(button('Indietro', () => pick(-1)), button('Apri', openSelected, 'main'), button('Avanti', () => pick(1)), button('Personaggio', showCreator), button('Calendario', showCalendar));
  pick(0);
}
function pick(step) {
  selected = (selected + step + toys.length) % toys.length;
  const toy = toys[selected];
  heading(toy.name, toy.locked ? `Dentro: ${toy.place.toLowerCase()}. Ancora chiuso.` : `Dentro: ${toy.place.toLowerCase()}`);
  hint('');
}
function openSelected() {
  const toy = toys[selected];
  if (toy.locked) {
    shake = 0.6;
    return talk('Serve ancora un po’', 'La macchina fotografica si apre al livello 8, quando tu e Nilo siete grandi amici. Il primo viaggio sarà a Parigi.', [['Va bene']]);
  }
  current = toy; toy.wanted = 1; mode = 'world';
  Object.assign(place, { x: 1, z: 7.2 }); Object.assign(petPlace, { x: -0.7, z: 7.6 });
  avatar.rotation.y = pet.rotation.y = 0;
  heading(toy.place, '', button('Chiudi', showShelf));
  const ride = button(scooter.visible ? 'A piedi' : 'Monopattino', () => {
    scooter.visible = !scooter.visible;
    rig.body.position.y = scooter.visible ? 0.36 : 0;
    ride.textContent = scooter.visible ? 'A piedi' : 'Monopattino';
  });
  $('#nav').replaceChildren(ride);
  hint({ casa: 'Tocca il juke-box o il telescopio', parco: quest === 3 ? 'Il chiosco adesso è cambiato' : 'Tocca Nilo, ha perso qualcosa', disco: 'Tocca Vera alla consolle', luna: 'Tocca il banco dei barattoli' }[toy.id]);
}
function use(id) {
  const story = {
    nilo() {
      if (quest === 0) return talk('Nilo, gelataio', 'Il gusto segreto è scappato! Era in un barattolo viola. Ho sentito uno splash e poi più niente.', [['Lo cerco io', () => { quest = 1; toys[1].jar.visible = true; hint('Cerca vicino alla fontana'); }], ['Che gusto era?', () => talk('Nilo, gelataio', 'Se te lo dico non è più segreto. Però sa di sabato mattina.', [['Lo cerco io', () => { quest = 1; toys[1].jar.visible = true; hint('Cerca vicino alla fontana'); }]])]]);
      if (quest === 1) return talk('Nilo, gelataio', 'Niente ancora? Prova dietro la fontana.', [['Vado']]);
      if (quest === 2) return talk('Nilo, gelataio', 'È lui! Allora da oggi il chiosco cambia. Guarda in alto.', [['Guarda il chiosco', () => {
        quest = 3; flavours.normal.visible = false; flavours.secret.visible = true; dancing = 4; toys[1].mark.visible = false;
        hint('Il gusto Sabato Mattina resta nel parco per sempre');
      }]]);
      talk('Nilo, gelataio', 'Con il chiosco che va così bene, sto pensando di fare un viaggio. Mi servirà qualcuno con una macchina fotografica.', [['A presto']]);
    },
    jar() {
      if (quest !== 1) return hint('Un barattolo viola. Di chi sarà?');
      quest = 2; toys[1].jar.visible = false; hint('Trovato! Riportalo a Nilo');
    },
    pet() {
      talk('Briciola', 'La mia pancia fa un rumore strano. Inventiamo una ricetta?', [
        ['Pizza e fragole', () => { dancing = 3; talk('Briciola', 'Pizzafragola! Adesso le mie orecchie sanno di forno. Aggiunta al ricettario.', [['Evviva']]); }],
        ['Zuppa di nuvole', () => { dancing = 3; talk('Briciola', 'Leggerissima. Se comincio a volare, tienimi per una zampa.', [['Promesso']]); }],
      ]);
    },
    jukebox() { dancing = 6; hint('Con la musica giusta arriva un ospite a sorpresa'); },
    telescope() { talk('Telescopio', 'C’è una luce che lampeggia sopra il parco. Di notte potresti andare a vedere cos’è.', [['Segna sulla mappa']]); },
    vera() { dancing = 6; talk('Vera, DJ', 'Mi manca un suono per finire la canzone. Qualcosa che nessuno ha mai registrato. Hai idee?', [['Il verso di Briciola'], ['La fontana del parco']]); },
    stand() { talk('Tiro ai barattoli', 'Nel gioco finito qui parte il minigioco. In palio c’è una lampada a forma di ruota panoramica per casa tua.', [['Ho capito']]); },
  };
  story[id]?.();
}
function goTo(spot) {
  goal = { x: spot.x, z: spot.z };
  pending = spot.id;
}
function interactNearest() {
  if (!$('#talk').hidden) return $('#talk button')?.click();
  if (mode === 'shelf') return openSelected();
  if (mode !== 'world') return;
  const near = [...current.spots, { id: 'pet', ...petPlace }].filter((spot) => spot.id !== 'jar' || toys[1].jar.visible)
    .map((spot) => ({ spot, distance: Math.hypot(spot.x - place.x, spot.z - place.z) })).sort((a, b) => a.distance - b.distance);
  const found = near.find((item) => item.spot.id !== 'pet' && item.distance < 2) ?? near.find((item) => item.distance < 2.6);
  if (found) use(found.spot.id);
}

/* ---------- panels ---------- */
function openPanel(title, ...content) {
  $('#panel').replaceChildren(Object.assign(document.createElement('h2'), { textContent: title }), ...content, button('Fatto', showShelf, 'main close'));
  $('#panel').hidden = false;
  $('#top').replaceChildren(); $('#nav').replaceChildren(); hint('');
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
  const paints = [['#ffc629', 'Giallo'], ['#ef4f3c', 'Rosso'], ['#16918d', 'Verde acqua'], ['#2f6fd0', 'Blu'], ['#6a48b8', 'Viola'], ['#ffffff', 'Bianco']];
  openPanel('Il tuo personaggio',
    option('Pelle', 'skin', [['#f6d3b8', 'Molto chiara'], ['#f0c19c', 'Chiara'], ['#c98a5e', 'Ambrata'], ['#9a6240', 'Bruna'], ['#6b3f2a', 'Scura']]),
    option('Capelli', 'cut', [['ricci', 'Ricci'], ['caschetto', 'Caschetto'], ['coda', 'Coda'], ['spazzola', 'A punte']]),
    option('Colore dei capelli', 'hair', [['#3a2420', 'Castano scuro'], ['#b7512c', 'Rame'], ['#f2c14e', 'Biondo'], ['#16918d', 'Verde acqua'], ['#c39bff', 'Lilla']]),
    option('Sopra', 'top', paints), option('Sotto', 'bottom', paints),
    option('Accessorio', 'extra', [['cuffie', 'Cuffie'], ['occhiali', 'Occhiali'], ['cappellino', 'Cappellino'], ['niente', 'Niente']]));
}
function showCalendar() {
  mode = 'calendar';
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
  const area = canvas.getBoundingClientRect();
  raycaster.setFromCamera(new THREE.Vector2(((event.clientX - area.left) / area.width) * 2 - 1, 1 - ((event.clientY - area.top) / area.height) * 2), camera);
  if (mode === 'shelf' && $('#talk').hidden) {
    const toy = raycaster.intersectObjects(toys.map((item) => item.root))[0]?.object.userData.toy;
    if (!toy) return;
    const same = toys[selected] === toy;
    selected = toys.indexOf(toy); pick(0);
    if (same) openSelected();
  }
  if (mode !== 'world' || !$('#talk').hidden) return;
  if (raycaster.intersectObject(pet)[0]) return goTo({ id: 'pet', x: place.x, z: place.z });
  for (const spot of current.spots) if (spot.node.visible && raycaster.intersectObject(spot.node)[0]) return goTo(spot);
  const point = raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR), new THREE.Vector3());
  if (point) { goal = { x: point.x - current.root.position.x, z: point.z - DEPTH / 2 }; pending = null; }
});
function press(key) {
  if (key === 'Enter') return interactNearest();
  if (key === 'Escape') return $('#talk').hidden ? mode !== 'shelf' && showShelf() : closeTalk();
  if (mode === 'shelf' && $('#talk').hidden && (key === 'ArrowLeft' || key === 'ArrowRight')) return pick(key === 'ArrowLeft' ? -1 : 1);
  keys.add(key);
}
addEventListener('keydown', (event) => {
  if (event.target.closest?.('button') && event.key === 'Enter') return;
  if (/^Arrow|^Enter$|^Escape$/.test(event.key) && !event.repeat) { event.preventDefault(); press(event.key); }
});
addEventListener('keyup', (event) => keys.delete(event.key));
document.querySelectorAll('[data-key]').forEach((node) => {
  node.addEventListener('pointerdown', () => press(node.dataset.key));
  for (const name of ['pointerup', 'pointerleave', 'pointercancel']) node.addEventListener(name, () => keys.delete(node.dataset.key));
});
$('#styles').addEventListener('click', ({ target }) => target.dataset.style && setStyle(target.dataset.style));
$('#views').addEventListener('click', ({ target }) => {
  if (!target.dataset.view) return;
  document.body.dataset.view = target.dataset.view;
  markViews();
});
const markViews = () => document.querySelectorAll('#views button').forEach((node) => node.setAttribute('aria-pressed', node.dataset.view === document.body.dataset.view));
function setStyle(name) {
  style = name;
  restyle(scene);
  document.querySelectorAll('#styles button').forEach((node) => node.setAttribute('aria-pressed', node.dataset.style === name));
}

/* ---------- loop ---------- */
new ResizeObserver(() => {
  const { clientWidth, clientHeight } = canvas;
  if (!clientHeight) return;
  renderer.setSize(clientWidth, clientHeight, false);
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
}).observe(canvas);

function walk(dt, time) {
  const direction = { x: keys.has('ArrowRight') - keys.has('ArrowLeft'), z: keys.has('ArrowDown') - keys.has('ArrowUp') };
  if (direction.x || direction.z) goal = pending = null;
  else if (goal) {
    direction.x = goal.x - place.x; direction.z = goal.z - place.z;
  }
  const length = Math.hypot(direction.x, direction.z);
  const talking = !$('#talk').hidden;
  let moving = length > 0.15 && !talking;
  if (moving) {
    const step = Math.min(length, dt * (scooter.visible ? 8.5 : 4.5));
    const before = { ...place };
    place.x = THREE.MathUtils.clamp(place.x + (direction.x / length) * step, -6.8, 6.8);
    place.z = THREE.MathUtils.clamp(place.z + (direction.z / length) * step, 0.6, 9.8);
    for (const [x, z, r] of current.blocks) {
      const dx = place.x - x, dz = place.z - z, distance = Math.hypot(dx, dz) || 0.01;
      if (distance < r) {
        place.x = x + (dx / distance) * r - (dz / distance) * step * 0.7;
        place.z = z + (dz / distance) * r + (dx / distance) * step * 0.7;
      }
    }
    if (goal && Math.hypot(place.x - before.x, place.z - before.z) < step * 0.1) goal = null;
    const angle = Math.atan2(direction.x, direction.z);
    avatar.rotation.y += Math.atan2(Math.sin(angle - avatar.rotation.y), Math.cos(angle - avatar.rotation.y)) * Math.min(1, dt * 12);
  } else if (goal) goal = null;
  if (!goal && pending && !moving) { const id = pending; pending = null; use(id); }
  const gap = Math.hypot(place.x - petPlace.x, place.z - petPlace.z);
  if (gap > 1.7) {
    petPlace.x += ((place.x - petPlace.x) / gap) * dt * Math.min(9, gap * 2.6);
    petPlace.z += ((place.z - petPlace.z) / gap) * dt * Math.min(9, gap * 2.6);
    pet.rotation.y = Math.atan2(place.x - petPlace.x, place.z - petPlace.z);
  }
  const offset = current.root.position.x;
  avatar.position.set(offset + place.x, FLOOR + 0.06, DEPTH / 2 + place.z);
  pet.position.set(offset + petPlace.x, FLOOR + 0.06 + (gap > 1.7 || dancing > 0 ? Math.abs(Math.sin(time * 9)) * 0.35 : 0), DEPTH / 2 + petPlace.z);
  return moving;
}
const eye = new THREE.Vector3(), aim = new THREE.Vector3(), wantedEye = new THREE.Vector3(), wantedAim = new THREE.Vector3();
let started = false, elapsed = 0;
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  dancing = Math.max(0, dancing - dt); shake = Math.max(0, shake - dt);
  if (!calm) ticks.forEach((tick) => tick(elapsed));
  toys.forEach((toy, i) => {
    toy.open = calm ? toy.wanted : THREE.MathUtils.clamp(toy.open + Math.sign(toy.wanted - toy.open) * dt * 0.9, 0, 1);
    const fall = Math.min(1, toy.open / 0.65);
    toy.hinge.rotation.x = (fall * fall * (3 - 2 * fall) * Math.PI) / 2;
    const rise = Math.max(0, (toy.open - 0.6) / 0.4);
    toy.inside.visible = rise > 0;
    toy.inside.scale.y = Math.max(0.001, 1 + 2.2 * (rise - 1) ** 3 + 1.2 * (rise - 1) ** 2);
    toy.root.rotation.z = i === selected && shake > 0 ? Math.sin(shake * 50) * 0.03 : 0;
  });
  const inWorld = mode === 'world' && current.open > 0.9;
  avatar.visible = inWorld || mode === 'creator';
  pet.visible = inWorld;
  let moving = false;
  if (inWorld) moving = walk(dt, elapsed);
  if (mode === 'creator') { avatar.position.set(-160, 0.58, 0); avatar.rotation.y = calm ? 0 : Math.sin(elapsed * 0.7) * 0.5; }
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
    const x = current.root.position.x + (narrow ? THREE.MathUtils.clamp(place.x, -3, 3) : 0);
    wantedAim.set(x, narrow ? 2.6 : 3.1, DEPTH / 2 + 3.6);
    wantedEye.set(0, 0.62, 1).normalize().multiplyScalar(fit(narrow ? 5.6 : 9.6, 8.2)).add(wantedAim);
  } else if (mode === 'creator') {
    wantedAim.set(-160 + (narrow ? 0 : 1.6), narrow ? 0.4 : 2, 0);
    wantedEye.set(0, 0.16, 1).normalize().multiplyScalar(fit(narrow ? 1.9 : 3.4, narrow ? 4 : 2.6)).add(wantedAim);
  } else {
    wantedAim.set(selected * GAP, narrow ? 6 : 6.6, 0);
    wantedEye.set(0, 0.3, 1).normalize().multiplyScalar(fit(narrow ? 10.5 : 17, 11.5)).add(wantedAim);
  }
  const far = Math.abs(wantedAim.x - aim.x) > 90;
  const ease = !started || calm || far ? 1 : 1 - Math.exp(-dt * 4);
  started = true;
  eye.lerp(wantedEye, ease); aim.lerp(wantedAim, ease);
  camera.position.copy(eye); camera.lookAt(aim);
  sun.target.position.set(aim.x, 0, 4); sun.position.set(aim.x - 14, 34, 28);
  skyColor.set(mode === 'world' ? current.sky : mode === 'creator' ? '#cdeae6' : '#bfe6ee');
  scene.background.lerp(skyColor, ease);
  const dark = mode === 'world' && current.dark;
  hemisphere.intensity += ((dark ? 1.1 : 1.7) - hemisphere.intensity) * ease;
  sun.intensity += ((dark ? 0.7 : 1.9) - sun.intensity) * ease;
  discoLights.forEach((light) => (light.intensity = dark && current.open > 0.9 ? 16 : 0));
  renderer.render(scene, camera);
}
rebuildAvatar();
setStyle('plastica');
markViews();
showShelf();
renderer.setAnimationLoop(frame);

window.mockup = { renderer, scene, camera, frame, toys, place, use };
