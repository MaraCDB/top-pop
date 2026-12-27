import {
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  WebGLRenderer,
  type Camera,
  type Material,
  type Object3D,
  type Scene,
} from 'three';
import { toonGradient } from './palette';

export interface Stage {
  prepare(scene: Scene, camera: Camera): Promise<void>;
  draw(scene: Scene, camera: Camera): void;
  refreshShadows(): void;
  resize(width: number, height: number, pixelRatio: number): void;
  readonly cost: { calls: number; triangles: number };
  dispose(): void;
}

/**
 * Opens the graphics of a canvas; it throws when the device has no WebGL. Shadows are computed only after `refreshShadows`.
 */
export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  return {
    async prepare(scene, camera) {
      await renderer.compileAsync(scene, camera);
      const culled: Object3D[] = [];
      scene.traverse((node) => {
        if (node.frustumCulled) culled.push(node);
      });
      for (const node of culled) node.frustumCulled = false;
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      for (const node of culled) node.frustumCulled = true;
    },
    draw: (scene, camera) => renderer.render(scene, camera),
    refreshShadows() {
      renderer.shadowMap.needsUpdate = true;
    },
    resize(width, height, pixelRatio) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
    },
    get cost() {
      const { calls, triangles } = renderer.info.render;
      return { calls, triangles };
    },
    dispose() {
      toonGradient.dispose();
      renderer.dispose();
    },
  };
}

/**
 * Frees a material and its textures.
 */
export function disposeMaterial(material: Material): void {
  if ('map' in material) (material as MeshBasicMaterial).map?.dispose();
  if ('emissiveMap' in material) (material as unknown as { emissiveMap: MeshBasicMaterial['map'] }).emissiveMap?.dispose();
  material.dispose();
}

/**
 * Takes everything out of a scene and frees its geometries, materials, textures and shadow maps.
 */
export function emptyScene(scene: Scene): void {
  scene.traverse((node) => {
    if (node instanceof Mesh) {
      node.geometry.dispose();
      disposeMaterial(node.material);
    }
    if (node instanceof DirectionalLight) node.dispose();
  });
  scene.clear();
}
