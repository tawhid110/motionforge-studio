import { getStylePreset } from '../../../shared/presets/stylePresets';
import { sanitizeText } from '../../../shared/storage/projectValidation';
import type {
  ActorFace,
  ActorPose,
  ActorProp,
  KineticDiagramType,
  KineticFxType,
  SceneObject,
} from '../../../shared/types/project';
import { isHexColor, parseCoords, unquote } from './mappings';
import { ensureInScene, type PseudocodeParseState } from './state';

const ACTOR_POSES: ActorPose[] = [
  'idle', 'sitting_thumbs_up', 'poking_head', 'stub_toe', 'zen_meditate',
  'panicking', 'pointing', 'flexing',
];
const ACTOR_FACES: ActorFace[] = ['neutral', 'smug', 'panicked', 'zen', 'angry', 'shocked', 'deadpan'];
const ACTOR_PROPS: ActorProp[] = [
  'exposed_brain', 'probe', 'syringe', 'table_leg', 'barbell', 'lightning',
  'sweat', 'anger_vein', 'question_marks',
];
const FX_TYPES: KineticFxType[] = ['pulse_rings', 'starburst', 'screen_shake', 'signal_flow'];
const DIAGRAM_TYPES: KineticDiagramType[] = ['brain_layers', 'nerve_pathway', 'magnifying_scan'];

function optionValue(tokens: string[], option: string): string | undefined {
  const index = tokens.findIndex((token) => token.toUpperCase() === option);
  return index < 0 ? undefined : tokens[index + 1];
}

function parsePlacement(
  state: PseudocodeParseState,
  tokens: string[],
  line: number,
  defaults: [number, number],
): { x: number; y: number; scale: number; color: string; start: number } {
  const scene = state.activeScene!;
  let [x, y] = defaults;
  let scale = 1;
  let color = getStylePreset(state.stylePresetId).accentColor;
  let start = 0;
  const atIndex = tokens.findIndex((token) => token.toUpperCase() === 'AT');
  if (atIndex !== -1) {
    const coordinates = parseCoords(tokens[atIndex + 1]);
    if (coordinates) [x, y] = coordinates;
    else state.diagnostics.push({ line, severity: 'error', message: `Invalid AT coordinates "${tokens[atIndex + 1] ?? ''}". Use x,y.` });
  }
  const scaleToken = optionValue(tokens, 'SCALE');
  if (scaleToken !== undefined) {
    const parsedScale = Number(scaleToken);
    if (Number.isFinite(parsedScale) && parsedScale >= 0.1 && parsedScale <= 5) scale = parsedScale;
    else state.diagnostics.push({ line, severity: 'error', message: 'SCALE must be between 0.1 and 5.' });
  }
  const colorToken = optionValue(tokens, 'COLOR');
  if (colorToken !== undefined) {
    const parsedColor = unquote(colorToken) ?? colorToken;
    if (isHexColor(parsedColor)) color = parsedColor;
    else state.diagnostics.push({ line, severity: 'error', message: `Invalid COLOR "${parsedColor}".` });
  }
  const delayToken = optionValue(tokens, 'DELAY');
  if (delayToken !== undefined) {
    const delay = Number(delayToken);
    if (Number.isFinite(delay) && delay >= 0 && delay < scene.duration) start = delay;
    else state.diagnostics.push({ line, severity: 'error', message: 'DELAY must be non-negative and shorter than the scene duration.' });
  }
  return { x, y, scale, color, start };
}

function makeBase(
  state: PseudocodeParseState,
  command: string,
  name: string,
  placement: ReturnType<typeof parsePlacement>,
  scale = 1,
) {
  const scene = state.activeScene!;
  const index = scene.objects.length + 1;
  return {
    id: `obj_code_${command.toLowerCase()}_${state.scenes.length + 1}_${index}`,
    name: sanitizeText(name, command, 80),
    trackId: 'track_2d',
    start: placement.start,
    duration: Math.max(0.01, scene.duration - placement.start),
    visible: true,
    locked: false,
    x: placement.x,
    y: placement.y,
    z: 0,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0,
    scaleX: scale,
    scaleY: scale,
    scaleZ: scale,
    opacity: 1,
    color: placement.color,
    motionPreset: 'spring' as const,
    keyframes: [],
  };
}

function requiredCoordinates(state: PseudocodeParseState, tokens: string[], line: number): boolean {
  const atIndex = tokens.findIndex((token) => token.toUpperCase() === 'AT');
  if (atIndex !== -1 && parseCoords(tokens[atIndex + 1])) return true;
  state.diagnostics.push({ line, severity: 'error', message: 'AT coordinates are required in x,y form.' });
  return false;
}

