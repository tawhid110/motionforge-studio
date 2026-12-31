import { CAMERA_MAP, MOTION_PRESET_MAP, TEXT_ANIM_MAP } from './mappings';
import { ensureInScene, type PseudocodeParseState } from './state';

export function processMotionCommand(
  state: PseudocodeParseState,
  command: string,
  tokens: string[],
  line: number,
): boolean {
  if (command === 'ROTATE') {
    if (!ensureInScene(state, line, command)) return true;
    const axis = (tokens[1] ?? '').toUpperCase();
    const degrees = Number(tokens[2]);
    if (!['X', 'Y', 'Z'].includes(axis) || !Number.isFinite(degrees)) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: 'ROTATE syntax: ROTATE X|Y|Z <degrees> [DURATION <seconds>].',
      });
      return true;
    }
    let duration = state.activeScene!.duration;
    const durationIndex = tokens.findIndex((token) => token.toUpperCase() === 'DURATION');
    if (durationIndex !== -1) {
      const parsedDuration = Number(tokens[durationIndex + 1]);
      if (Number.isFinite(parsedDuration) && parsedDuration > 0) {
        duration = Math.min(state.activeScene!.duration, parsedDuration);
      }
    }
    const target =
      [...state.activeScene!.objects].reverse().find((object) => object.kind === 'model3d') ??
      state.activeScene!.objects[state.activeScene!.objects.length - 1];
    if (!target) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: 'ROTATE must follow a MODEL, SHAPE, or TEXT instruction in the same scene.',
      });
      return true;
    }
    const property = axis === 'X' ? 'rotationX' : axis === 'Y' ? 'rotationY' : 'rotationZ';
    target.keyframes.push(
      { id: `kf_${line}_0`, time: 0, property, value: 0, easing: 'linear' },
      { id: `kf_${line}_1`, time: duration, property, value: degrees, easing: 'ease_in_out' },
    );
    return true;
  }

  if (command === 'ANIMATE') {
    if (!ensureInScene(state, line, command)) return true;
    const targetKind = (tokens[1] ?? '').toUpperCase();
    const effectKey = (tokens[2] ?? '').toUpperCase();
    let duration = 1.5;
    const durationIndex = tokens.findIndex((token) => token.toUpperCase() === 'DURATION');
    if (durationIndex !== -1) {
      const parsedDuration = Number(tokens[durationIndex + 1]);
      if (!Number.isFinite(parsedDuration) || parsedDuration <= 0) {
        state.diagnostics.push({
          line,
          severity: 'error',
          message: 'ANIMATE DURATION must be a positive number.',
        });
        return true;
      }
      duration = Math.min(state.activeScene!.duration, parsedDuration);
    }

    if (targetKind === 'TEXT') {
      const lastText = [...state.activeScene!.objects].reverse().find((object) => object.kind === 'text');
      if (!lastText || lastText.kind !== 'text') {
        state.diagnostics.push({
          line,
          severity: 'error',
          message: 'ANIMATE TEXT requires a preceding TEXT instruction in this scene.',
        });
        return true;
      }
      const mappedText = TEXT_ANIM_MAP[effectKey];
      const mappedMotion = MOTION_PRESET_MAP[effectKey];
      if (!mappedText && !mappedMotion) {
        state.diagnostics.push({
          line,
          severity: 'error',
          message: `Unknown text animation "${tokens[2] ?? ''}". Allowed: FADE_IN, TYPEWRITER, WORD_REVEAL, LETTER_REVEAL, POP_UP, FLOATING, TRACKING, HIGHLIGHT.`,
        });
        return true;
      }
      if (mappedText) lastText.textAnimation = mappedText;
      if (effectKey === 'FADE_IN') {
        lastText.keyframes.push(
          { id: `kf_${line}_op0`, time: 0, property: 'opacity', value: 0, easing: 'linear' },
          { id: `kf_${line}_op1`, time: duration, property: 'opacity', value: 1, easing: 'ease_out' },
        );
      } else if (mappedMotion) {
        lastText.motionPreset = mappedMotion;
      }
    } else {
      const lastObject = state.activeScene!.objects[state.activeScene!.objects.length - 1];
      if (!lastObject) {
        state.diagnostics.push({
          line,
          severity: 'error',
          message: 'ANIMATE requires a preceding element in this scene.',
        });
        return true;
      }
      const mappedMotion = MOTION_PRESET_MAP[effectKey];
      if (!mappedMotion) {
        state.diagnostics.push({
          line,
          severity: 'error',
          message: `Unknown animation preset "${tokens[2] ?? ''}".`,
        });
        return true;
      }
      lastObject.motionPreset = mappedMotion;
    }
    return true;
  }

  if (command === 'CAMERA') {
    if (!ensureInScene(state, line, command)) return true;
    const movementKey = (tokens[1] ?? '').toUpperCase();
    const movement = CAMERA_MAP[movementKey];
    if (!movement) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: `Unknown CAMERA movement "${tokens[1] ?? ''}". Allowed: ZOOM_IN, SLOW_PUSH_IN, ORBIT_360, PAN_LEFT_TO_RIGHT, TOP_DOWN_TILT, STATIC.`,
      });
      return true;
    }
    state.activeScene!.camera.movement = movement;
    const durationIndex = tokens.findIndex((token) => token.toUpperCase() === 'DURATION');
    if (durationIndex !== -1 && movementKey === 'ZOOM_IN') {
      const duration = Number(tokens[durationIndex + 1]);
      if (Number.isFinite(duration) && duration > 0) {
        state.activeScene!.camera.keyframes.push(
          { id: `kf_cam_${line}_0`, time: 0, property: 'cameraZ', value: 5.4, easing: 'linear' },
          {
            id: `kf_cam_${line}_1`,
            time: Math.min(state.activeScene!.duration, duration),
            property: 'cameraZ',
            value: 3.6,
            easing: 'ease_in_out',
          },
        );
      }
    }
    const fovIndex = tokens.findIndex((token) => token.toUpperCase() === 'FOV');
    if (fovIndex !== -1) {
      const fov = Number(tokens[fovIndex + 1]);
      if (Number.isFinite(fov) && fov >= 20 && fov <= 90) state.activeScene!.camera.fov = fov;
    }
    return true;
  }
  return false;
}
