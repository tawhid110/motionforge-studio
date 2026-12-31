import { evaluateObjectAtTime } from '../animation/interpolation';
import { dbGetAssetBlob } from '../storage/indexedDb';
import { Canvas2DEducationalRenderer } from './canvas2DEducationalRenderer';
import { Canvas2DObjectRenderer } from './canvas2DObjectRenderer';
import { Canvas2DKineticRenderer } from './canvas2DKineticRenderer';
import {
  computeCaptionBoxLayout,
  computeEducationalCardPosition,
  shouldDrawCalloutPointer,
} from './portraitLayout';
import type {
  CaptionCue,
  CaptionStyle,
  MediaSceneObject,
  Scene,
} from '../types/project';

interface CachedMedia {
  url: string;
  element: HTMLImageElement | HTMLVideoElement;
  ready: boolean;
}

/**
 * Deterministic 2D Motion Graphics, Typography, Shapes, Educational Diagrams, Media, and Captions Renderer.
 * Implements Remotion-compatible frame interpolation and spring curves directly onto Canvas 2D so
 * live playback and real browser video exports produce pixel-identical output.
 */
export class Canvas2DRenderer {
  private mediaCache = new Map<string, CachedMedia>();
  private objectRenderer = new Canvas2DObjectRenderer();
  private educationalRenderer = new Canvas2DEducationalRenderer();
  private kineticRenderer = new Canvas2DKineticRenderer();

