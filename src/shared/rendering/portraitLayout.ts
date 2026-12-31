import type {
  CaptionCue,
  CaptionStyle,
  EducationalSceneObject,
  Scene,
} from '../types/project';

/**
 * Reference aspect ratio used when compensating narrow portrait viewports (height > width)
 * so 3D models scaled at 1.0 stay comfortably framed inside left/right edges even during CAMERA ZOOM_IN.
 */
export const PORTRAIT_REFERENCE_ASPECT = 1.28;
export const MAX_PORTRAIT_DISTANCE_SCALE = 2.55;

export interface PortraitCameraAdjustment {
  position: [number, number, number];
  distanceScale: number;
  orthoFrustumScale: number;
}

/**
 * When canvas height > width (e.g. 9:16), pulls the camera radially back from its target
 * so the horizontal frustum stays wide enough to frame standard SCALE 1.0 3D models without clipping.
 */
export function computePortraitCameraAdjustment(
  position: [number, number, number],
  target: [number, number, number],
  width: number,
  height: number,
): PortraitCameraAdjustment {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const aspect = safeW / safeH;

  if (aspect >= 1) {
    return {
      position: [...position] as [number, number, number],
      distanceScale: 1,
      orthoFrustumScale: 1,
    };
  }

  const distanceScale = Math.min(
    MAX_PORTRAIT_DISTANCE_SCALE,
    Math.max(1, PORTRAIT_REFERENCE_ASPECT / Math.max(0.25, aspect)),
  );

  const dx = position[0] - target[0];
  const dy = position[1] - target[1];
  const dz = position[2] - target[2];

  return {
    position: [
      target[0] + dx * distanceScale,
      target[1] + dy * distanceScale,
      target[2] + dz * distanceScale,
    ],
    distanceScale,
    orthoFrustumScale: distanceScale,
  };
}

/**
 * Normalizes caption copy so whitespace sequences collapse to a single ASCII space
 * without ever dropping spaces between words.
 */
export function normalizeCaptionText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00A0\u2007\u202F\t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/ {2,}/g, ' ')
    .trim();
}

/**
 * Pure word-wrapping routine that preserves explicit single spaces between words and
 * honors line breaks without ever concatenating adjacent words.
 */
export function wrapTextWithMeasure(
  text: string,
  maxWidth: number,
  measureWidth: (candidate: string) => number,
): string[] {
  const normalized = normalizeCaptionText(text);
  if (!normalized) return [''];

  const paragraphs = normalized.split('\n');
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.split(' ').filter(Boolean);
    if (words.length === 0) continue;

    let current = '';
    for (const word of words) {
      if (!current) {
        current = word;
        continue;
      }
      const candidate = `${current} ${word}`;
      if (measureWidth(candidate) > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) {
      lines.push(current);
    }
  }

  return lines.length > 0 ? lines : [''];
}

export interface CaptionBoxLayout {
  activeCue: CaptionCue;
  lines: string[];
  fontSize: number;
  lineH: number;
  blockH: number;
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  anchorX: number;
  anchorY: number;
  safeBottomY: number | undefined;
}

/**
 * Computes the exact bounding box of the active caption overlay and the safe Y ceiling
 * above bottom captions so callout cards never render behind subtitles.
 */
export function computeCaptionBoxLayout(
  cues: CaptionCue[],
  style: CaptionStyle,
  globalTimeSec: number,
  w: number,
  h: number,
  measureWidth: (candidate: string, fontSize: number) => number,
): CaptionBoxLayout | null {
  if (!style.enabled || cues.length === 0) return null;
  const activeCue = cues.find((c) => globalTimeSec >= c.start && globalTimeSec <= c.end);
  if (!activeCue) return null;

  const scaleRef = Math.min(w, h) / 1080;
  const fontSize = Math.max(14, style.fontSize * scaleRef);
  const maxW = w * 0.84;
  const lines = wrapTextWithMeasure(activeCue.text, maxW, (candidate) => measureWidth(candidate, fontSize));
  const lineH = fontSize * 1.32;
  const blockH = lines.length * lineH;
  const maxLineW = Math.min(
    maxW,
    Math.max(...lines.map((line) => measureWidth(line, fontSize)), 80 * scaleRef),
  );

  const anchorY =
    style.position === 'top' ? h * 0.12 : style.position === 'center' ? h * 0.5 : h * 0.87;
  const anchorX =
    style.textAlign === 'left' ? w * 0.1 : style.textAlign === 'right' ? w * 0.9 : w * 0.5;

  const padX = 22 * scaleRef;
  const padY = 12 * scaleRef;
  const boxW = maxLineW + padX * 2;
  const boxH = blockH + padY * 2;
  const boxX =
    style.textAlign === 'left'
      ? anchorX - padX
      : style.textAlign === 'right'
        ? anchorX - maxLineW - padX
        : anchorX - maxLineW / 2 - padX;
  const rawBoxY = anchorY - blockH / 2 - padY;
  // Keep bottom captions comfortably inside the bottom frame edge even with 3+ wrapped lines
  const bottomPadding = Math.max(16, 28 * scaleRef);
  const boxY =
    style.position === 'bottom'
      ? Math.min(rawBoxY, h - boxH - bottomPadding)
      : Math.max(12 * scaleRef, rawBoxY);
  const clampedAnchorY = boxY + padY + blockH / 2;

  const safeGap = Math.max(20, 28 * scaleRef);
  const safeBottomY = style.position === 'bottom' ? Math.max(0, boxY - safeGap) : undefined;

  return {
    activeCue,
    lines,
    fontSize,
    lineH,
    blockH,
    boxX,
    boxY,
    boxW,
    boxH,
    anchorX,
    anchorY: clampedAnchorY,
    safeBottomY,
  };
}

