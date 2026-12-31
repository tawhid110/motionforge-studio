import { evaluateObjectAtTime } from '../animation/interpolation';
import { dbGetAssetBlob } from '../storage/indexedDb';
import { Canvas2DEducationalRenderer } from './canvas2DEducationalRenderer';
import { Canvas2DObjectRenderer } from './canvas2DObjectRenderer';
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

  renderSceneBackground(ctx: CanvasRenderingContext2D, scene: Scene, w: number, h: number): void {
    if (scene.backgroundGradientTo) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, scene.backgroundColor);
      grad.addColorStop(1, scene.backgroundGradientTo);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = scene.backgroundColor;
    }
    ctx.fillRect(0, 0, w, h);

    // Subtle studio grid lines for scientific/minimal scenes
    if (scene.stylePresetId === 'scientific_explainer' || scene.stylePresetId === 'flat_vector') {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
      ctx.lineWidth = 1;
      const step = Math.max(48, Math.round(Math.min(w, h) / 14));
      for (let x = step; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = step; y < h; y += step) {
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