export function processKineticCommand(
  state: PseudocodeParseState,
  command: string,
  tokens: string[],
  line: number,
): boolean {
  if (!['ACTOR', 'FX', 'BADGE', 'DIAGRAM', 'COMPARE'].includes(command)) return false;
  if (!ensureInScene(state, line, command)) return true;

  if (command === 'COMPARE') {
    const vsIndex = tokens.findIndex((token) => token.toUpperCase() === 'VS');
    const values = [unquote(tokens[1]), unquote(tokens[2]), unquote(tokens[vsIndex + 1]), unquote(tokens[vsIndex + 2])];
    if (vsIndex < 3 || values.some((value) => !value)) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: 'COMPARE requires two quoted titles and descriptions: COMPARE "Title" "Description" VS "Title" "Description".',
      });
      return true;
    }
    const placement = parsePlacement(state, tokens, line, [50, 49]);
    const [leftTitle, leftDescription, rightTitle, rightDescription] = values as [string, string, string, string];
    const object: SceneObject = {
      ...makeBase(state, command, 'Comparison', placement),
      kind: 'compare',
      leftTitle: sanitizeText(leftTitle, 'Left', 80),
      leftDescription: sanitizeText(leftDescription, '', 180),
      rightTitle: sanitizeText(rightTitle, 'Right', 80),
      rightDescription: sanitizeText(rightDescription, '', 180),
    };
    state.activeScene!.objects.push(object);
    return true;
  }

  const label = unquote(tokens[1]) ?? tokens[1] ?? '';
  if (command === 'ACTOR') {
    const pose = optionValue(tokens, 'POSE')?.toLowerCase() as ActorPose | undefined;
    const face = optionValue(tokens, 'FACE')?.toLowerCase() as ActorFace | undefined;
    if (!unquote(tokens[1]) || !pose || !ACTOR_POSES.includes(pose) || !face || !ACTOR_FACES.includes(face)) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: `ACTOR requires a quoted id, POSE (${ACTOR_POSES.join(', ')}) and FACE (${ACTOR_FACES.join(', ')}).`,
      });
      return true;
    }
    if (!requiredCoordinates(state, tokens, line)) return true;
    const propToken = optionValue(tokens, 'PROP');
    const prop = propToken?.toLowerCase() as ActorProp | undefined;
    if (propToken && !ACTOR_PROPS.includes(prop!)) {
      state.diagnostics.push({ line, severity: 'error', message: `Unknown ACTOR PROP "${propToken}". Allowed: ${ACTOR_PROPS.join(', ')}.` });
      return true;
    }
    const placement = parsePlacement(state, tokens, line, [50, 58]);
    state.activeScene!.objects.push({
      ...makeBase(state, command, label, placement, placement.scale),
      kind: 'actor',
      actorId: sanitizeText(label, 'actor', 50),
      pose,
      face,
      prop,
    });
    return true;
  }

  if (command === 'FX') {
    const fxType = label.toLowerCase() as KineticFxType;
    if (!FX_TYPES.includes(fxType)) {
      state.diagnostics.push({ line, severity: 'error', message: `Unknown FX "${label}". Allowed: ${FX_TYPES.join(', ')}.` });
      return true;
    }
    if (!requiredCoordinates(state, tokens, line)) return true;
    const placement = parsePlacement(state, tokens, line, [50, 50]);
    state.activeScene!.objects.push({
      ...makeBase(state, command, fxType, placement),
      kind: 'fx',
      fxType,
    });
    return true;
  }

  if (command === 'BADGE') {
    const animation = (optionValue(tokens, 'ANIM')?.toLowerCase() ?? 'pop_spring') as 'pop_spring' | 'slide_up';
    if (!unquote(tokens[1]) || !['pop_spring', 'slide_up'].includes(animation)) {
      state.diagnostics.push({ line, severity: 'error', message: 'BADGE requires a quoted label and ANIM pop_spring or slide_up.' });
      return true;
    }
    if (!requiredCoordinates(state, tokens, line)) return true;
    const placement = parsePlacement(state, tokens, line, [50, 76]);
    state.activeScene!.objects.push({
      ...makeBase(state, command, label, placement),
      kind: 'badge',
      label: sanitizeText(label, 'Badge', 80),
      animation,
    });
    return true;
  }

  const diagramType = label.toLowerCase() as KineticDiagramType;
  if (!DIAGRAM_TYPES.includes(diagramType)) {
    state.diagnostics.push({ line, severity: 'error', message: `Unknown DIAGRAM "${label}". Allowed: ${DIAGRAM_TYPES.join(', ')}.` });
    return true;
  }
  if (!requiredCoordinates(state, tokens, line)) return true;
  const placement = parsePlacement(state, tokens, line, [50, 50]);
  state.activeScene!.objects.push({
    ...makeBase(state, command, diagramType, placement, placement.scale),
    kind: 'diagram',
    diagramType,
  });
  return true;
}
