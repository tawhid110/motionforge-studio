import { evaluateKeyframes, evaluateSpring, interpolateRange } from '../animation/interpolation';
import type { EducationalSceneObject, MediaSceneObject, ShapeSceneObject, TextSceneObject } from '../types/project';
import { hexToRgba, roundRect, wrapText } from './canvas2DPrimitives';

export class Canvas2DObjectRenderer {
  drawTextObject(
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

  drawShapeObject(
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

  drawMediaObject(
    ctx: CanvasRenderingContext2D,
    obj: MediaSceneObject,
    clipTime: number,
    canvasW: number,
    canvasH: number,
    cached: { element: HTMLImageElement | HTMLVideoElement; ready: boolean } | undefined,
  ): void {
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

  wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    return wrapText(ctx, text, maxWidth);
  }

  roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    roundRect(ctx, x, y, w, h, r);
  }

  hexToRgba(hex: string, alpha: number): string {
    return hexToRgba(hex, alpha);
  }

}
