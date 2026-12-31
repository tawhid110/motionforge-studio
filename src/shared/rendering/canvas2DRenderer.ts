import { evaluateObjectAtTime } from '../animation/interpolation';
import { dbGetAssetBlob } from '../storage/indexedDb';
import { Canvas2DEducationalRenderer } from './canvas2DEducationalRenderer';
import { Canvas2DObjectRenderer } from './canvas2DObjectRenderer';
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

  renderSceneObjects(
    ctx: CanvasRenderingContext2D,
    scene: Scene,
    localTimeSec: number,
    w: number,
    h: number,
    hiddenTrackIds: Set<string>,
    selectedObjectId?: string | null,
    showSelectionBox = false,
  ): void {
    const scaleRef = Math.min(w, h) / 1080;

    for (const obj of scene.objects) {
      if (obj.kind === 'model3d') continue;
      if (!obj.visible || hiddenTrackIds.has(obj.trackId)) continue;
      if (localTimeSec < obj.start || localTimeSec > obj.start + obj.duration) continue;

      const tf = evaluateObjectAtTime(obj, localTimeSec);
      const clipTime = Math.max(0, localTimeSec - obj.start);
      const px = (tf.x / 100) * w;
      const py = (tf.y / 100) * h;

      ctx.save();
      ctx.globalAlpha = tf.opacity;
      ctx.translate(px, py);
      ctx.rotate((tf.rotationZ * Math.PI) / 180);
      ctx.scale(tf.scaleX, tf.scaleY);

      if (obj.kind === 'text') {
        this.objectRenderer.drawTextObject(ctx, obj, clipTime, w, scaleRef);
      } else if (obj.kind === 'shape') {
        this.objectRenderer.drawShapeObject(ctx, obj, clipTime, w, h, scaleRef);
      } else if (obj.kind === 'educational') {
        this.educationalRenderer.drawEducationalObject(ctx, obj, clipTime, w, h, scaleRef, px, py);
      } else if (obj.kind === 'image' || obj.kind === 'video') {
        this.objectRenderer.drawMediaObject(ctx, obj, clipTime, w, h, this.mediaCache.get(obj.assetId));
      }

      if (showSelectionBox && selectedObjectId === obj.id) {
        ctx.strokeStyle = '#3b82f6';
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
    if (!style.enabled || cues.length === 0) return;
    const active = cues.find((c) => globalTimeSec >= c.start && globalTimeSec <= c.end);
    if (!active) return;

    const scaleRef = Math.min(w, h) / 1080;
    const fontSize = Math.max(14, style.fontSize * scaleRef);

    ctx.save();
    ctx.font = `600 ${fontSize}px "${style.fontFamily}", sans-serif`;
    ctx.textAlign = style.textAlign;
    ctx.textBaseline = 'middle';

    const maxW = w * 0.84;
    const lines = this.objectRenderer.wrapText(ctx, active.text, maxW);
    const lineH = fontSize * 1.32;
    const blockH = lines.length * lineH;
    const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width), 80 * scaleRef);

    const anchorY =
      style.position === 'top' ? h * 0.12 : style.position === 'center' ? h * 0.5 : h * 0.87;
    const anchorX =
      style.textAlign === 'left' ? w * 0.1 : style.textAlign === 'right' ? w * 0.9 : w * 0.5;

    const padX = 22 * scaleRef;
    const padY = 12 * scaleRef;
    const boxX =
      style.textAlign === 'left'
        ? anchorX - padX
        : style.textAlign === 'right'
          ? anchorX - maxLineW - padX
          : anchorX - maxLineW / 2 - padX;

    ctx.fillStyle = this.objectRenderer.hexToRgba(style.backgroundColor, style.backgroundOpacity);
    this.objectRenderer.roundRect(ctx, boxX, anchorY - blockH / 2 - padY, maxLineW + padX * 2, blockH + padY * 2, 8 * scaleRef);
    ctx.fill();

    const startY = anchorY - blockH / 2 + lineH / 2;
    lines.forEach((line, idx) => {
      const ly = startY + idx * lineH;
      if (style.outlineWidth > 0) {
        ctx.strokeStyle = style.outlineColor;
        ctx.lineWidth = style.outlineWidth * scaleRef;
        ctx.strokeText(line, anchorX, ly);
      }
      ctx.fillStyle = style.color;
      ctx.fillText(line, anchorX, ly);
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
