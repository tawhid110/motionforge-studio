import { interpolateRange } from '../animation/interpolation';
import { StudioAudioPlayback } from '../audio/audioEngine';
import type { Project, Scene } from '../types/project';
import { Canvas2DRenderer } from './canvas2DRenderer';
import { ThreeSceneRenderer } from './threeSceneRenderer';

export interface ActiveSceneSlice {
  scene: Scene;
  sceneIndex: number;
  sceneStartGlobal: number;
  localTime: number;
  prevScene: Scene | null;
  transitionProgress: number; // 0..1 during transitionIn, 1 otherwise
}

export function resolveSceneAtTime(project: Project, globalTimeSec: number): ActiveSceneSlice | null {
  if (project.scenes.length === 0) return null;
  const clamped = Math.max(0, globalTimeSec);
  let cursor = 0;

  for (let i = 0; i < project.scenes.length; i++) {
    const scene = project.scenes[i];
    const end = cursor + scene.duration;
    if (clamped < end || i === project.scenes.length - 1) {
      const localTime = Math.max(0, Math.min(scene.duration, clamped - cursor));
      const transDur = Math.max(0, Math.min(scene.transitionIn.duration, scene.duration * 0.45));
      const transitionProgress =
        i === 0 || scene.transitionIn.type === 'cut' || transDur <= 0.01
          ? 1
          : Math.min(1, localTime / transDur);

      return {
        scene,
        sceneIndex: i,
        sceneStartGlobal: cursor,
        localTime,
        prevScene: i > 0 ? project.scenes[i - 1] : null,
        transitionProgress,
      };
    }
    cursor = end;
  }
  return null;
}

export interface SupportedExportFormat {
  mimeType: string;
  extension: 'webm' | 'mp4';
  label: string;
}

/**
 * Queries real browser MediaRecorder codec support. Never advertises unsupported formats.
 */
export function detectSupportedExportFormats(): SupportedExportFormat[] {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return [];
  }
  const candidates: SupportedExportFormat[] = [
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm', label: 'WebM (VP9 + Opus)' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm', label: 'WebM (VP8 + Opus)' },
    { mimeType: 'video/webm', extension: 'webm', label: 'WebM (Browser Default)' },
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4', label: 'MP4 (H.264 + AAC)' },
    { mimeType: 'video/mp4', extension: 'mp4', label: 'MP4 (Browser Native)' },
  ];
  return candidates.filter((c) => {
    try {
      return MediaRecorder.isTypeSupported(c.mimeType);
    } catch {
      return false;
    }
  });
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
    return (
      scene.engine === 'threejs' ||
      scene.engine === 'mixed' ||
      scene.objects.some((o) => o.kind === 'model3d' && o.visible)
    );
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
      ctx.fillStyle = '#0e1014';
      ctx.fillRect(0, 0, w, h);
      return;
    }

    const hiddenTracks = new Set(project.tracks.filter((t) => t.hidden).map((t) => t.id));
    const { scene, prevScene, localTime, transitionProgress } = slice;

    await this.renderSingleSceneToCtx(
      this.bufferCtx,
      scene,
      localTime,
      w,
      h,
      hiddenTracks,
      options.selectedObjectId,
      options.showSelectionBox,
    );

    // Apply scene transition into targetCanvas
    ctx.save();
    ctx.fillStyle = '#0a0c10';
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
    const shouldBurnCaptions = options.burnInCaptions ?? project.captionStyle.enabled;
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
  ): Promise<void> {
    this.renderer2d.renderSceneBackground(ctx, scene, w, h);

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
    );
  }

  dispose(): void {
    this.renderer2d.dispose();
    this.renderer3d?.dispose();
    this.renderer3d = null;
  }
}

export interface ExportVideoParams {
  project: Project;
  width: number;
  height: number;
  fps: 24 | 30 | 60;
  quality: 'draft' | 'standard' | 'high';
  mimeType: string;
  burnInCaptions: boolean;
  signal: AbortSignal;
  onStatus: (
    status: 'preparing' | 'rendering' | 'encoding',
    progress: number,
    etaSec?: number,
    frameInfo?: { currentFrame: number; totalFrames: number },
  ) => void;
}

