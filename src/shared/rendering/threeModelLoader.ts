import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { dbGetAssetBlob } from '../storage/indexedDb';
import type { Model3DSceneObject } from '../types/project';
import {
  buildProceduralAtom,
  buildProceduralBrain,
  buildProceduralDnaHelix,
  buildProceduralEyeball,
  buildProceduralSculpture,
  buildProceduralSolarSystem,
} from './proceduralModels';

export interface BuiltSceneModel {
  root: THREE.Group;
  mixer?: THREE.AnimationMixer;
  clips?: THREE.AnimationClip[];
}

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export async function buildSceneModel(
  obj: Model3DSceneObject,
  isSoftwareGl: boolean,
): Promise<BuiltSceneModel> {
  let root: THREE.Group;
  let mixer: THREE.AnimationMixer | undefined;
  let clips: THREE.AnimationClip[] | undefined;

  if ((obj.modelKind === 'imported_glb' || obj.modelKind === 'imported_obj') && obj.assetId) {
    const blob = await dbGetAssetBlob(obj.assetId);
    if (blob) {
      try {
        if (obj.modelKind === 'imported_glb') {
          const buffer = await blob.arrayBuffer();
          const loader = new GLTFLoader();
          const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>(
            (resolve, reject) => {
              loader.parse(buffer, '', resolve, reject);
            },
          );
          root = new THREE.Group();
          const normalized = normalizeImportedModel(gltf.scene);
          root.add(normalized);
          if (gltf.animations && gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(normalized);
            clips = gltf.animations;
            clips.forEach((clip) => mixer!.clipAction(clip).play());
          }
        } else {
          const text = await blob.text();
          const loader = new OBJLoader();
          const parsed = loader.parse(text);
          root = new THREE.Group();
          root.add(normalizeImportedModel(parsed));
        }
      } catch (err) {
        console.error('[threeSceneRenderer:ensureModelLoaded] Failed to parse 3D model:', err);
        root = buildProceduralSculpture(obj.color);
      }
    } else {
      root = buildProceduralSculpture(obj.color);
    }
  } else if (obj.modelKind === 'procedural_eyeball') {
    root = buildProceduralEyeball(isSoftwareGl, obj.color);
  } else if (obj.modelKind === 'procedural_solar_system') {
    root = buildProceduralSolarSystem();
  } else if (obj.modelKind === 'procedural_brain') {
    root = buildProceduralBrain(obj.color);
  } else if (obj.modelKind === 'procedural_dna_helix') {
    root = buildProceduralDnaHelix();
  } else if (obj.modelKind === 'procedural_atom') {
    root = buildProceduralAtom();
  } else {
    root = buildProceduralSculpture(obj.color);
  }

  return { root, mixer, clips };
}

function normalizeImportedModel(model: THREE.Object3D): THREE.Object3D {
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scaleFactor = 2.2 / maxDim;
  model.position.sub(center);
  model.scale.multiplyScalar(scaleFactor);
  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      if (!mesh.material) {
        mesh.material = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45, metalness: 0.15 });
      }
    }
  });
  return model;
}
