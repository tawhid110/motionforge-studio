import { createDefaultStudioLights } from '../../../shared/presets/demoProjects';
import { getStylePreset } from '../../../shared/presets/stylePresets';
import { sanitizeText } from '../../../shared/storage/projectValidation';
import { TRANSITION_MAP, isHexColor, unquote } from './mappings';
import { ensureInScene, type PseudocodeParseState } from './state';

export function processSceneCommand(
  state: PseudocodeParseState,
  command: string,
  tokens: string[],
  line: number,
): boolean {
  if (command === 'SCENE') {
    if (state.activeScene) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: `Nested SCENE is not allowed. Close the scene opened at line ${state.activeSceneStartLine} with END first.`,
      });
      return true;
    }

    const sceneName = unquote(tokens[1]);
    if (!sceneName) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: 'SCENE requires a quoted name, e.g. SCENE "Introduction" DURATION 5.',
      });
      return true;
    }

    let duration = 5;
    const durationIndex = tokens.findIndex((token) => token.toUpperCase() === 'DURATION');
    if (durationIndex !== -1) {
      const parsedDuration = Number(tokens[durationIndex + 1]);
      if (!Number.isFinite(parsedDuration) || parsedDuration <= 0 || parsedDuration > 300) {
        state.diagnostics.push({
          line,
          severity: 'error',
          message: 'SCENE DURATION must be a positive number between 0.5 and 300 seconds.',
        });
      } else {
        duration = parsedDuration;
      }
    }

    const preset = getStylePreset(state.stylePresetId);
    state.activeScene = {
      id: `scene_code_${state.scenes.length + 1}`,
      name: sanitizeText(sceneName, `Scene ${state.scenes.length + 1}`, 80),
      duration,
      engine: '2d',
      sceneType: '2d_motion_graphics',
      backgroundColor: preset.backgroundColor,
      backgroundGradientTo: preset.backgroundGradientTo,
      narration: '',
      objects: [],
      camera: {
        type: 'perspective',
        position: [0, 0.25, 4.9],
        target: [0, 0, 0],
        fov: 42,
        movement: 'static',
        keyframes: [],
      },
      lights: createDefaultStudioLights(),
      transitionIn:
        state.scenes.length === 0 ? { type: 'cut', duration: 0 } : { type: 'cross_dissolve', duration: 0.5 },
      stylePresetId: state.stylePresetId,
    };
    state.activeSceneStartLine = line;
    return true;
  }

  if (command === 'END') {
    if (!state.activeScene) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: 'Unexpected END without a matching SCENE block.',
      });
    } else {
      state.scenes.push(state.activeScene);
      state.activeScene = null;
    }
    return true;
  }

  if (command === 'BACKGROUND') {
    if (!ensureInScene(state, line, command)) return true;
    const firstColor = unquote(tokens[1]) ?? tokens[1] ?? '';
    if (!isHexColor(firstColor)) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: `Invalid BACKGROUND hex color "${firstColor}". Expected 6-digit hex like "#FDF8EE".`,
      });
      return true;
    }
    state.activeScene!.backgroundColor = firstColor;
    state.activeScene!.backgroundGradientTo = undefined;
    state.activeScene!.backgroundSpotlight = undefined;
    state.activeScene!.backgroundParticleCount = undefined;
    const toIndex = tokens.findIndex((token) => token.toUpperCase() === 'TO');
    if (toIndex !== -1) {
      const secondColor = unquote(tokens[toIndex + 1]) ?? tokens[toIndex + 1] ?? '';
      if (isHexColor(secondColor)) {
        state.activeScene!.backgroundGradientTo = secondColor;
      } else {
        state.diagnostics.push({
          line,
          severity: 'error',
          message: `Invalid gradient hex color "${secondColor}" after TO.`,
        });
      }
    }
    const spotlightIndex = tokens.findIndex((token) => token.toUpperCase() === 'SPOTLIGHT');
    if (spotlightIndex !== -1) {
      const spotlight = unquote(tokens[spotlightIndex + 1]) ?? tokens[spotlightIndex + 1] ?? '';
      if (isHexColor(spotlight)) {
        state.activeScene!.backgroundSpotlight = spotlight;
      } else {
        state.diagnostics.push({
          line,
          severity: 'error',
          message: `Invalid SPOTLIGHT hex color "${spotlight}".`,
        });
      }
    }
    const particlesIndex = tokens.findIndex((token) => token.toUpperCase() === 'PARTICLES');
    if (particlesIndex !== -1) {
      const count = Number(tokens[particlesIndex + 1]);
      if (Number.isInteger(count) && count >= 0 && count <= 100) {
        state.activeScene!.backgroundParticleCount = count;
      } else {
        state.diagnostics.push({
          line,
          severity: 'error',
          message: 'BACKGROUND PARTICLES must be an integer between 0 and 100.',
        });
      }
    }
    return true;
  }

  if (command === 'TRANSITION') {
    if (!ensureInScene(state, line, command)) return true;
    const transitionKey = (unquote(tokens[1]) ?? tokens[1] ?? '').toUpperCase();
    const transitionType = TRANSITION_MAP[transitionKey];
    if (!transitionType) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: `Unknown TRANSITION "${tokens[1] ?? ''}". Allowed: CUT, FADE, CROSS_DISSOLVE, SLIDE_LEFT, SLIDE_RIGHT, ZOOM, WIPE.`,
      });
      return true;
    }
    let duration = 0.5;
    const durationIndex = tokens.findIndex((token) => token.toUpperCase() === 'DURATION');
    if (durationIndex !== -1) {
      const parsedDuration = Number(tokens[durationIndex + 1]);
      if (Number.isFinite(parsedDuration) && parsedDuration >= 0 && parsedDuration <= 5) {
        duration = parsedDuration;
      }
    }
    state.activeScene!.transitionIn = {
      type: transitionType,
      duration: transitionType === 'cut' ? 0 : duration,
    };
    return true;
  }

  if (command === 'NARRATION') {
    if (!ensureInScene(state, line, command)) return true;
    const text = unquote(tokens[1]);
    if (!text) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: 'NARRATION requires a quoted script string.',
      });
      return true;
    }
    state.activeScene!.narration = state.activeScene!.narration
      ? `${state.activeScene!.narration} ${sanitizeText(text, '', 800)}`
      : sanitizeText(text, '', 800);
    return true;
  }
  return false;
}
