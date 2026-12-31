import { generateCaptionsFromSceneNarrations } from '../captions/subtitleParser';
import type { CaptionStyle, Light3DConfig, Project, Scene, StylePresetId, TimelineTrack } from '../types/project';
import { getStylePreset } from './stylePresets';

export function createDefaultTracks(): TimelineTrack[] {
  return [
    { id: 'track_3d', name: '3D Scenes', type: 'scene3d', muted: false, hidden: false, locked: false, order: 0 },
    { id: 'track_video', name: 'Video & Media', type: 'video', muted: false, hidden: false, locked: false, order: 1 },
    { id: 'track_2d', name: '2D Graphics', type: 'graphics2d', muted: false, hidden: false, locked: false, order: 2 },
    { id: 'track_text', name: 'Text & Labels', type: 'text', muted: false, hidden: false, locked: false, order: 3 },
    { id: 'track_narration', name: 'Narration', type: 'narration', muted: false, hidden: false, locked: false, order: 4 },
    { id: 'track_audio', name: 'Audio & Music', type: 'audio', muted: false, hidden: false, locked: false, order: 5 },
  ];
}

export function createDefaultStudioLights(): Light3DConfig[] {
  return [
    {
      id: 'light_hemi',
      type: 'hemisphere',
      color: '#cbd5e1',
      groundColor: '#1e293b',
      intensity: 0.75,
      position: [0, 8, 0],
      enabled: true,
    },
    {
      id: 'light_key',
      type: 'directional',
      color: '#fff4e0',
      intensity: 2.1,
      position: [4.5, 5.5, 5.0],
      enabled: true,
    },
    {
      id: 'light_rim',
      type: 'point',
      color: '#60a5fa',
      intensity: 1.4,
      position: [-4.5, 2.5, -4.0],
      enabled: true,
    },
  ];
}

export function createDefaultCaptionStyle(): CaptionStyle {
  return {
    enabled: true,
    position: 'bottom',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 34,
    color: '#f8fafc',
    outlineColor: '#090b10',
    outlineWidth: 3,
    backgroundColor: '#0d1017',
    backgroundOpacity: 0.78,
    textAlign: 'center',
  };
}

export function createBlankProject(options: {
  name: string;
  width?: number;
  height?: number;
  fps?: 24 | 30 | 60;
  stylePresetId?: StylePresetId;
}): Project {
  const now = new Date().toISOString();
  const preset = getStylePreset(options.stylePresetId);
  const sceneId = `scene_${Date.now()}_1`;
  const initialScene: Scene = {
    id: sceneId,
    name: 'Opening Title',
    duration: 5,
    engine: '2d',
    sceneType: 'typography',
    backgroundColor: preset.backgroundColor,
    backgroundGradientTo: preset.backgroundGradientTo,
    narration: 'Welcome to your new MotionForge production.',
    camera: {
      type: 'perspective',
      position: [0, 0.3, 5],
      target: [0, 0, 0],
      fov: 42,
      movement: 'static',
      keyframes: [],
    },
    lights: createDefaultStudioLights(),
    transitionIn: { type: 'fade', duration: 0.5 },
    stylePresetId: preset.id,
    objects: [
      {
        id: `obj_${Date.now()}_title`,
        name: 'Main Title',
        kind: 'text',
        trackId: 'track_text',
        start: 0.2,
        duration: 4.6,
        visible: true,
        locked: false,
        x: 50,
        y: 46,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 1,
        color: preset.primaryTextColor,
        motionPreset: 'slide',
        keyframes: [],
        text: options.name.toUpperCase(),
        fontFamily: preset.fontFamily,
        fontSize: 64,
        fontWeight: 700,
        textAlign: 'center',
        textAnimation: 'word_reveal',
      },
      {
        id: `obj_${Date.now()}_line`,
        name: 'Accent Divider',
        kind: 'shape',
        trackId: 'track_2d',
        start: 0.5,
        duration: 4.2,
        visible: true,
        locked: false,
        x: 50,
        y: 56,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 0.9,
        color: preset.accentColor,
        motionPreset: 'zoom',
        keyframes: [],
        shapeKind: 'line',
        width: 28,
        height: 1,
        strokeWidth: 4,
        filled: false,
      },
    ],
  };

  return {
    projectId: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: options.name,
    version: 1,
    fps: options.fps ?? 30,
    width: options.width ?? 1920,
    height: options.height ?? 1080,
    duration: 5,
    createdAt: now,
    updatedAt: now,
    thumbnailAccent: preset.accentColor,
    thumbnailLabel: preset.name,
    scenes: [initialScene],
    tracks: createDefaultTracks(),
    assets: [],
    audioClips: [],
    captions: generateCaptionsFromSceneNarrations([initialScene]),
    captionStyle: createDefaultCaptionStyle(),
    settings: {
      stylePresetId: preset.id,
      previewQuality: 'normal',
      snapToGrid: true,
      snapInterval: 0.5,
      burnInCaptions: true,
    },
  };
}
