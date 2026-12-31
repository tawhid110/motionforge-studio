import { generateCaptionsFromSceneNarrations } from '../../shared/captions/subtitleParser';
import { createDefaultCaptionStyle, createDefaultTracks } from '../../shared/presets/defaultProject';
import { computeProjectDuration } from '../../shared/storage/projectValidation';
import type { Project, Scene } from '../../shared/types/project';

export interface ShowcaseTemplateDefinition {
  id: string;
  name: string;
  shortTitle: string;
  tagline: string;
  category: string;
  ratioLabel: '16:9' | '9:16' | '1:1';
  durationSec: number;
  engineLabel: string;
  accentColor: string;
  buildProject: () => Project;
}

export function finalizeShowcaseProject(params: {
  idPrefix: string;
  name: string;
  width: number;
  height: number;
  accentColor: string;
  thumbnailLabel: string;
  scenes: Scene[];
}): Project {
  const now = new Date().toISOString();
  return {
    projectId: `${params.idPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: params.name,
    version: 1,
    fps: 30,
    width: params.width,
    height: params.height,
    duration: computeProjectDuration(params.scenes),
    createdAt: now,
    updatedAt: now,
    thumbnailAccent: params.accentColor,
    thumbnailLabel: params.thumbnailLabel,
    scenes: params.scenes,
    tracks: createDefaultTracks(),
    assets: [],
    audioClips: [],
    captions: generateCaptionsFromSceneNarrations(params.scenes),
    captionStyle: createDefaultCaptionStyle(),
    settings: {
      stylePresetId: 'scientific_explainer',
      previewQuality: 'normal',
      snapToGrid: true,
      snapInterval: 0.5,
      burnInCaptions: true,
    },
  };
}
