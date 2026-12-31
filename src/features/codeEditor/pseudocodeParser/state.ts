import { generateCaptionsFromSceneNarrations } from '../../../shared/captions/subtitleParser';
import { createDefaultCaptionStyle, createDefaultTracks } from '../../../shared/presets/demoProjects';
import { getStylePreset } from '../../../shared/presets/stylePresets';
import { computeProjectDuration } from '../../../shared/storage/projectValidation';
import type { AssetItem, Project, Scene, StylePresetId } from '../../../shared/types/project';
import type { ParseDiagnostic, ParsedCodeProjectResult } from '../types';

export interface PseudocodeParseState {
  diagnostics: ParseDiagnostic[];
  projectTitle: string;
  width: number;
  height: number;
  fps: 24 | 30 | 60;
  stylePresetId: StylePresetId;
  scenes: Scene[];
  activeScene: Scene | null;
  activeSceneStartLine: number;
  availableAssets: AssetItem[];
}

export function ensureInScene(state: PseudocodeParseState, line: number, command: string): boolean {
  if (!state.activeScene) {
    state.diagnostics.push({
      line,
      severity: 'error',
      message: `"${command}" must appear inside a SCENE ... END block.`,
    });
    return false;
  }
  return true;
}

export function finalizePseudocodeProject(state: PseudocodeParseState): ParsedCodeProjectResult {
  const { activeScene, activeSceneStartLine, diagnostics, scenes } = state;
  if (activeScene) {
    diagnostics.push({
      line: activeSceneStartLine,
      severity: 'error',
      message: `Unclosed SCENE "${activeScene.name}" opened on line ${activeSceneStartLine}. Add END to close the scene.`,
    });
  }

  if (scenes.length === 0 && !diagnostics.some((diagnostic) => diagnostic.severity === 'error')) {
    diagnostics.push({
      line: 1,
      severity: 'error',
      message: 'Add at least one SCENE "Name" DURATION 5 ... END block.',
    });
  }

  if (diagnostics.some((diagnostic) => diagnostic.severity === 'error')) {
    return { ok: false, project: null, diagnostics };
  }

  const finalizedScenes = scenes.map((scene) => {
    const has3d = scene.objects.some((object) => object.kind === 'model3d');
    const has2d = scene.objects.some((object) => object.kind !== 'model3d');
    return has3d && has2d ? { ...scene, engine: 'mixed' as const, sceneType: 'mixed_2d_3d' as const } : scene;
  });
  const now = new Date().toISOString();
  const preset = getStylePreset(state.stylePresetId);
  const project: Project = {
    projectId: `proj_code_${Date.now()}`,
    name: state.projectTitle,
    version: 1,
    fps: state.fps,
    width: state.width,
    height: state.height,
    duration: computeProjectDuration(finalizedScenes),
    createdAt: now,
    updatedAt: now,
    thumbnailAccent: preset.accentColor,
    thumbnailLabel: `${state.width > state.height ? '16:9' : state.width === state.height ? '1:1' : '9:16'} Code Production`,
    scenes: finalizedScenes,
    tracks: createDefaultTracks(),
    assets: finalizedScenes.flatMap((scene) =>
      scene.objects
        .map((object) => ('assetId' in object && object.assetId ? object.assetId : ''))
        .filter(Boolean),
    ),
    audioClips: [],
    captions: generateCaptionsFromSceneNarrations(finalizedScenes),
    captionStyle: createDefaultCaptionStyle(),
    settings: {
      stylePresetId: state.stylePresetId,
      previewQuality: 'normal',
      snapToGrid: true,
      snapInterval: 0.5,
      burnInCaptions: true,
    },
  };
  return { ok: true, project, diagnostics };
}
