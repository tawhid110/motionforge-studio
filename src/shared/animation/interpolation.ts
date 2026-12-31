import type { EasingType, Keyframe, KeyframeProperty, SceneObject } from '../types/project';

/**
 * Deterministic easing functions compatible with Remotion's timing curves.
 * Guarantees that identical frame/time inputs always yield identical visual output.
 */
export function applyEasing(t: number, easing: EasingType): number {
  const clamped = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'ease_in':
      return clamped * clamped * clamped;
    case 'ease_out': {
      const inv = 1 - clamped;
      return 1 - inv * inv * inv;
    }
    case 'ease_in_out':
      return clamped < 0.5
        ? 4 * clamped * clamped * clamped
        : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
    case 'linear':
    default:
      return clamped;
  }
}

/**
 * Remotion-style deterministic value interpolation across an input range.
 */
export function interpolateRange(
  value: number,
  inputRange: [number, number],
  outputRange: [number, number],
  easing: EasingType = 'linear',
  clamp = true,
): number {
  const [inMin, inMax] = inputRange;
  const [outMin, outMax] = outputRange;
  if (Math.abs(inMax - inMin) < 1e-6) {
    return outMax;
  }
  let rawT = (value - inMin) / (inMax - inMin);
  if (clamp) {
    rawT = Math.max(0, Math.min(1, rawT));
  }
  const easedT = applyEasing(rawT, easing);
  return outMin + (outMax - outMin) * easedT;
}

/**
 * Deterministic critically-damped / under-damped spring curve matching Remotion's spring() semantics.
 */
export function evaluateSpring(
  elapsedSec: number,
  options: { stiffness?: number; damping?: number; mass?: number } = {},
): number {
  if (elapsedSec <= 0) return 0;
  const stiffness = options.stiffness ?? 140;
  const damping = options.damping ?? 16;
  const mass = options.mass ?? 1;
  const omega0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));

  if (zeta < 1) {
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * omega0 * elapsedSec);
    const value =
      1 -
      decay *
        (Math.cos(omegaD * elapsedSec) + (zeta * omega0 / omegaD) * Math.sin(omegaD * elapsedSec));
    return elapsedSec > 3 ? 1 : value;
  }
  const decay = Math.exp(-omega0 * elapsedSec);
  return 1 - decay * (1 + omega0 * elapsedSec);
}

/**
 * Evaluates a single keyframed property at a deterministic local time (in seconds).
 */
export function evaluateKeyframes(
  keyframes: Keyframe[],
  property: KeyframeProperty,
  time: number,
  fallbackValue: number,
): number {
  const matching = keyframes
    .filter((kf) => kf.property === property)
    .sort((a, b) => a.time - b.time);

  if (matching.length === 0) {
    return fallbackValue;
  }
  if (time <= matching[0].time) {
    return matching[0].value;
  }
  const last = matching[matching.length - 1];
  if (time >= last.time) {
    return last.value;
  }

  for (let i = 0; i < matching.length - 1; i++) {
    const curr = matching[i];
    const next = matching[i + 1];
    if (time >= curr.time && time <= next.time) {
      return interpolateRange(time, [curr.time, next.time], [curr.value, next.value], next.easing);
    }
  }
  return fallbackValue;
}

export interface EvaluatedObjectTransform {
  x: number;
  y: number;
  z: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  opacity: number;
}

/**
 * Computes the exact deterministic transform of any SceneObject at `sceneLocalTime`.
 */
export function evaluateObjectAtTime(
  obj: SceneObject,
  sceneLocalTime: number,
): EvaluatedObjectTransform {
  const clipTime = Math.max(0, sceneLocalTime - obj.start);
  const kfs = obj.keyframes ?? [];

  let x = evaluateKeyframes(kfs, 'x', clipTime, obj.x);
  let y = evaluateKeyframes(kfs, 'y', clipTime, obj.y);
  const z = evaluateKeyframes(kfs, 'z', clipTime, obj.z);
  const rotationX = evaluateKeyframes(kfs, 'rotationX', clipTime, obj.rotationX);
  const rotationY = evaluateKeyframes(kfs, 'rotationY', clipTime, obj.rotationY);
  let rotationZ = evaluateKeyframes(kfs, 'rotationZ', clipTime, obj.rotationZ);
  const uniformScale = evaluateKeyframes(kfs, 'scale', clipTime, 1);
  let scaleX = obj.scaleX * uniformScale;
  let scaleY = obj.scaleY * uniformScale;
  const scaleZ = obj.scaleZ * uniformScale;
  let opacity = evaluateKeyframes(kfs, 'opacity', clipTime, obj.opacity);

  const introDuration = Math.min(0.8, Math.max(0.25, obj.duration * 0.25));
  const outroStart = Math.max(introDuration, obj.duration - 0.35);

  switch (obj.motionPreset) {
    case 'fade': {
      const fadeIn = interpolateRange(clipTime, [0, introDuration], [0, 1], 'ease_out');
      const fadeOut =
        clipTime > outroStart
          ? interpolateRange(clipTime, [outroStart, obj.duration], [1, 0], 'ease_in')
          : 1;
      opacity *= fadeIn * fadeOut;
      break;
    }
    case 'slide': {
      const offset = interpolateRange(clipTime, [0, introDuration], [8, 0], 'ease_out');
      y += offset;
      opacity *= interpolateRange(clipTime, [0, introDuration * 0.8], [0, 1], 'ease_out');
      break;
    }
    case 'zoom': {
      const s = interpolateRange(clipTime, [0, introDuration], [0.78, 1], 'ease_out');
      scaleX *= s;
      scaleY *= s;
      opacity *= interpolateRange(clipTime, [0, introDuration * 0.7], [0, 1], 'ease_out');
      break;
    }
    case 'scale': {
      const pulse = 1 + Math.sin(clipTime * Math.PI * 0.9) * 0.04;
      scaleX *= pulse;
      scaleY *= pulse;
      break;
    }
    case 'spring': {
      const sp = evaluateSpring(clipTime, { stiffness: 170, damping: 14 });
      scaleX *= Math.max(0.01, sp);
      scaleY *= Math.max(0.01, sp);
      opacity *= Math.min(1, clipTime / 0.2);
      break;
    }
    case 'bounce': {
      const sp = evaluateSpring(clipTime, { stiffness: 210, damping: 10 });
      y -= (1 - sp) * 10;
      opacity *= Math.min(1, clipTime / 0.18);
      break;
    }
    case 'pan': {
      x += interpolateRange(clipTime, [0, obj.duration], [-3, 3], 'ease_in_out');
      break;
    }
    case 'rotate': {
      rotationZ += clipTime * 22;
      break;
    }
    case 'path_animation': {
      x += Math.sin(clipTime * 1.4) * 2.5;
      y += Math.cos(clipTime * 1.4) * 1.8;
      break;
    }
    default:
      break;
  }

  return {
    x,
    y,
    z,
    rotationX,
    rotationY,
    rotationZ,
    scaleX,
    scaleY,
    scaleZ,
    opacity: Math.max(0, Math.min(1, opacity)),
  };
}

export function formatTimecode(seconds: number, fps = 30): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe - Math.floor(safe)) * fps);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}