export interface ExportVideoResult {
  blob: Blob;
  url: string;
  sizeBytes: number;
  durationSec: number;
}

/**
 * Executes a real browser-native video export using offscreen ProjectCompositor + MediaRecorder
 * with synchronized Web Audio mixing. Produces a real playable, downloadable video file.
 */
export async function exportProjectToVideo(params: ExportVideoParams): Promise<ExportVideoResult> {
  const { project, width, height, fps, quality, mimeType, burnInCaptions, signal, onStatus } = params;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Your browser does not support MediaRecorder video export.');
  }
  if (!MediaRecorder.isTypeSupported(mimeType)) {
    throw new Error(`Your browser does not support the selected export format (${mimeType}).`);
  }

  onStatus('preparing', 2);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const compositor = new ProjectCompositor();
  const audioPlayback = new StudioAudioPlayback();
  let audioCtxForMix: AudioContext | null = null;

  try {
    const videoStream = canvas.captureStream(fps);
    const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

    // Mix project audio tracks if present
    const activeAudioClips = project.audioClips.filter((c) => !c.muted);
    const mutedTrackTypes = new Set(project.tracks.filter((t) => t.muted).map((t) => t.type));
    let audioDest: MediaStreamAudioDestinationNode | null = null;

    if (activeAudioClips.length > 0) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxForMix = new AudioCtx();
        audioDest = audioCtxForMix.createMediaStreamDestination();
        tracks.push(...audioDest.stream.getAudioTracks());
      } catch (err) {
        console.warn('[compositor:exportProjectToVideo] Audio mix skipped:', err);
      }
    }

    const combinedStream = new MediaStream(tracks);
    const bitrateMap = {
      draft: 2_500_000,
      standard: 6_000_000,
      high: 12_000_000,
    };

    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: bitrateMap[quality],
    });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    const stopPromise = new Promise<void>((resolve, reject) => {
      recorder.onstop = () => resolve();
      recorder.onerror = () => reject(new Error('MediaRecorder encountered an encoding error.'));
    });

    const totalDuration = Math.max(1, project.duration);
    const frameIntervalMs = 1000 / fps;
    const totalFrames = Math.max(1, Math.ceil(totalDuration * fps));

    // Pre-render frame 0 before starting recorder so stream starts cleanly
    await compositor.renderProjectFrame(canvas, project, 0, { burnInCaptions });
    recorder.start(250);

    if (audioDest && activeAudioClips.length > 0) {
      await audioPlayback.startAt(activeAudioClips, 0, mutedTrackTypes, audioDest);
    }

    const startedWall = performance.now();
    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      if (signal.aborted) {
        recorder.stop();
        throw new Error('Export cancelled by user.');
      }
      const timeSec = Math.min(totalDuration, frameIdx / fps);
      await compositor.renderProjectFrame(canvas, project, timeSec, { burnInCaptions });

      const elapsedWall = (performance.now() - startedWall) / 1000;
      const pct = Math.min(95, Math.round(((frameIdx + 1) / totalFrames) * 93) + 2);
      const rate = (frameIdx + 1) / Math.max(0.1, elapsedWall);
      const eta = Math.max(0, Math.round((totalFrames - frameIdx - 1) / Math.max(0.1, rate)));
      onStatus('rendering', pct, eta, { currentFrame: frameIdx + 1, totalFrames });

      // Pace frames accurately to real-time for MediaRecorder timestamp integrity
      const targetWall = startedWall + (frameIdx + 1) * frameIntervalMs;
      const waitMs = Math.max(1, targetWall - performance.now());
      await new Promise((r) => setTimeout(r, Math.min(waitMs, frameIntervalMs)));
    }

    onStatus('encoding', 97, 1);
    audioPlayback.stop();
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    await stopPromise;

    const blob = new Blob(chunks, { type: mimeType });
    if (blob.size === 0) {
      throw new Error('Export produced an empty video file. Try switching output format or quality.');
    }

    const url = URL.createObjectURL(blob);
    return {
      blob,
      url,
      sizeBytes: blob.size,
      durationSec: totalDuration,
    };
  } finally {
    audioPlayback.dispose();
    if (audioCtxForMix && audioCtxForMix.state !== 'closed') {
      void audioCtxForMix.close();
    }
    compositor.dispose();
  }
}
