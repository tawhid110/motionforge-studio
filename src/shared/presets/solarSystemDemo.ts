import { generateCaptionsFromSceneNarrations } from '../captions/subtitleParser';
import { computeProjectDuration } from '../storage/projectValidation';
import type { Project, Scene } from '../types/project';
import { createDefaultCaptionStyle, createDefaultTracks } from './defaultProject';
import { createSolarSystemOrbitScenes } from './createSolarSystemOrbitScenes';
import { createSolarSystemScaleScenes } from './createSolarSystemScaleScenes';

/**
 * EXAMPLE B: Solar System (16:9, 25s, 5 scenes, Three.js + 2D Titles & Transitions)
 */
export function createSolarSystemDemoProject(projectId = 'demo_solar_system'): Project {
  const now = new Date().toISOString();
  const scenes: Scene[] = [...createSolarSystemOrbitScenes(), ...createSolarSystemScaleScenes()];

  return {
    projectId,
    name: 'Solar System Explorer',
    version: 1,
    fps: 30,
    width: 1920,
    height: 1080,
    duration: computeProjectDuration(scenes),
    createdAt: now,
    updatedAt: now,
    thumbnailAccent: '#f59e0b',
    thumbnailLabel: '16:9 Astronomy · Three.js + 2D',
    scenes,
    tracks: createDefaultTracks(),
    assets: [],
    audioClips: [],
    captions: generateCaptionsFromSceneNarrations(scenes),
    captionStyle: createDefaultCaptionStyle(),
    settings: {
      stylePresetId: 'presentation_3d',
      previewQuality: 'normal',
      snapToGrid: true,
      snapInterval: 0.5,
      burnInCaptions: true,
    },
  };
}
