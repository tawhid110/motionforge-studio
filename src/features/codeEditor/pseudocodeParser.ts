import type { AssetItem } from '../../shared/types/project';
import type { ParsedCodeProjectResult } from './types';
import { processMotionCommand } from './pseudocodeParser/motionCommands';
import { processProjectCommand } from './pseudocodeParser/projectCommands';
import { processSceneCommand } from './pseudocodeParser/sceneCommands';
import { finalizePseudocodeProject, type PseudocodeParseState } from './pseudocodeParser/state';
import { tokenizeLine } from './pseudocodeParser/mappings';
import { processVisualCommand } from './pseudocodeParser/visualCommands';
import { processKineticCommand } from './pseudocodeParser/kineticCommands';

export { convertScriptOutputToProject } from './pseudocodeParser/scriptOutputConverter';
export { serializeProjectToPseudocode } from './pseudocodeParser/serializer';

/**
 * Parses MotionForge Pseudocode into the unified Project schema and returns line-numbered diagnostics.
 */
export function parsePseudocodeToProject(
  source: string,
  availableAssets: AssetItem[] = [],
): ParsedCodeProjectResult {
  const state: PseudocodeParseState = {
    diagnostics: [],
    projectTitle: 'Pseudocode Production',
    width: 1080,
    height: 1920,
    fps: 30,
    stylePresetId: 'scientific_explainer',
    scenes: [],
    activeScene: null,
    activeSceneStartLine: 0,
    availableAssets,
  };

  const lines = source.replace(/\r\n/g, '\n').split('\n');
  for (let index = 0; index < lines.length; index++) {
    const rawLine = lines[index].trim();
    if (!rawLine || rawLine.startsWith('#') || rawLine.startsWith('//')) continue;
    const tokens = tokenizeLine(rawLine);
    if (tokens.length === 0) continue;

    const command = tokens[0].toUpperCase();
    const line = index + 1;
    if (
      processProjectCommand(state, command, tokens, line) ||
      processSceneCommand(state, command, tokens, line) ||
      processKineticCommand(state, command, tokens, line) ||
      processVisualCommand(state, command, tokens, line) ||
      processMotionCommand(state, command, tokens, line)
    ) {
      continue;
    }

    state.diagnostics.push({
      line,
      severity: 'error',
      message: `Unknown instruction "${tokens[0]}". Supported commands: PROJECT, FORMAT, FPS, STYLE, SCENE, BACKGROUND, TEXT, ANIMATE, SHAPE, CALLOUT, LOWER_THIRD, IMAGE, MODEL, ACTOR, FX, BADGE, DIAGRAM, COMPARE, ROTATE, CAMERA, TRANSITION, NARRATION, END.`,
    });
  }
  return finalizePseudocodeProject(state);
}
