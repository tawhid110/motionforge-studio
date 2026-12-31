import type {
  ActorSceneObject,
  BadgeSceneObject,
  CompareSceneObject,
  DiagramSceneObject,
  FxSceneObject,
} from '../types/project';
import { roundRect } from './canvas2DPrimitives';

function spring(time: number): number {
  return 1 - Math.exp(-9 * time) * Math.cos(13 * time);
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  color: string,
  width: number,
  points: Array<[number, number]>,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  ctx.stroke();
}

export class Canvas2DKineticRenderer {
  drawActor(ctx: CanvasRenderingContext2D, obj: ActorSceneObject, time: number, scaleRef: number): void {
    const intro = Math.max(0, spring(time));
    const breath = Math.sin(time * 2.8) * 1.5;
    const blinkPhase = (time + 0.37) % 3.7;
    const blink = blinkPhase < 0.13 ? Math.max(0.12, Math.abs(blinkPhase - 0.065) / 0.065) : 1;
    const unit = 1.12 * scaleRef;
    const overshoot = Math.max(0, intro - 1);
    const entranceScale = Math.max(0.08, 0.16 + intro * 0.84);
    ctx.save();
    ctx.scale(
      unit * (entranceScale + overshoot * 0.08),
      unit * Math.max(0.08, entranceScale - overshoot * 0.05),
    );
    ctx.globalAlpha *= Math.min(1, time * 5 + 0.12);
    ctx.translate(0, (1 - Math.min(1, intro)) * 30 - breath);
    ctx.strokeStyle = obj.color;
    ctx.fillStyle = obj.color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.arc(0, -43, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#F2D1AE';
    ctx.fill();
    ctx.strokeStyle = obj.color;
    ctx.stroke();

    if (obj.prop === 'exposed_brain') {
      ctx.fillStyle = '#E8879D';
      for (const [x, y, r] of [[-8, -61, 6], [0, -65, 7], [8, -60, 6]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      drawLine(ctx, '#F2D1AE', 3, [[-13, -56], [-10, -63], [-5, -64], [0, -61], [6, -64], [12, -60]]);
    }

    const eyeY = -47;
    const eyeH = blink * 2.3;
    for (const eyeX of [-6, 6]) {
      ctx.fillStyle = '#17221D';
      ctx.beginPath();
      ctx.ellipse(eyeX, eyeY, 1.8, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#573B35';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    if (obj.face === 'smug') {
      ctx.moveTo(1, -37);
      ctx.quadraticCurveTo(6, -34, 10, -38);
    } else if (obj.face === 'panicked' || obj.face === 'shocked') {
      ctx.ellipse(0, -36, 3.2, 4.2, 0, 0, Math.PI * 2);
    } else if (obj.face === 'deadpan') {
      ctx.moveTo(-5, -36);
      ctx.lineTo(5, -36);
    } else {
      ctx.moveTo(-5, -37);
      ctx.quadraticCurveTo(0, obj.face === 'zen' ? -31 : -33, 5, -37);
    }
    ctx.stroke();
    if (obj.face === 'angry') {
      drawLine(ctx, obj.color, 2, [[-10, -52], [-4, -50], [4, -50], [10, -52]]);
    }
    if (obj.face === 'panicked' || obj.face === 'shocked') {
      ctx.strokeStyle = obj.color;
      ctx.beginPath();
      ctx.arc(0, -43, 20, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }

    const shoulderY = -22 + breath * 0.5;
    const hipY = 18;
    drawLine(ctx, obj.color, 4, [[0, -25], [0, hipY]]);
    const armMotion = Math.sin(time * 5) * 4;
    let leftHand: [number, number] = [-25, -5 + armMotion];
    let rightHand: [number, number] = [25, -5 - armMotion];
    if (obj.pose === 'panicking') {
      leftHand = [-23, -35 - armMotion];
      rightHand = [23, -35 + armMotion];
    } else if (obj.pose === 'pointing') {
      rightHand = [42, -31 + armMotion];
    } else if (obj.pose === 'zen_meditate') {
      leftHand = [-17, 12];
      rightHand = [17, 12];
    } else if (obj.pose === 'flexing') {
      leftHand = [-26, -42 + armMotion];
      rightHand = [26, -42 - armMotion];
    } else if (obj.pose === 'sitting_thumbs_up') {
      rightHand = [26, -27];
    } else if (obj.pose === 'poking_head') {
      rightHand = [12, -62 + armMotion];
    } else if (obj.pose === 'stub_toe') {
      leftHand = [-24, -23];
      rightHand = [22, -24];
    }
    drawLine(ctx, obj.color, 4, [[0, shoulderY], leftHand]);
    drawLine(ctx, obj.color, 4, [[0, shoulderY], rightHand]);
    drawLine(ctx, obj.color, 4, [[0, hipY], [-12, 45]]);
    if (obj.pose === 'sitting_thumbs_up') {
      drawLine(ctx, obj.color, 4, [[0, hipY], [17, 31], [34, 31]]);
      drawLine(ctx, obj.color, 4, [[34, 31], [34, 13]]);
    } else if (obj.pose === 'zen_meditate') {
      drawLine(ctx, obj.color, 4, [[0, hipY], [-24, 34], [0, 34], [24, 34]]);
    } else if (obj.pose === 'stub_toe') {
      drawLine(ctx, obj.color, 4, [[0, hipY], [13, 45], [27, 44]]);
      ctx.fillStyle = '#E8879D';
      ctx.beginPath();
      ctx.arc(31, 44, 5 + Math.sin(time * 14) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawLine(ctx, obj.color, 4, [[0, hipY], [12, 45]]);
    }

    this.drawProp(ctx, obj.prop, obj.color, time);
    ctx.restore();
  }

  private drawProp(ctx: CanvasRenderingContext2D, prop: ActorSceneObject['prop'], color: string, time: number): void {
    if (!prop || prop === 'exposed_brain') return;
    const bob = Math.sin(time * 5) * 2;
    if (prop === 'probe' || prop === 'syringe') {
      drawLine(ctx, '#D7E4DE', 3, [[22, -55 + bob], [42, -73 + bob]]);
      drawLine(ctx, color, 3, [[40, -74 + bob], [47, -81 + bob]]);
      if (prop === 'syringe') drawLine(ctx, '#D7E4DE', 5, [[31, -65 + bob], [38, -71 + bob]]);
    } else if (prop === 'table_leg') {
      drawLine(ctx, '#C4B68C', 7, [[30, 20], [39, 48]]);
    } else if (prop === 'barbell') {
      drawLine(ctx, '#D7E4DE', 3, [[24, -28 + bob], [52, -28 + bob]]);
      drawLine(ctx, color, 6, [[29, -36 + bob], [29, -20 + bob]]);
      drawLine(ctx, color, 6, [[47, -36 + bob], [47, -20 + bob]]);
    } else if (prop === 'lightning') {
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath();
      ctx.moveTo(31, -70 + bob); ctx.lineTo(22, -55 + bob); ctx.lineTo(31, -55 + bob);
      ctx.lineTo(26, -42 + bob); ctx.lineTo(42, -60 + bob); ctx.lineTo(33, -60 + bob);
      ctx.closePath(); ctx.fill();
    } else if (prop === 'sweat') {
      ctx.fillStyle = '#7CC9EF';
      ctx.beginPath(); ctx.ellipse(19, -51 + bob, 4, 7, -0.5, 0, Math.PI * 2); ctx.fill();
    } else if (prop === 'anger_vein') {
      drawLine(ctx, '#D95F59', 3, [[11, -58 + bob], [15, -63 + bob], [20, -58 + bob], [25, -63 + bob]]);
    } else if (prop === 'question_marks') {
      ctx.fillStyle = '#F2C14E';
      ctx.font = '700 19px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('??', 35, -65 + bob);
    }
  }

  drawFx(ctx: CanvasRenderingContext2D, obj: FxSceneObject, time: number, scaleRef: number): void {
    const cycle = time % 1.5;
    const phase = cycle / 1.5;
    ctx.save();
    ctx.strokeStyle = obj.color;
    ctx.fillStyle = obj.color;
    ctx.lineWidth = Math.max(1, 3 * scaleRef);
    if (obj.fxType === 'pulse_rings') {
      for (let ring = 0; ring < 3; ring++) {
        const p = (phase + ring / 3) % 1;
        ctx.globalAlpha = 0.65 * (1 - p);
        ctx.beginPath(); ctx.arc(0, 0, (12 + p * 80) * scaleRef, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (obj.fxType === 'starburst') {
      const pulse = (0.9 + Math.sin(time * 8) * 0.1) * scaleRef;
      for (let ray = 0; ray < 16; ray++) {
        const angle = (ray / 16) * Math.PI * 2;
        const outer = (48 + (ray % 2) * 12) * pulse;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * 22 * scaleRef, Math.sin(angle) * 22 * scaleRef);
        ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.12;
      ctx.beginPath(); ctx.arc(0, 0, 22 * scaleRef, 0, Math.PI * 2); ctx.fill();
    } else if (obj.fxType === 'signal_flow') {
      ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.moveTo(-62 * scaleRef, 25 * scaleRef);
      ctx.bezierCurveTo(-15 * scaleRef, -35 * scaleRef, 15 * scaleRef, 35 * scaleRef, 62 * scaleRef, -25 * scaleRef);
      ctx.stroke();
      for (let dot = 0; dot < 5; dot++) {
        const p = (phase + dot / 5) % 1;
        const x = (-62 + p * 124) * scaleRef;
        const y = (25 - Math.sin(p * Math.PI) * 50) * scaleRef;
        ctx.globalAlpha = 0.35 + Math.sin(time * 12 + dot) * 0.25;
        ctx.beginPath(); ctx.arc(x, y, 4 * scaleRef, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.globalAlpha = 0.2 * (1 - Math.min(1, time / 0.45));
      ctx.beginPath(); ctx.arc(0, 0, (18 + phase * 36) * scaleRef, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawBadge(ctx: CanvasRenderingContext2D, obj: BadgeSceneObject, time: number, scaleRef: number): void {
    const entrance = spring(time);
    const slide = obj.animation === 'slide_up' ? (1 - Math.min(1, Math.max(0, time * 3))) * 28 : 0;
    const pop = Math.max(0.12, Math.min(1.12, entrance));
    const width = Math.max(155, Math.min(450, obj.label.length * 18 + 52)) * scaleRef;
    const height = 52 * scaleRef;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, time * 5 + 0.1);
    ctx.translate(0, slide * scaleRef);
    ctx.scale(pop, 0.92 + pop * 0.08);
    ctx.fillStyle = 'rgba(13, 20, 17, 0.92)';
    roundRect(ctx, -width / 2, -height / 2, width, height, height / 2);
    ctx.fill();
    ctx.strokeStyle = obj.color; ctx.lineWidth = 2 * scaleRef; ctx.stroke();
    ctx.fillStyle = '#F2F7F3';
    ctx.font = `800 ${Math.max(14, 21 * scaleRef)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(obj.label, 0, 0, width - 24 * scaleRef);
    ctx.restore();
  }

  drawDiagram(ctx: CanvasRenderingContext2D, obj: DiagramSceneObject, time: number, scaleRef: number): void {
    const s = 1.1 * scaleRef;
    const pulse = 0.85 + Math.sin(time * 2.8) * 0.08;
    ctx.save();
    ctx.scale(s * Math.max(0.1, obj.scaleX), s * Math.max(0.1, obj.scaleY));
    ctx.strokeStyle = obj.color; ctx.fillStyle = obj.color; ctx.lineWidth = 3;
    if (obj.diagramType === 'brain_layers') {
      for (let i = 0; i < 4; i++) {
        ctx.globalAlpha = 0.32 + Math.sin(time * 2 + i * 0.4) * 0.09;
        ctx.beginPath(); ctx.ellipse(0, 0, (32 + i * 9) * pulse, (25 + i * 7) * pulse, 0, Math.PI * 0.08, Math.PI * 1.92); ctx.stroke();
      }
      ctx.globalAlpha = 0.8;
      drawLine(ctx, obj.color, 2, [[-24, 0], [-9, -10], [0, 1], [10, -8], [23, 3]]);
    } else if (obj.diagramType === 'nerve_pathway') {
      const branches = [[0, 0, -27, -22], [0, 0, 30, -24], [0, 0, -34, 18], [0, 0, 32, 22], [-27, -22, -43, -30], [30, -24, 43, -33]] as const;
      ctx.globalAlpha = 0.65;
      branches.forEach(([x1, y1, x2, y2]) => drawLine(ctx, obj.color, 2.5, [[x1, y1], [x2, y2]]));
      for (let i = 0; i < 6; i++) {
        const p = (time * 0.8 + i / 6) % 1;
        ctx.globalAlpha = 0.45 + Math.sin(time * 9 + i) * 0.35;
        ctx.beginPath(); ctx.arc(Math.sin(i * 1.7) * 36 * p, Math.cos(i * 2.3) * 28 * p, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.arc(0, 0, 33, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(23, 24); ctx.lineTo(48, 48); ctx.stroke();
      const sweep = time * 1.6;
      ctx.globalAlpha = 0.18 + (Math.sin(time * 2.3) + 1) * 0.08;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 31, sweep - 0.48, sweep + 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.55; ctx.strokeStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sweep) * 31, Math.sin(sweep) * 31);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawCompare(
    ctx: CanvasRenderingContext2D,
    obj: CompareSceneObject,
    time: number,
    w: number,
    h: number,
    scaleRef: number,
  ): void {
    const portrait = h > w;
    const cardW = portrait ? Math.min(w * 0.84, 700 * scaleRef) : Math.min(w * 0.37, 700 * scaleRef);
    const cardH = portrait ? 112 * scaleRef : 180 * scaleRef;
    const cards = [
      { title: obj.leftTitle, description: obj.leftDescription, x: portrait ? 0 : -cardW * 0.55, y: portrait ? -cardH * 0.6 : 0, delay: 0 },
      { title: obj.rightTitle, description: obj.rightDescription, x: portrait ? 0 : cardW * 0.55, y: portrait ? cardH * 0.6 : 0, delay: 0.12 },
    ];
    for (const card of cards) {
      const t = Math.max(0, time - card.delay);
      const pop = Math.max(0.08, Math.min(1.1, spring(t)));
      const offset = (1 - Math.min(1, t * 3)) * 22 * scaleRef;
      ctx.save();
      ctx.translate(card.x, card.y + offset);
      ctx.globalAlpha *= Math.min(1, t * 5 + 0.1);
      ctx.scale(pop, pop);
      ctx.fillStyle = 'rgba(20, 31, 26, 0.94)';
      roundRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 14 * scaleRef);
      ctx.fill(); ctx.strokeStyle = obj.color; ctx.lineWidth = 2 * scaleRef; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = obj.color; ctx.font = `800 ${Math.max(15, 25 * scaleRef)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(card.title, 0, -cardH * 0.22, cardW - 24 * scaleRef);
      ctx.fillStyle = '#EAF0EC'; ctx.font = `500 ${Math.max(12, 19 * scaleRef)}px "DM Sans", sans-serif`;
      ctx.fillText(card.description, 0, cardH * 0.15, cardW - 28 * scaleRef);
      ctx.restore();
    }
  }
}
