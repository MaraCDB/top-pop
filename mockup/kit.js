import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { query } from './fps.js';

/* ---------- cartoon materials ---------- */
const toonSteps = new THREE.DataTexture(new Uint8Array([135, 205, 255]), 3, 1, THREE.RedFormat);
toonSteps.needsUpdate = true;
export const outlineWidth = { value: 0.06 };
function createOutlineMaterial(clippingPlanes = null) {
  const result = new THREE.MeshBasicMaterial({ color: '#23264d', side: THREE.BackSide, clippingPlanes });
  result.onBeforeCompile = (shader) => {
    shader.uniforms.outlineWidth = outlineWidth;
    shader.vertexShader = `uniform float outlineWidth;\n${shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * outlineWidth;')}`;
  };
  return result;
}
const outlineMaterial = createOutlineMaterial();
const outlined = query.get('outlines') !== 'off';
const bakedMaterial = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps });
const materials = new Map();
export function material(color, glow = 0) {
  const key = `${color}|${glow}`;
  if (!materials.has(key)) materials.set(key, new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: glow, gradientMap: toonSteps }));
  return materials.get(key);
}
const outlineGeometries = new WeakMap();
function outlineGeometry(geometry) {
  if (!outlineGeometries.has(geometry)) {
    let copy = geometry.clone();
    for (const name of Object.keys(copy.attributes)) if (name !== 'position') copy.deleteAttribute(name);
    copy = mergeVertices(copy, 0.001);
    copy.computeVertexNormals();
    outlineGeometries.set(geometry, copy);
  }
  return outlineGeometries.get(geometry);
}

/* ---------- modelling helpers ---------- */
export const ticks = [];
export const group = (parent, x = 0, y = 0, z = 0) => {
  const node = new THREE.Group();
  node.position.set(x, y, z);
  parent?.add(node);
  return node;
};
export function part(geometry, color, position = [0, 0, 0], parent, options = {}) {
  const node = new THREE.Mesh(geometry, material(color, options.glow));
  node.userData = { color, glow: options.glow ?? 0, flat: options.flat };
  node.position.set(...position);
  if (options.rotation) node.rotation.set(...options.rotation);
  if (options.scale) node.scale.set(...options.scale);
  node.castShadow = !options.flat;
  node.receiveShadow = true;
  if (!options.flat && outlined) node.add(new THREE.Mesh(outlineGeometry(geometry), outlineMaterial));
  parent?.add(node);
  return node;
}
export const box = (w, h, d, r = 0.15) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r) => new THREE.SphereGeometry(r, 24, 18);
export const blob = (r) => new THREE.IcosahedronGeometry(r, 3);
export const tube = (top, bottom, h, sides = 28) => new THREE.CylinderGeometry(top, bottom, h, sides);
export const ring = (r, thickness, arc = Math.PI * 2) => new THREE.TorusGeometry(r, thickness, 10, 36, arc);
export function roundedShape(w, h, r) {
  const shape = new THREE.Shape(), x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y).lineTo(x + w - r, y);
  shape.absarc(x + w - r, y + r, r, -Math.PI / 2, 0).lineTo(x + w, y + h - r);
  shape.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2).lineTo(x + r, y + h);
  shape.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI).lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return shape;
}
export function extrude(shape, depth, bevel = Math.min(0.16, depth * 0.3)) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
  return geometry.translate(0, 0, -(depth - bevel * 2) / 2);
}
export const slab = (w, h, d, r) => extrude(roundedShape(w, h, r), d);
export function star(radius, depth, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? radius * 0.52 : radius, a = (i / points) * Math.PI + Math.PI / 2;
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return extrude(shape, depth);
}

/** Excludes a node and its children from `bake`, so that they can still move on their own. */
export function live(node) {
  node.userData.live = true;
  return node;
}

/** Merges the still parts under `root` into one coloured mesh plus one outline mesh. */
export function bake(root, clippingPlanes = null) {
  root.updateWorldMatrix(true, true);
  const toRoot = root.matrixWorld.clone().invert();
  const parts = [];
  const collect = (node) => {
    if (node !== root && node.userData.live) return;
    if (node.userData.color && !node.userData.glow) parts.push(node);
    node.children.forEach(collect);
  };
  collect(root);
  if (!parts.length) return;
  const solids = [], outlines = [];
  for (const node of parts) {
    const matrix = toRoot.clone().multiply(node.matrixWorld);
    const solid = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    for (const name of Object.keys(solid.attributes)) if (!['position', 'normal', 'color'].includes(name)) solid.deleteAttribute(name);
    if (!solid.attributes.color) {
      const { r, g, b } = new THREE.Color(node.userData.color);
      const colors = new Float32Array(solid.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
      solid.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    solids.push(solid.applyMatrix4(matrix));
    if (!node.userData.flat && outlined) outlines.push(outlineGeometry(node.geometry).clone().applyMatrix4(matrix));
    node.removeFromParent();
  }
  const clipped = clippingPlanes && new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps, clippingPlanes, clipShadows: true });
  const mesh = new THREE.Mesh(mergeGeometries(solids), clipped ?? bakedMaterial);
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  if (outlines.length) root.add(new THREE.Mesh(mergeGeometries(outlines), clipped ? createOutlineMaterial(clippingPlanes) : outlineMaterial));
}

/* ---------- painted signs ---------- */
const signPainters = [];
document.fonts.load('64px "Bagel Fat One"').then(() => signPainters.forEach((paint) => paint()), () => {});
export function sign(parent, text, width, height, position, { board = '#ffffff', ink = '#23264d', tilt = -0.35 } = {}) {
  const holder = group(parent, ...position);
  holder.rotation.x = tilt;
  part(box(width, height, 0.3, 0.14), board, [0, 0, 0], holder);
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: Math.round((512 * height) / width) });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const paint = () => {
    const context = canvas.getContext('2d');
    context.fillStyle = board;
    context.fillRect(0, 0, canvas.width, canvas.height);
    let size = canvas.height * 0.74;
    const font = () => (context.font = `${size}px "Bagel Fat One", sans-serif`);
    font();
    size = Math.min(size, (size * canvas.width * 0.92) / context.measureText(text).width);
    font();
    Object.assign(context, { fillStyle: ink, textAlign: 'center', textBaseline: 'middle' });
    context.fillText(text, canvas.width / 2, canvas.height * 0.53);
    texture.needsUpdate = true;
  };
  paint();
  signPainters.push(paint);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.35, height - 0.3), new THREE.MeshBasicMaterial({ map: texture }));
  face.position.z = 0.17;
  holder.add(face);
}
