import { interpolateRange } from '../animation/interpolation';
import { resolveSceneAtTime } from './sceneTimeline';
import type { Project, Scene } from '../types/project';
import { Canvas2DRenderer } from './canvas2DRenderer';
import { ThreeSceneRenderer } from './threeSceneRenderer';
export { detectSupportedExportFormats } from './exportFormats';
export type { SupportedExportFormat } from './exportFormats';
export { resolveSceneAtTime } from './sceneTimeline';
export type { ActiveSceneSlice } from './sceneTimeline';

export function isPure2DScene(scene: Scene): boolean {
  return !scene.objects.some((object) => object.kind === 'model3d');
}

/**
 * Project-level Rendering Orchestrator.
 * Drives both interactive live preview AND real downloadable video export through the exact same
 * deterministic 2D + 3D + Transition + Caption pipeline.
 */
export class ProjectCompositor {
  private renderer2d = new Canvas2DRenderer();
  private renderer3d: ThreeSceneRenderer | null = null;
  private bufferCanvas: HTMLCanvasElement;
  private bufferCtx: CanvasRenderingContext2D;
  private prevBufferCanvas: HTMLCanvasElement;
  private prevBufferCtx: CanvasRenderingContext2D;
  private lastLoadedSceneId: string | null = null;
  private lastLoadedSceneSig = '';

  constructor() {
    this.bufferCanvas = document.createElement('canvas');
    this.bufferCtx = this.bufferCanvas.getContext('2d')!;
    this.prevBufferCanvas = document.createElement('canvas');
    this.prevBufferCtx = this.prevBufferCanvas.getContext('2d')!;
  }

  private ensureThree(w: number, h: number): ThreeSceneRenderer {
    if (!this.renderer3d) {
      this.renderer3d = new ThreeSceneRenderer();
      this.renderer3d.initialize(w, h);
    } else {
      this.renderer3d.resize(w, h);
    }
    return this.renderer3d;
  }

  getThreeRenderer(): ThreeSceneRenderer | null {
    return this.renderer3d;
  }

  private sceneNeeds3D(scene: Scene): boolean {
    return !isPure2DScene(scene) && scene.objects.some((object) => object.kind === 'model3d' && object.visible);
  }