  async preloadSceneMedia(scene: Scene): Promise<void> {
    const mediaObjects = scene.objects.filter(
      (o): o is MediaSceneObject => o.kind === 'image' || o.kind === 'video',
    );
    await Promise.all(
      mediaObjects.map(async (obj) => {
        if (!obj.assetId || this.mediaCache.has(obj.assetId)) return;
        const blob = await dbGetAssetBlob(obj.assetId);
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        if (obj.kind === 'image') {
          const img = new Image();
          img.src = url;
          await new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          });
          this.mediaCache.set(obj.assetId, { url, element: img, ready: true });
        } else {
          const video = document.createElement('video');
          video.src = url;
          video.muted = true;
          video.playsInline = true;
          video.preload = 'auto';
          await new Promise<void>((resolve) => {
            video.onloadeddata = () => resolve();
            video.onerror = () => resolve();
          });
          this.mediaCache.set(obj.assetId, { url, element: video, ready: true });
        }
      }),
    );
  }

  renderSceneBackground(ctx: CanvasRenderingContext2D, scene: Scene, w: number, h: number, time = 0): void {
    if (scene.backgroundGradientTo) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, scene.backgroundColor);
      grad.addColorStop(1, scene.backgroundGradientTo);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = scene.backgroundColor;
    }
    ctx.fillRect(0, 0, w, h);

    const glowColor = scene.backgroundSpotlight ?? '#8FBF9F';
    const glow = ctx.createRadialGradient(
      w * (0.72 + Math.sin(time * 0.18) * 0.015),
      h * (0.32 + Math.cos(time * 0.2) * 0.012),
      0,
      w * 0.72,
      h * 0.32,
      Math.max(w, h) * 0.72,
    );
    const glowStrength = scene.backgroundSpotlight ? 0.17 + Math.sin(time * 1.7) * 0.025 : 0.045 + Math.sin(time * 0.8) * 0.008;
    glow.addColorStop(0, this.objectRenderer.hexToRgba(glowColor, glowStrength));
    glow.addColorStop(1, this.objectRenderer.hexToRgba(glowColor, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const particleCount = scene.backgroundParticleCount ?? 5;
    ctx.save();
    for (let index = 0; index < particleCount; index++) {
      const seed = index * 2.399963;
      const x = ((0.13 + ((index * 0.61803398875) % 0.78) + Math.sin(time * 0.22 + seed) * 0.018) % 1) * w;
      const y = ((0.08 + ((index * 0.38196601125) % 0.84) + Math.cos(time * 0.19 + seed) * 0.018) % 1) * h;
      const radius = (1.2 + (index % 3) * 0.65) * Math.min(w, h) / 1080;
      ctx.globalAlpha = 0.13 + (Math.sin(time * 1.1 + seed) + 1) * 0.045;
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle studio grid lines for scientific/minimal scenes
    if (scene.stylePresetId === 'scientific_explainer' || scene.stylePresetId === 'flat_vector') {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
      ctx.lineWidth = 1;
      const step = Math.max(48, Math.round(Math.min(w, h) / 14));
      const drift = (time * 0.45) % step;
      for (let x = -drift; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = -drift; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  computeCaptionSafeBottomY(
    ctx: CanvasRenderingContext2D,
    cues: CaptionCue[],
    style: CaptionStyle,
    globalTimeSec: number,
    w: number,
    h: number,
  ): number | undefined {
    ctx.save();
    this.resetCanvasSpacing(ctx);
    const layout = computeCaptionBoxLayout(cues, style, globalTimeSec, w, h, (candidate, fontSize) => {
      ctx.font = `600 ${fontSize}px "${style.fontFamily}", sans-serif`;
      return ctx.measureText(candidate).width;
    });
    ctx.restore();
    return layout?.safeBottomY;
  }

  private resetCanvasSpacing(ctx: CanvasRenderingContext2D): void {
    const spacedCtx = ctx as CanvasRenderingContext2D & {
      letterSpacing?: string;
      wordSpacing?: string;
    };
    if ('letterSpacing' in spacedCtx) {
      spacedCtx.letterSpacing = '0px';
    }
    if ('wordSpacing' in spacedCtx) {
      spacedCtx.wordSpacing = '0px';
    }
  }

  renderSceneObjects(
    ctx: CanvasRenderingContext2D,
    scene: Scene,
    localTimeSec: number,
    w: number,
    h: number,
    hiddenTrackIds: Set<string>,
    selectedObjectId?: string | null,
    showSelectionBox = false,
    captionSafeBottomY?: number,
  ): void {
    const scaleRef = Math.min(w, h) / 1080;
    const activeShake = scene.objects.find(
      (object) => object.kind === 'fx' && object.fxType === 'screen_shake' && object.visible &&
        !hiddenTrackIds.has(object.trackId) &&
        localTimeSec >= object.start && localTimeSec - object.start < 0.48,
    );
    if (activeShake && activeShake.kind === 'fx') {
      const age = localTimeSec - activeShake.start;
      const amplitude = Math.exp(-age * 9) * 8 * scaleRef;
      ctx.save();
      ctx.translate(Math.sin(age * 76) * amplitude, Math.cos(age * 61) * amplitude);
    } else {
      ctx.save();
    }

    for (const obj of scene.objects) {
      if (obj.kind === 'model3d') continue;
      if (!obj.visible || hiddenTrackIds.has(obj.trackId)) continue;
      if (localTimeSec < obj.start || localTimeSec > obj.start + obj.duration) continue;

      const tf = evaluateObjectAtTime(obj, localTimeSec);
      const clipTime = Math.max(0, localTimeSec - obj.start);
      let px = (tf.x / 100) * w;
      let py = (tf.y / 100) * h;

      if (obj.kind === 'educational') {
        const adjusted = computeEducationalCardPosition({
          educationalKind: obj.educationalKind,
          px,
          py,
          scaleX: tf.scaleX,
          scaleY: tf.scaleY,
          canvasW: w,
          canvasH: h,
          scaleRef,
          captionSafeBottomY,
        });
        px = adjusted.px;
        py = adjusted.py;
      }
      if (obj.kind === 'badge' && typeof captionSafeBottomY === 'number') {
        py = Math.min(py, captionSafeBottomY - 34 * scaleRef);
      }
      if (obj.kind === 'compare' && h > w && typeof captionSafeBottomY === 'number') {
        py = Math.min(py, captionSafeBottomY - 125 * scaleRef);
      }

      ctx.save();
      this.resetCanvasSpacing(ctx);
      ctx.globalAlpha = tf.opacity;
      ctx.translate(px, py);
      ctx.rotate((tf.rotationZ * Math.PI) / 180);
      ctx.scale(tf.scaleX, tf.scaleY);

      if (obj.kind === 'text') {
        this.objectRenderer.drawTextObject(ctx, obj, clipTime, w, scaleRef);
      } else if (obj.kind === 'shape') {
        this.objectRenderer.drawShapeObject(ctx, obj, clipTime, w, h, scaleRef);
      } else if (obj.kind === 'educational') {
        const showPointer = shouldDrawCalloutPointer(scene, obj, localTimeSec, hiddenTrackIds);
        this.educationalRenderer.drawEducationalObject(
          ctx,
          obj,
          clipTime,
          w,
          h,
          scaleRef,
          px,
          py,
          showPointer,
        );
      } else if (obj.kind === 'image' || obj.kind === 'video') {
        this.objectRenderer.drawMediaObject(ctx, obj, clipTime, w, h, this.mediaCache.get(obj.assetId));
      } else if (obj.kind === 'actor') {
        this.kineticRenderer.drawActor(ctx, obj, clipTime, scaleRef);
      } else if (obj.kind === 'fx') {
        this.kineticRenderer.drawFx(ctx, obj, clipTime, scaleRef);
      } else if (obj.kind === 'badge') {
        this.kineticRenderer.drawBadge(ctx, obj, clipTime, scaleRef);
      } else if (obj.kind === 'diagram') {
        this.kineticRenderer.drawDiagram(ctx, obj, clipTime, scaleRef);
      } else if (obj.kind === 'compare') {
        this.kineticRenderer.drawCompare(ctx, obj, clipTime, w, h, scaleRef);
      }

      if (showSelectionBox && selectedObjectId === obj.id) {
        ctx.strokeStyle = '#8FBF9F';
        ctx.lineWidth = Math.max(1.5, 2 * scaleRef);
        ctx.setLineDash([6 * scaleRef, 4 * scaleRef]);
        ctx.strokeRect(-140 * scaleRef, -50 * scaleRef, 280 * scaleRef, 100 * scaleRef);
        ctx.setLineDash([]);
      }

      ctx.restore();
    }
    ctx.restore();
  }

  renderCaptionOverlay(
    ctx: CanvasRenderingContext2D,
    cues: CaptionCue[],
    style: CaptionStyle,
    globalTimeSec: number,
    w: number,
    h: number,
  ): void {
    const scaleRef = Math.min(w, h) / 1080;
    ctx.save();
    this.resetCanvasSpacing(ctx);
    const layout = computeCaptionBoxLayout(cues, style, globalTimeSec, w, h, (candidate, fontSize) => {
      ctx.font = `600 ${fontSize}px "${style.fontFamily}", sans-serif`;
      return ctx.measureText(candidate).width;
    });
    if (!layout) {
      ctx.restore();
      return;
    }

    ctx.font = `600 ${layout.fontSize}px "${style.fontFamily}", sans-serif`;
    ctx.textAlign = style.textAlign;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    ctx.fillStyle = this.objectRenderer.hexToRgba(style.backgroundColor, style.backgroundOpacity);
    this.objectRenderer.roundRect(
      ctx,
      layout.boxX,
      layout.boxY,
      layout.boxW,
      layout.boxH,
      8 * scaleRef,
    );
    ctx.fill();

    const startY = layout.anchorY - layout.blockH / 2 + layout.lineH / 2;
    layout.lines.forEach((line, idx) => {
      const ly = startY + idx * layout.lineH;
      if (style.outlineWidth > 0) {
        ctx.strokeStyle = style.outlineColor;
        ctx.lineWidth = style.outlineWidth * scaleRef;
        ctx.strokeText(line, layout.anchorX, ly);
      }
      ctx.fillStyle = style.color;
      ctx.fillText(line, layout.anchorX, ly);
    });
    ctx.restore();
  }

  dispose(): void {
    for (const entry of this.mediaCache.values()) {
      URL.revokeObjectURL(entry.url);
    }
    this.mediaCache.clear();
  }
}
