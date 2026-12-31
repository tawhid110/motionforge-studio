import { generateCaptionsFromSceneNarrations } from '../captions/subtitleParser';
import { computeProjectDuration } from '../storage/projectValidation';
import type { Project, Scene } from '../types/project';
import { createDefaultCaptionStyle, createDefaultTracks } from './defaultProject';
import { createHumanEyeIntroScenes } from './createHumanEyeIntroScenes';
import { createHumanEyeSignalScenes } from './createHumanEyeSignalScenes';

/**
 * EXAMPLE A: Human Eye Explainer (9:16, 30s, 6 scenes, Mixed 2D + Three.js 3D)
 */
export function createHumanEyeDemoProject(projectId = 'demo_human_eye'): Project {
  const now = new Date().toISOString();
  const scenes: Scene[] = [...createHumanEyeIntroScenes(), ...createHumanEyeSignalScenes()];

  return {
    projectId,
    name: 'Human Eye Explainer',
    version: 1,
    fps: 30,
    width: 1080,
    height: 1920,
    duration: computeProjectDuration(scenes),
    createdAt: now,
    updatedAt: now,
    thumbnailAccent: '#38bdf8',
    thumbnailLabel: '9:16 Science · 3D + 2D',
    scenes,
    tracks: createDefaultTracks(),
    assets: [],
    audioClips: [],
    captions: generateCaptionsFromSceneNarrations(scenes),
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