/**
 * Computes safe screen coordinates for educational cards (especially CALLOUT & LOWER_THIRD)
 * so they never clip horizontally on 9:16 canvases and shift upward above active bottom captions.
 */
export function computeEducationalCardPosition(params: {
  educationalKind: EducationalSceneObject['educationalKind'];
  px: number;
  py: number;
  scaleX: number;
  scaleY: number;
  canvasW: number;
  canvasH: number;
  scaleRef: number;
  captionSafeBottomY?: number;
}): { px: number; py: number } {
  const { educationalKind, scaleX, scaleY, canvasW, canvasH, scaleRef, captionSafeBottomY } = params;
  let { px, py } = params;
  const absScaleX = Math.max(0.1, Math.abs(scaleX));
  const absScaleY = Math.max(0.1, Math.abs(scaleY));

  let cardW = 0;
  let cardH = 0;
  let leftAligned = false;

  if (educationalKind === 'callout_bubble' || educationalKind === 'label') {
    cardW = Math.min(canvasW * 0.88, 620 * scaleRef) * absScaleX;
    cardH = 128 * scaleRef * absScaleY;
  } else if (educationalKind === 'lower_third') {
    cardW = Math.min(canvasW * 0.84, 980 * scaleRef) * absScaleX;
    cardH = 140 * scaleRef * absScaleY;
    leftAligned = true;
  } else if (educationalKind === 'anatomical_label') {
    cardW = Math.min(canvasW * 0.86, 300 * scaleRef) * absScaleX;
    cardH = 92 * scaleRef * absScaleY;
  } else {
    return { px, py };
  }

  const edgeMargin = Math.max(12, 20 * scaleRef);

  if (leftAligned) {
    px = Math.max(edgeMargin, Math.min(canvasW - cardW - edgeMargin, px));
  } else {
    const halfW = cardW / 2;
    px = Math.max(halfW + edgeMargin, Math.min(canvasW - halfW - edgeMargin, px));
  }

  const halfH = cardH / 2;
  const maxBottomY =
    typeof captionSafeBottomY === 'number'
      ? Math.min(canvasH - edgeMargin, captionSafeBottomY)
      : canvasH - edgeMargin;

  if (py + halfH > maxBottomY) {
    py = Math.max(halfH + edgeMargin, maxBottomY - halfH);
  }

  return { px, py };
}

/**
 * Determines whether a callout / anatomical label should draw a pointer leader line.
 * On text-only scenes (no active 3D model and no active non-text visual target),
 * returns false so callouts render as clean cards without stray arrows pointing into empty space.
 */
export function shouldDrawCalloutPointer(
  scene: Scene,
  obj: EducationalSceneObject,
  localTimeSec: number,
  hiddenTrackIds: Set<string>,
): boolean {
  if (obj.educationalKind !== 'callout_bubble' && obj.educationalKind !== 'anatomical_label') {
    return false;
  }
  if (typeof obj.targetX !== 'number' || typeof obj.targetY !== 'number') {
    return false;
  }
  if (!Number.isFinite(obj.targetX) || !Number.isFinite(obj.targetY)) {
    return false;
  }

  const hasActiveVisualTarget = scene.objects.some((candidate) => {
    if (candidate.id === obj.id) return false;
    if (!candidate.visible || hiddenTrackIds.has(candidate.trackId)) return false;
    if (localTimeSec < candidate.start || localTimeSec > candidate.start + candidate.duration) {
      return false;
    }
    return (
      candidate.kind === 'model3d' ||
      candidate.kind === 'shape' ||
      candidate.kind === 'image' ||
      candidate.kind === 'video'
    );
  });

  return hasActiveVisualTarget;
}