  async renderProjectFrame(
    targetCanvas: HTMLCanvasElement,
    project: Project,
    globalTimeSec: number,
    options: {
      selectedObjectId?: string | null;
      showSelectionBox?: boolean;
      burnInCaptions?: boolean;
      singleSceneId?: string | null;
    } = {},
  ): Promise<void> {
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;

    const w = targetCanvas.width;
    const h = targetCanvas.height;
    if (this.bufferCanvas.width !== w || this.bufferCanvas.height !== h) {
      this.bufferCanvas.width = w;
      this.bufferCanvas.height = h;
      this.prevBufferCanvas.width = w;
      this.prevBufferCanvas.height = h;
    }

    let slice = resolveSceneAtTime(project, globalTimeSec);
    if (options.singleSceneId) {
      const target = project.scenes.find((s) => s.id === options.singleSceneId);
      if (target) {
        slice = {
          scene: target,
          sceneIndex: project.scenes.indexOf(target),
          sceneStartGlobal: 0,
          localTime: Math.max(0, Math.min(target.duration, globalTimeSec)),
          prevScene: null,
          transitionProgress: 1,
        };
      }
    }

    if (!slice) {
      ctx.fillStyle = '#0E1512';
      ctx.fillRect(0, 0, w, h);
      return;
    }

    const hiddenTracks = new Set(project.tracks.filter((t) => t.hidden).map((t) => t.id));
    const { scene, prevScene, localTime, transitionProgress } = slice;
    const shouldBurnCaptions = options.burnInCaptions ?? project.captionStyle.enabled;
    const captionSafeBottomY = shouldBurnCaptions
      ? this.renderer2d.computeCaptionSafeBottomY(
          this.bufferCtx,
          project.captions,
          project.captionStyle,
          globalTimeSec,
          w,
          h,
        )
      : undefined;

    await this.renderSingleSceneToCtx(
      this.bufferCtx,
      scene,
      localTime,
      w,
      h,
      hiddenTracks,
      options.selectedObjectId,
      options.showSelectionBox,
      captionSafeBottomY,
    );

    // Apply scene transition into targetCanvas
    ctx.save();
    ctx.fillStyle = '#0A100D';
    ctx.fillRect(0, 0, w, h);

    const t = interpolateRange(transitionProgress, [0, 1], [0, 1], 'ease_in_out');
    const transType = scene.transitionIn.type;

    if (transitionProgress < 1 && transType !== 'cut') {
      if (prevScene) {
        await this.renderSingleSceneToCtx(
          this.prevBufferCtx,
          prevScene,
          Math.max(0, prevScene.duration - 0.05),
          w,
          h,
          hiddenTracks,
          null,
          false,
          captionSafeBottomY,
        );
        ctx.drawImage(this.prevBufferCanvas, 0, 0);
      }

      if (transType === 'fade' || transType === 'cross_dissolve') {
        ctx.globalAlpha = t;
        ctx.drawImage(this.bufferCanvas, 0, 0);
      } else if (transType === 'slide_left') {
        const offsetX = (1 - t) * w;
        ctx.drawImage(this.bufferCanvas, offsetX, 0);
      } else if (transType === 'slide_right') {
        const offsetX = -(1 - t) * w;
        ctx.drawImage(this.bufferCanvas, offsetX, 0);
      } else if (transType === 'zoom') {
        const s = 0.85 + t * 0.15;
        ctx.globalAlpha = t;
        ctx.translate(w / 2, h / 2);
        ctx.scale(s, s);
        ctx.drawImage(this.bufferCanvas, -w / 2, -h / 2);
      } else if (transType === 'wipe') {
        ctx.beginPath();
        ctx.rect(0, 0, w * t, h);
        ctx.clip();
        ctx.drawImage(this.bufferCanvas, 0, 0);
      } else {
        ctx.drawImage(this.bufferCanvas, 0, 0);
      }
    } else {
      ctx.drawImage(this.bufferCanvas, 0, 0);
    }
    ctx.restore();

    // Captions overlay
    if (shouldBurnCaptions) {
      this.renderer2d.renderCaptionOverlay(ctx, project.captions, project.captionStyle, globalTimeSec, w, h);
    }
  }

  private async renderSingleSceneToCtx(
    ctx: CanvasRenderingContext2D,
    scene: Scene,
    localTime: number,
    w: number,
    h: number,
    hiddenTracks: Set<string>,
    selectedObjectId?: string | null,
    showSelectionBox = false,
    captionSafeBottomY?: number,
  ): Promise<void> {
    this.renderer2d.renderSceneBackground(ctx, scene, w, h, localTime);

    if (this.sceneNeeds3D(scene) && !hiddenTracks.has('track_3d')) {
      const three = this.ensureThree(w, h);
      const sceneSig = `${scene.id}:${scene.lights.map((l) => `${l.id}${l.enabled}${l.color}${l.intensity}`).join('|')}:${scene.objects
        .filter((o) => o.kind === 'model3d')
        .map((o) => `${o.id}${o.color}${o.kind === 'model3d' ? o.modelKind + (o.assetId ?? '') : ''}`)
        .join('|')}`;

      if (this.lastLoadedSceneId !== scene.id || this.lastLoadedSceneSig !== sceneSig) {
        await three.loadScene(scene);
        this.lastLoadedSceneId = scene.id;
        this.lastLoadedSceneSig = sceneSig;
      }
      three.updateFrame(localTime, scene);
      const webglCanvas = three.renderFrame();
      if (webglCanvas) {
        ctx.drawImage(webglCanvas, 0, 0, w, h);
      }
    }

    await this.renderer2d.preloadSceneMedia(scene);
    this.renderer2d.renderSceneObjects(
      ctx,
      scene,
      localTime,
      w,
      h,
      hiddenTracks,
      selectedObjectId,
      showSelectionBox,
      captionSafeBottomY,
    );
  }

  dispose(): void {
    this.renderer2d.dispose();
    this.renderer3d?.dispose();
    this.renderer3d = null;
  }
}

export { exportProjectToVideo } from './videoExport';
export type { ExportVideoParams, ExportVideoResult } from './videoExport';
