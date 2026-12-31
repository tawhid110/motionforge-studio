import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { evaluateKeyframes, evaluateObjectAtTime, interpolateRange } from '../animation/interpolation';
import { dbGetAssetBlob } from '../storage/indexedDb';
import type { Model3DSceneObject, Scene } from '../types/project';
import {
  buildProceduralBrain,
  buildProceduralAtom,
  buildProceduralDnaHelix,
  buildProceduralEyeball,
  buildProceduralSculpture,
  buildProceduralSolarSystem,
} from './proceduralModels';
import { createStudioBackdrop, createStudioLighting } from './studioEnvironment';
import type { SceneRenderer } from './types';

function detectSoftwareWebGL(): boolean {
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

interface LoadedModelEntry {
  objectId: string;
  cacheKey: string;
  root: THREE.Group;
  mixer?: THREE.AnimationMixer;
  clips?: THREE.AnimationClip[];
}

export class ThreeSceneRenderer implements SceneRenderer {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private perspectiveCam = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 200);
  private orthoCam = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.1, 200);
  private activeCamera: THREE.Camera = this.perspectiveCam;
  private envTexture: THREE.Texture | null = null;
  private lightsGroup = new THREE.Group();
  private objectsGroup = new THREE.Group();
  private studioBackdrop = createStudioBackdrop();
  private loadedModels = new Map<string, LoadedModelEntry>();
  private loadingPromises = new Map<string, Promise<void>>();
  private isSoftwareGl = false;
  private width = 640;
  private height = 360;
  private orbitOffset = { yaw: 0, pitch: 0, zoomDelta: 0 };
  private disposed = false;

  initialize(width: number, height: number): void {
    if (this.renderer) return;
    this.width = Math.max(2, Math.round(width));
    this.height = Math.max(2, Math.round(height));
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.setClearColor(0x000000, 0);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    this.scene.add(this.studioBackdrop);
    this.scene.add(this.lightsGroup);
    this.scene.add(this.objectsGroup);
    this.updateCameraProjection();
  }

  getIsSoftwareGl(): boolean {
    return this.isSoftwareGl;
  }

  setManualOrbitOffset(yaw: number, pitch: number, zoomDelta: number): void {
    this.orbitOffset = { yaw, pitch, zoomDelta };
  }

  resetManualOrbit(): void {
    this.orbitOffset = { yaw: 0, pitch: 0, zoomDelta: 0 };
  }

  resize(width: number, height: number): void {
    const w = Math.max(2, Math.round(width));
    const h = Math.max(2, Math.round(height));
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    if (this.renderer) {
      this.renderer.setSize(w, h, false);
    }
    this.updateCameraProjection();
  }

  private updateCameraProjection(): void {
    const aspect = this.width / Math.max(1, this.height);
    this.perspectiveCam.aspect = aspect;
    this.perspectiveCam.updateProjectionMatrix();

    const frustumSize = 5.5;
    this.orthoCam.left = (-frustumSize * aspect) / 2;
    this.orthoCam.right = (frustumSize * aspect) / 2;
    this.orthoCam.top = frustumSize / 2;
    this.orthoCam.bottom = -frustumSize / 2;
    this.orthoCam.updateProjectionMatrix();
  }

  async loadScene(sceneData: Scene): Promise<void> {
    if (this.disposed) return;

    const modelObjects = sceneData.objects.filter(
      (o): o is Model3DSceneObject => o.kind === 'model3d',
    );
    this.studioBackdrop.visible = modelObjects.length > 0;

    // Sync lights
    while (this.lightsGroup.children.length > 0) {
      this.lightsGroup.remove(this.lightsGroup.children[0]);
    }
    for (const l of sceneData.lights) {
      if (!l.enabled) continue;
      let light: THREE.Light;
      if (l.type === 'ambient') {
        light = new THREE.AmbientLight(l.color, l.intensity);
      } else if (l.type === 'hemisphere') {
        light = new THREE.HemisphereLight(l.color, l.groundColor || '#1e293b', l.intensity);
      } else if (l.type === 'point') {
        light = new THREE.PointLight(l.color, l.intensity, 40, 1.5);
        light.position.set(...l.position);
      } else if (l.type === 'spot') {
        light = new THREE.SpotLight(l.color, l.intensity, 40, Math.PI / 5, 0.45, 1.5);
        light.position.set(...l.position);
      } else {
        const dir = new THREE.DirectionalLight(l.color, l.intensity);
        dir.position.set(...l.position);
        if (!this.isSoftwareGl) {
          dir.castShadow = true;
          dir.shadow.bias = -0.0005;
          dir.shadow.normalBias = 0.02;
        }
        light = dir;
      }
      this.lightsGroup.add(light);
    }
    if (modelObjects.length > 0) {
      this.lightsGroup.add(createStudioLighting());
    }

    const activeIds = new Set(modelObjects.map((m) => m.id));

    // Dispose models no longer present in this scene
    for (const [id, entry] of this.loadedModels.entries()) {
      if (!activeIds.has(id)) {
        this.disposeGroup(entry.root);
        this.objectsGroup.remove(entry.root);
        this.loadedModels.delete(id);
      }
    }

    // Ensure all scene 3D models are built/loaded
    await Promise.all(modelObjects.map((obj) => this.ensureModelLoaded(obj)));
  }

  private async ensureModelLoaded(obj: Model3DSceneObject): Promise<void> {
    const cacheKey = `${obj.modelKind}:${obj.assetId ?? 'builtin'}:${obj.color}`;
    const existing = this.loadedModels.get(obj.id);
    if (existing && existing.cacheKey === cacheKey) {
      return;
    }

    if (existing) {
      this.disposeGroup(existing.root);
      this.objectsGroup.remove(existing.root);
      this.loadedModels.delete(obj.id);
    }

    const pendingKey = `${obj.id}:${cacheKey}`;
    if (this.loadingPromises.has(pendingKey)) {
      await this.loadingPromises.get(pendingKey);
      return;
    }

    const loadTask = (async () => {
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
              const normalized = this.normalizeImportedModel(gltf.scene);
              root.add(normalized);
              if (gltf.animations && gltf.animations.length > 0) {
                mixer = new THREE.AnimationMixer(normalized);
                clips = gltf.animations;
                clips.forEach((c) => mixer!.clipAction(c).play());
              }
            } else {
              const text = await blob.text();
              const loader = new OBJLoader();
              const parsed = loader.parse(text);
              root = new THREE.Group();
              root.add(this.normalizeImportedModel(parsed));
            }
          } catch (err) {
            console.error('[threeSceneRenderer:ensureModelLoaded] Failed to parse 3D model:', err);
            root = buildProceduralSculpture(obj.color);
          }
        } else {
          root = buildProceduralSculpture(obj.color);
        }
      } else if (obj.modelKind === 'procedural_eyeball') {
        root = buildProceduralEyeball(this.isSoftwareGl, obj.color);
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

      if (this.disposed) {
        this.disposeGroup(root);
        return;
      }

      this.objectsGroup.add(root);
      this.loadedModels.set(obj.id, { objectId: obj.id, cacheKey, root, mixer, clips });
    })();

    this.loadingPromises.set(pendingKey, loadTask);
    try {
      await loadTask;
    } finally {
      this.loadingPromises.delete(pendingKey);
    }
  }

  private normalizeImportedModel(model: THREE.Object3D): THREE.Object3D {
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

  updateFrame(localTimeSec: number, sceneData: Scene): void {
    const camCfg = sceneData.camera;
    const progress = sceneData.duration > 0 ? Math.max(0, Math.min(1, localTimeSec / sceneData.duration)) : 0;

    let cx = evaluateKeyframes(camCfg.keyframes, 'cameraX', localTimeSec, camCfg.position[0]);
    let cy = evaluateKeyframes(camCfg.keyframes, 'cameraY', localTimeSec, camCfg.position[1]);
    let cz = evaluateKeyframes(camCfg.keyframes, 'cameraZ', localTimeSec, camCfg.position[2]);
    const fov = evaluateKeyframes(camCfg.keyframes, 'cameraFov', localTimeSec, camCfg.fov);

    // Deterministic scripted camera choreography
    const baseRadius = Math.hypot(cx - camCfg.target[0], cz - camCfg.target[2]) || 4.8;
    const baseAngle = Math.atan2(cx - camCfg.target[0], cz - camCfg.target[2]);

    switch (camCfg.movement) {
      case 'slow_push_in':
        cz = interpolateRange(progress, [0, 1], [cz * 1.15, cz * 0.82], 'ease_in_out');
        break;
      case 'orbit_360': {
        const ang = baseAngle + progress * Math.PI * 1.35;
        cx = camCfg.target[0] + Math.sin(ang) * baseRadius;
        cz = camCfg.target[2] + Math.cos(ang) * baseRadius;
        break;
      }
      case 'pan_left_to_right':
        cx = interpolateRange(progress, [0, 1], [cx - 1.3, cx + 1.3], 'ease_in_out');
        break;
      case 'top_down_tilt':
        cy = interpolateRange(progress, [0, 1], [cy * 0.72, cy * 1.18], 'ease_in_out');
        break;
      default:
        break;
    }

    // Apply user interactive viewport orbit drag offset
    if (this.orbitOffset.yaw !== 0 || this.orbitOffset.pitch !== 0 || this.orbitOffset.zoomDelta !== 0) {
      const r = Math.max(1.8, Math.hypot(cx, cy, cz) + this.orbitOffset.zoomDelta);
      const yaw = Math.atan2(cx, cz) + this.orbitOffset.yaw;
      const pitch = Math.max(-1.2, Math.min(1.2, Math.asin(Math.max(-1, Math.min(1, cy / r))) + this.orbitOffset.pitch));
      cx = r * Math.cos(pitch) * Math.sin(yaw);
      cy = r * Math.sin(pitch);
      cz = r * Math.cos(pitch) * Math.cos(yaw);
    }

    if (camCfg.type === 'orthographic') {
      this.orthoCam.position.set(cx, cy, cz);
      this.orthoCam.lookAt(...camCfg.target);
      this.activeCamera = this.orthoCam;
    } else {
      if (Math.abs(this.perspectiveCam.fov - fov) > 0.05) {
        this.perspectiveCam.fov = fov;
        this.perspectiveCam.updateProjectionMatrix();
      }
      this.perspectiveCam.position.set(cx, cy, cz);
      this.perspectiveCam.lookAt(...camCfg.target);
      this.activeCamera = this.perspectiveCam;
    }

    // Deterministic object transforms + material controls + AnimationMixer
    for (const obj of sceneData.objects) {
      if (obj.kind !== 'model3d') continue;
      const entry = this.loadedModels.get(obj.id);
      if (!entry) continue;

      const isActive = obj.visible && localTimeSec >= obj.start && localTimeSec <= obj.start + obj.duration;
      entry.root.visible = isActive;
      if (!isActive) continue;

      const clipTime = Math.max(0, localTimeSec - obj.start);
      const tf = evaluateObjectAtTime(obj, localTimeSec);

      entry.root.position.set(tf.x, tf.y, tf.z);
      entry.root.rotation.set(
        THREE.MathUtils.degToRad(tf.rotationX),
        THREE.MathUtils.degToRad(tf.rotationY + clipTime * obj.autoRotateSpeed),
        THREE.MathUtils.degToRad(tf.rotationZ),
      );
      entry.root.scale.set(tf.scaleX, tf.scaleY, tf.scaleZ);

      // Update procedural animations deterministically from clipTime
      const updater = entry.root.userData.updateProcedural as
        | ((time: number, param?: number) => void)
        | undefined;
      if (updater) {
        updater(clipTime, obj.customParam);
      }

      // Deterministic GLTF AnimationMixer scrub
      if (entry.mixer) {
        entry.mixer.setTime(clipTime);
      }

      // Apply opacity & wireframe overrides safely
      entry.root.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.wireframe = Boolean(obj.wireframe);
              if (obj.modelKind === 'imported_glb' || obj.modelKind === 'imported_obj') {
                mat.roughness = obj.roughness;
                mat.metalness = obj.metalness;
                if (tf.opacity < 0.99) {
                  mat.transparent = true;
                  mat.opacity = tf.opacity;
                }
              }
            }
          }
        }
      });
    }
  }

  renderFrame(): HTMLCanvasElement | null {
    if (!this.renderer || this.disposed) return null;
    this.renderer.render(this.scene, this.activeCamera);
    return this.renderer.domElement;
  }

  private disposeGroup(group: THREE.Object3D): void {
    group.traverse((child) => {
      if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.Points) {
        child.geometry?.dispose();
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of mats) {
          if (mat) {
            const std = mat as THREE.MeshStandardMaterial;
            std.map?.dispose();
            mat.dispose();
          }
        }
      }
    });
  }

  dispose(): void {
    this.disposed = true;
    for (const entry of this.loadedModels.values()) {
      this.disposeGroup(entry.root);
    }
    this.loadedModels.clear();
    this.disposeGroup(this.studioBackdrop);
    this.envTexture?.dispose();
    this.renderer?.dispose();
    this.renderer = null;
  }
}
