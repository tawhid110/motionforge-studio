import { sanitizeText } from '../../../shared/storage/projectValidation';
import { getStylePreset } from '../../../shared/presets/stylePresets';
import type { StylePresetId } from '../../../shared/types/project';
import { FORMAT_MAP, unquote } from './mappings';
import type { PseudocodeParseState } from './state';

export function processProjectCommand(
  state: PseudocodeParseState,
  command: string,
  tokens: string[],
  line: number,
): boolean {
  if (command === 'PROJECT') {
    const title = unquote(tokens[1]);
    if (!title) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: 'PROJECT requires a quoted title, e.g. PROJECT "Eye Explainer".',
      });
    } else {
      state.projectTitle = sanitizeText(title, 'Pseudocode Production', 100);
    }
    return true;
  }

  if (command === 'FORMAT') {
    const rawFormat = (unquote(tokens[1]) ?? tokens[1] ?? '').toUpperCase();
    if (FORMAT_MAP[rawFormat]) {
      state.width = FORMAT_MAP[rawFormat].width;
      state.height = FORMAT_MAP[rawFormat].height;
    } else if (/^\d{3,4}X\d{3,4}$/.test(rawFormat)) {
      const [width, height] = rawFormat.split('X').map(Number);
      if (width >= 320 && width <= 4096 && height >= 320 && height <= 4096) {
        state.width = width;
        state.height = height;
      } else {
        state.diagnostics.push({
          line,
          severity: 'error',
          message: 'FORMAT dimensions must be between 320 and 4096 pixels.',
        });
      }
    } else {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: `Unsupported FORMAT "${tokens[1] ?? ''}". Use 9:16, 16:9, 1:1, 720p, or WIDTHxHEIGHT.`,
      });
    }
    return true;
  }

  if (command === 'FPS') {
    const fps = Number(tokens[1]);
    if (fps === 24 || fps === 30 || fps === 60) {
      state.fps = fps;
    } else {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: `Unsupported FPS "${tokens[1] ?? ''}". Allowed values are 24, 30, or 60.`,
      });
    }
    return true;
  }

  if (command === 'STYLE') {
    const value = (unquote(tokens[1]) ?? tokens[1] ?? '').toLowerCase() as StylePresetId;
    state.stylePresetId = getStylePreset(value).id;
    return true;
  }
  return false;
}
