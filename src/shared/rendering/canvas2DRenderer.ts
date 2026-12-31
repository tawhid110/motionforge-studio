import { evaluateKeyframes, evaluateObjectAtTime, evaluateSpring, interpolateRange } from '../animation/interpolation';
import { dbGetAssetBlob } from '../storage/indexedDb';
import type {
  CaptionCue,
  CaptionStyle,
  EducationalSceneObject,
  MediaSceneObject,
  Scene,
  SceneObject,
  ShapeSceneObject,
  TextSceneObject,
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
        this.drawTextObject(ctx, obj, clipTime, w, scaleRef);
      } else if (obj.kind === 'shape') {
        this.drawShapeObject(ctx, obj, clipTime, w, h, scaleRef);
      } else if (obj.kind === 'educational') {
        this.drawEducationalObject(ctx, obj, clipTime, w, h, scaleRef, px, py);
      } else if (obj.kind === 'image' || obj.kind === 'video') {
        this.drawMediaObject(ctx, obj, clipTime, w, h);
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

  private drawTextObject(
    ctx: CanvasRenderingContext2D,
    obj: TextSceneObject,
    clipTime: number,
    canvasW: number,
    scaleRef: number,
  ): void {
    const dynamicFontSize = evaluateKeyframes(obj.keyframes, 'fontSize', clipTime, obj.fontSize);
    const fontSizePx = Math.max(14, dynamicFontSize * scaleRef);
    ctx.font = `${obj.fontWeight} ${fontSizePx}px "${obj.fontFamily}", sans-serif`;
    ctx.textAlign = obj.textAlign;
    ctx.textBaseline = 'middle';

    const maxLineW = canvasW * 0.84;
    let displayText = obj.text;
    let yOffset = 0;
    let extraScale = 1;

    switch (obj.textAnimation) {
      case 'fade_in': {
        ctx.globalAlpha *= interpolateRange(clipTime, [0, 0.7], [0, 1], 'ease_out');
        break;
      }
      case 'typewriter': {
        const ratio = interpolateRange(clipTime, [0, Math.min(2.2, obj.duration * 0.7)], [0, 1], 'linear');
        const charCount = Math.max(1, Math.floor(obj.text.length * ratio));
        displayText = obj.text.slice(0, charCount);
        break;
      }
      case 'word_reveal': {
        const words = obj.text.split(/\s+/);
        const revealDur = Math.min(1.6, obj.duration * 0.55);
        const visibleCount = Math.max(1, Math.ceil(interpolateRange(clipTime, [0, revealDur], [0, words.length], 'ease_out')));
        displayText = words.slice(0, visibleCount).join(' ');
        break;
      }
      case 'letter_reveal': {
        const revealDur = Math.min(1.4, obj.duration * 0.5);
        const count = Math.max(1, Math.ceil(interpolateRange(clipTime, [0, revealDur], [0, obj.text.length], 'ease_out')));
        displayText = obj.text.slice(0, count);
        break;
      }
      case 'pop_up': {
        const sp = evaluateSpring(clipTime, { stiffness: 185, damping: 13 });
        extraScale = Math.max(0.05, sp);
        yOffset = (1 - sp) * 28 * scaleRef;
        break;
      }
      case 'floating': {
        yOffset = Math.sin(clipTime * 2.4) * 10 * scaleRef;
        break;
      }
      case 'tracking': {
        const expand = interpolateRange(clipTime, [0, 1.0], [0.22, 0.04], 'ease_out');
        if ('letterSpacing' in ctx) {
          (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${(expand * fontSizePx).toFixed(1)}px`;
        }
        break;
      }
      default:
        break;
    }

    ctx.scale(extraScale, extraScale);
    ctx.translate(0, yOffset);

    const lines = this.wrapText(ctx, displayText, maxLineW);
    const lineHeight = fontSizePx * 1.24;
    const totalH = lines.length * lineHeight;
    const startY = -totalH / 2 + lineHeight / 2;

    if (obj.backgroundColor) {
      const padX = 22 * scaleRef;
      const padY = 12 * scaleRef;
      const maxMeasured = Math.max(...lines.map((l) => ctx.measureText(l).width), 60 * scaleRef);
      ctx.fillStyle = obj.backgroundColor;
      this.roundRect(ctx, -maxMeasured / 2 - padX, -totalH / 2 - padY, maxMeasured + padX * 2, totalH + padY * 2, 10 * scaleRef);
      ctx.fill();
    }

    const highlightSet = new Set((obj.highlightWords ?? []).map((w) => w.toUpperCase()));
    const highlightPhase = interpolateRange(clipTime, [0.35, 1.1], [0, 1], 'ease_out');

    lines.forEach((line, lineIdx) => {
      const ly = startY + lineIdx * lineHeight;
      if (highlightSet.size > 0 && highlightPhase > 0.25 && obj.textAlign === 'center') {
        const words = line.split(' ');
        const totalLineW = ctx.measureText(line).width;
        let cursorX = -totalLineW / 2;
        ctx.textAlign = 'left';
        for (const word of words) {
          const clean = word.replace(/[^A-Z0-9]/gi, '').toUpperCase();
          const isHl = highlightSet.has(clean);
          ctx.fillStyle = isHl ? obj.secondaryColor || '#3b82f6' : obj.color;
          ctx.fillText(word, cursorX, ly);
          cursorX += ctx.measureText(`${word} `).width;
        }
        ctx.textAlign = obj.textAlign;
      } else {
        ctx.fillStyle = obj.color;
        ctx.fillText(line, 0, ly);
      }
    });
  }

  private drawShapeObject(
    ctx: CanvasRenderingContext2D,
    obj: ShapeSceneObject,
    clipTime: number,
    canvasW: number,
    canvasH: number,
    scaleRef: number,
  ): void {
    const sw = (obj.width / 100) * canvasW;
    const sh = (obj.height / 100) * canvasH;
    const strokeW = Math.max(1.5, obj.strokeWidth * scaleRef);
    const intro = interpolateRange(clipTime, [0, 0.75], [0, 1], 'ease_out');

    ctx.strokeStyle = obj.color;
    ctx.fillStyle = obj.color;
    ctx.lineWidth = strokeW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (obj.shapeKind) {
      case 'circle': {
        const r = Math.min(sw, sh) / 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * Math.max(0.05, intro), 0, Math.PI * 2);
        if (obj.filled) {
          ctx.globalAlpha *= 0.85;
          ctx.fill();
        }
        ctx.stroke();
        if (obj.labelText) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = `600 ${Math.max(12, 24 * scaleRef)}px "DM Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(obj.labelText, 0, r + 26 * scaleRef);
        }
        break;
      }
      case 'rectangle':
      case 'diagram_box': {
        this.roundRect(ctx, -sw / 2, -sh / 2, sw, sh, 10 * scaleRef);
        if (obj.filled) {
          ctx.fillStyle = 'rgba(20, 25, 36, 0.85)';
          ctx.fill();
        }
        ctx.stroke();
        if (obj.labelText) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = `600 ${Math.max(12, 26 * scaleRef)}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(obj.labelText, 0, 0);
        }
        break;
      }
      case 'line':
      case 'connecting_path': {
        ctx.beginPath();
        ctx.moveTo(-sw / 2, 0);
        ctx.lineTo(-sw / 2 + sw * intro, 0);
        ctx.stroke();
        break;
      }
      case 'arrow': {
        const len = sw * intro;
        const startX = -sw / 2;
        const endX = startX + len;
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.lineTo(endX, 0);
        ctx.stroke();
        if (intro > 0.2) {
          const head = 16 * scaleRef;
          ctx.beginPath();
          ctx.moveTo(endX, 0);
          ctx.lineTo(endX - head, -head * 0.65);
          ctx.lineTo(endX - head, head * 0.65);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
      case 'progress_ring': {
        const radius = Math.min(sw, sh) / 2;
        const targetProg = obj.progress ?? 0.75;
        const currentProg = targetProg * interpolateRange(clipTime, [0, 1.1], [0, 1], 'ease_out');

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = obj.color;
        ctx.beginPath();
        ctx.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * currentProg);
        ctx.stroke();

        if (obj.labelText) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = `700 ${Math.max(14, 34 * scaleRef)}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(obj.labelText, 0, 0);
        }
        break;
      }
      case 'flowchart': {
        const boxW = sw * 0.28;
        const boxH = sh * 0.7;
        const positions = [-sw * 0.34, 0, sw * 0.34];
        positions.forEach((bx, idx) => {
          this.roundRect(ctx, bx - boxW / 2, -boxH / 2, boxW, boxH, 8 * scaleRef);
          ctx.fillStyle = 'rgba(21, 27, 38, 0.9)';
          ctx.fill();
          ctx.stroke();
          if (idx < 2) {
            ctx.beginPath();
            ctx.moveTo(bx + boxW / 2 + 4 * scaleRef, 0);
            ctx.lineTo(positions[idx + 1] - boxW / 2 - 4 * scaleRef, 0);
            ctx.stroke();
          }
        });
        break;
      }
    }
  }

  private drawAnimatedPointer(
    ctx: CanvasRenderingContext2D,
    color: string,
    targetX: number,
    targetY: number,
    originPx: number,
    originPy: number,
    canvasW: number,
    canvasH: number,
    cardW: number,
    cardH: number,
    clipTime: number,
    scaleRef: number,
  ): void {
    const dx = (targetX / 100) * canvasW - originPx;
    const dy = (targetY / 100) * canvasH - originPy;
    if (Math.hypot(dx, dy) < Math.min(cardW, cardH) * 0.55) return;

    const angle = Math.atan2(dy, dx);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const edgeDistance = Math.min(
      Math.abs(cos) < 0.001 ? Number.POSITIVE_INFINITY : cardW / 2 / Math.abs(cos),
      Math.abs(sin) < 0.001 ? Number.POSITIVE_INFINITY : cardH / 2 / Math.abs(sin),
    );
    const startX = cos * edgeDistance;
    const startY = sin * edgeDistance;
    const progress = interpolateRange(clipTime, [0, 0.72], [0, 1], 'ease_out');
    const endX = startX + (dx - startX) * progress;
    const endY = startY + (dy - startY) * progress;
    const pointerAngle = Math.atan2(endY - startY, endX - startX);
    const headSize = 9 * scaleRef;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.5, 2 * scaleRef);
    ctx.lineCap = 'round';
    ctx.setLineDash([6 * scaleRef, 4 * scaleRef]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(
      endX - Math.cos(pointerAngle - Math.PI / 6) * headSize,
      endY - Math.sin(pointerAngle - Math.PI / 6) * headSize,
    );
    ctx.lineTo(
      endX - Math.cos(pointerAngle + Math.PI / 6) * headSize,
      endY - Math.sin(pointerAngle + Math.PI / 6) * headSize,
    );
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(endX, endY, 3.5 * scaleRef, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawEducationalObject(
    ctx: CanvasRenderingContext2D,
    obj: EducationalSceneObject,
    clipTime: number,
    canvasW: number,
    canvasH: number,
    scaleRef: number,
    originPx: number,
    originPy: number,
  ): void {
    const intro = interpolateRange(clipTime, [0, 0.6], [0, 1], 'ease_out');

    switch (obj.educationalKind) {
      case 'lower_third': {
        const cardW = Math.min(canvasW * 0.78, 980 * scaleRef);
        const cardH = 140 * scaleRef;
        const slideIn = interpolateRange(clipTime, [0, 0.58], [0, 1], 'ease_out');
        ctx.save();
        ctx.globalAlpha *= intro;
        ctx.translate((slideIn - 1) * 88 * scaleRef, (1 - slideIn) * 12 * scaleRef);
        const gradient = ctx.createLinearGradient(0, -cardH / 2, cardW, cardH / 2);
        gradient.addColorStop(0, 'rgba(10, 16, 27, 0.96)');
        gradient.addColorStop(1, 'rgba(20, 32, 49, 0.92)');
        this.roundRect(ctx, 0, -cardH / 2, cardW, cardH, 14 * scaleRef);
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = Math.max(1, scaleRef);
        ctx.stroke();

        const accentW = 6 * scaleRef;
        this.roundRect(ctx, 0, -cardH / 2, accentW, cardH, 3 * scaleRef);
        ctx.fillStyle = obj.color;
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${Math.max(16, 32 * scaleRef)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(obj.title, 28 * scaleRef, -9 * scaleRef, cardW - 56 * scaleRef);
        if (obj.subtitle) {
          ctx.fillStyle = '#cbd5e1';
          ctx.font = `400 ${Math.max(12, 21 * scaleRef)}px "DM Sans", sans-serif`;
          ctx.fillText(obj.subtitle, 28 * scaleRef, 38 * scaleRef, cardW - 56 * scaleRef);
        }
        ctx.restore();
        break;
      }

      case 'anatomical_label': {
        if (typeof obj.targetX === 'number' && typeof obj.targetY === 'number') {
          this.drawAnimatedPointer(
            ctx,
            obj.color,
            obj.targetX,
            obj.targetY,
            originPx,
            originPy,
            canvasW,
            canvasH,
            300 * scaleRef,
            92 * scaleRef,
            clipTime,
            scaleRef,
          );
        }
        const cardW = 300 * scaleRef;
        const cardH = 92 * scaleRef;
        this.roundRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 8 * scaleRef);
        ctx.fillStyle = 'rgba(13, 17, 25, 0.9)';
        ctx.fill();
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = Math.max(1.2, 2 * scaleRef);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = obj.color;
        ctx.font = `700 ${Math.max(11, 24 * scaleRef)}px "JetBrains Mono", monospace`;
        ctx.fillText(obj.title, 0, -14 * scaleRef);

        if (obj.subtitle) {
          ctx.fillStyle = '#e2e8f0';
          ctx.font = `500 ${Math.max(10, 20 * scaleRef)}px "DM Sans", sans-serif`;
          ctx.fillText(obj.subtitle, 0, 18 * scaleRef);
        }
        break;
      }

      case 'numbered_step': {
        const w = 520 * scaleRef;
        const h = 112 * scaleRef;
        this.roundRect(ctx, -w / 2, -h / 2, w, h, 10 * scaleRef);
        ctx.fillStyle = 'rgba(15, 20, 30, 0.9)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.5 * scaleRef;
        ctx.stroke();

        const badgeR = 30 * scaleRef;
        ctx.fillStyle = obj.color;
        ctx.beginPath();
        ctx.arc(-w / 2 + 54 * scaleRef, 0, badgeR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#090b10';
        ctx.font = `800 ${Math.max(13, 28 * scaleRef)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(obj.stepNumber ?? 1).padStart(2, '0'), -w / 2 + 54 * scaleRef, 0);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${Math.max(13, 28 * scaleRef)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(obj.title, -w / 2 + 104 * scaleRef, -14 * scaleRef);

        if (obj.subtitle) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = `400 ${Math.max(11, 21 * scaleRef)}px "DM Sans", sans-serif`;
          ctx.fillText(obj.subtitle, -w / 2 + 104 * scaleRef, 20 * scaleRef);
        }
        break;
      }

      case 'callout_bubble':
      case 'label': {
        const w = 620 * scaleRef;
        const h = 128 * scaleRef;
        if (
          obj.educationalKind === 'callout_bubble' &&
          typeof obj.targetX === 'number' &&
          typeof obj.targetY === 'number'
        ) {
          this.drawAnimatedPointer(
            ctx,
            obj.color,
            obj.targetX,
            obj.targetY,
            originPx,
            originPy,
            canvasW,
            canvasH,
            w,
            h,
            clipTime,
            scaleRef,
          );
        }
        this.roundRect(ctx, -w / 2, -h / 2, w, h, 10 * scaleRef);
        ctx.fillStyle = 'rgba(15, 22, 34, 0.92)';
        ctx.fill();
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = 2 * scaleRef;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${Math.max(13, 28 * scaleRef)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(obj.title, 0, -18 * scaleRef);

        if (obj.subtitle) {
          ctx.fillStyle = '#cbd5e1';
          ctx.font = `400 ${Math.max(11, 22 * scaleRef)}px "DM Sans", sans-serif`;
          ctx.fillText(obj.subtitle, 0, 20 * scaleRef);
        }
        break;
      }

      case 'comparison': {
        const cardW = 360 * scaleRef;
        const cardH = 220 * scaleRef;
        const gap = 36 * scaleRef;
        const [leftLabel, rightLabel] = obj.title.split('|').map((s) => s.trim());
        const items = obj.items ?? ['Left Detail', 'Right Detail'];

        [-1, 1].forEach((dir, idx) => {
          const cx = dir * (cardW / 2 + gap / 2);
          this.roundRect(ctx, cx - cardW / 2, -cardH / 2, cardW, cardH, 10 * scaleRef);
          ctx.fillStyle = 'rgba(17, 23, 35, 0.92)';
          ctx.fill();
          ctx.strokeStyle = idx === 0 ? obj.color : obj.secondaryColor || '#f59e0b';
          ctx.lineWidth = 2 * scaleRef;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = idx === 0 ? obj.color : obj.secondaryColor || '#f59e0b';
          ctx.font = `700 ${Math.max(12, 26 * scaleRef)}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(idx === 0 ? leftLabel || 'Option A' : rightLabel || 'Option B', cx, -42 * scaleRef);

          ctx.fillStyle = '#e2e8f0';
          ctx.font = `400 ${Math.max(11, 22 * scaleRef)}px "DM Sans", sans-serif`;
          const wrapped = this.wrapText(ctx, items[idx] || '', cardW - 44 * scaleRef);
          wrapped.forEach((line, li) => {
            ctx.fillText(line, cx, 10 * scaleRef + li * 28 * scaleRef);
          });
        });
        break;
      }

      case 'timeline_graphic': {
        const items = obj.items && obj.items.length > 0 ? obj.items : ['Step 1', 'Step 2', 'Step 3'];
        const totalW = Math.min(canvasW * 0.84, 780 * scaleRef);
        const startX = -totalW / 2;
        const stepX = items.length > 1 ? totalW / (items.length - 1) : 0;

        ctx.textAlign = 'center';
        ctx.fillStyle = '#94a3b8';
        ctx.font = `700 ${Math.max(11, 22 * scaleRef)}px "JetBrains Mono", monospace`;
        ctx.fillText(obj.title, 0, -56 * scaleRef);

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 3 * scaleRef;
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.lineTo(startX + totalW * intro, 0);
        ctx.stroke();

        items.forEach((label, idx) => {
          const nx = startX + idx * stepX;
          const active = intro >= idx / Math.max(1, items.length - 1) - 0.05;
          ctx.fillStyle = active ? obj.color : '#334155';
          ctx.beginPath();
          ctx.arc(nx, 0, 12 * scaleRef, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = active ? '#f8fafc' : '#64748b';
          ctx.font = `600 ${Math.max(11, 22 * scaleRef)}px "DM Sans", sans-serif`;
          ctx.fillText(label, nx, 36 * scaleRef);
        });
        break;
      }

      case 'scientific_diagram': {
        const items = obj.items && obj.items.length > 0 ? obj.items : ['Key Insight 1', 'Key Insight 2'];
        const w = 680 * scaleRef;
        const rowH = 54 * scaleRef;
        const h = 84 * scaleRef + items.length * rowH;

        this.roundRect(ctx, -w / 2, -h / 2, w, h, 10 * scaleRef);
        ctx.fillStyle = 'rgba(15, 20, 30, 0.9)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.5 * scaleRef;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = obj.color;
        ctx.font = `700 ${Math.max(13, 26 * scaleRef)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(obj.title, -w / 2 + 32 * scaleRef, -h / 2 + 44 * scaleRef);

        items.forEach((item, idx) => {
          const reveal = interpolateRange(clipTime, [idx * 0.25, idx * 0.25 + 0.45], [0, 1], 'ease_out');
          ctx.save();
          ctx.globalAlpha *= reveal;
          ctx.fillStyle = '#e2e8f0';
          ctx.font = `500 ${Math.max(12, 23 * scaleRef)}px "DM Sans", sans-serif`;
          ctx.fillText(item, -w / 2 + 32 * scaleRef, -h / 2 + 94 * scaleRef + idx * rowH);
          ctx.restore();
        });
        break;
      }
    }
  }

  private drawMediaObject(
    ctx: CanvasRenderingContext2D,
    obj: MediaSceneObject,
    clipTime: number,
    canvasW: number,
    canvasH: number,
  ): void {
    const cached = this.mediaCache.get(obj.assetId);
    const dw = (obj.width / 100) * canvasW;
    const dh = (obj.height / 100) * canvasH;

    if (!cached || !cached.ready) {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
      ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
      ctx.strokeStyle = '#475569';
      ctx.strokeRect(-dw / 2, -dh / 2, dw, dh);
      return;
    }

    if (obj.kind === 'video') {
      const video = cached.element as HTMLVideoElement;
      if (Number.isFinite(video.duration) && video.duration > 0) {
        const targetT = clipTime % video.duration;
        if (Math.abs(video.currentTime - targetT) > 0.12) {
          video.currentTime = targetT;
        }
      }
      ctx.drawImage(video, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.drawImage(cached.element as HTMLImageElement, -dw / 2, -dh / 2, dw, dh);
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
    const lines = this.wrapText(ctx, active.text, maxW);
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

    ctx.fillStyle = this.hexToRgba(style.backgroundColor, style.backgroundOpacity);
    this.roundRect(ctx, boxX, anchorY - blockH / 2 - padY, maxLineW + padX * 2, blockH + padY * 2, 8 * scaleRef);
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

  private wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines.length > 0 ? lines : [''];
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  private hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(10, 12, 18, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  dispose(): void {
    for (const entry of this.mediaCache.values()) {
      URL.revokeObjectURL(entry.url);
    }
    this.mediaCache.clear();
  }
}
