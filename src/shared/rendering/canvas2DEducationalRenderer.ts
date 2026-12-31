import { interpolateRange } from '../animation/interpolation';
import type { EducationalSceneObject } from '../types/project';
import { roundRect, wrapText } from './canvas2DPrimitives';

export class Canvas2DEducationalRenderer {
  drawAnimatedPointer(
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

  drawEducationalObject(
    ctx: CanvasRenderingContext2D,
    obj: EducationalSceneObject,
    clipTime: number,
    canvasW: number,
    canvasH: number,
    scaleRef: number,
    originPx: number,
    originPy: number,
    showPointer = true,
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
        roundRect(ctx, 0, -cardH / 2, cardW, cardH, 14 * scaleRef);
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = Math.max(1, scaleRef);
        ctx.stroke();

        const accentW = 6 * scaleRef;
        roundRect(ctx, 0, -cardH / 2, accentW, cardH, 3 * scaleRef);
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
        const cardW = Math.min(canvasW * 0.86, 300 * scaleRef);
        const cardH = 92 * scaleRef;
        if (showPointer && typeof obj.targetX === 'number' && typeof obj.targetY === 'number') {
          this.drawAnimatedPointer(
            ctx,
            obj.color,
            obj.targetX,
            obj.targetY,
            originPx,
            originPy,
            canvasW,
            canvasH,
            cardW,
            cardH,
            clipTime,
            scaleRef,
          );
        }
        roundRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 8 * scaleRef);
        ctx.fillStyle = 'rgba(13, 17, 25, 0.9)';
        ctx.fill();
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = Math.max(1.2, 2 * scaleRef);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = obj.color;
        ctx.font = `700 ${Math.max(11, 24 * scaleRef)}px "JetBrains Mono", monospace`;
        ctx.fillText(obj.title, 0, -14 * scaleRef, cardW - 24 * scaleRef);

        if (obj.subtitle) {
          ctx.fillStyle = '#e2e8f0';
          ctx.font = `500 ${Math.max(10, 20 * scaleRef)}px "DM Sans", sans-serif`;
          ctx.fillText(obj.subtitle, 0, 18 * scaleRef, cardW - 24 * scaleRef);
        }
        break;
      }

      case 'numbered_step': {
        const w = 520 * scaleRef;
        const h = 112 * scaleRef;
        roundRect(ctx, -w / 2, -h / 2, w, h, 10 * scaleRef);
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
        const w = Math.min(canvasW * 0.88, 620 * scaleRef);
        const h = 128 * scaleRef;
        if (
          showPointer &&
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
        roundRect(ctx, -w / 2, -h / 2, w, h, 10 * scaleRef);
        ctx.fillStyle = 'rgba(15, 22, 34, 0.92)';
        ctx.fill();
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = 2 * scaleRef;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${Math.max(13, 28 * scaleRef)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(obj.title, 0, -18 * scaleRef, w - 36 * scaleRef);

        if (obj.subtitle) {
          ctx.fillStyle = '#cbd5e1';
          ctx.font = `400 ${Math.max(11, 22 * scaleRef)}px "DM Sans", sans-serif`;
          ctx.fillText(obj.subtitle, 0, 20 * scaleRef, w - 36 * scaleRef);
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
          roundRect(ctx, cx - cardW / 2, -cardH / 2, cardW, cardH, 10 * scaleRef);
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
          const wrapped = wrapText(ctx, items[idx] || '', cardW - 44 * scaleRef);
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

        roundRect(ctx, -w / 2, -h / 2, w, h, 10 * scaleRef);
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

}
