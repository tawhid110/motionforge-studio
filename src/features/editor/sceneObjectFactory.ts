import type {
  AudioClip,
  EducationalKind,
  ProceduralModelKind,
  SceneObject,
  ShapeKind,
  TextAnimationPreset,
} from '../../shared/types/project';

export function createTextLayerObject(
  id: string,
  duration: number,
  preset: TextAnimationPreset,
  label: string,
  sampleText: string,
): Extract<SceneObject, { kind: 'text' }> {
  return {
    id,
    name: label,
    kind: 'text',
    trackId: 'track_text',
    start: 0.2,
    duration: Math.max(1.5, duration - 0.4),
    visible: true,
    locked: false,
    x: 50,
    y: 35,
    z: 0,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    opacity: 1,
    color: '#f8fafc',
    secondaryColor: '#3b82f6',
    motionPreset: 'fade',
    keyframes: [],
    text: sampleText,
    highlightWords: preset === 'highlight' ? ['KEY', 'MOTION'] : undefined,
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 56,
    fontWeight: 700,
    textAlign: 'center',
    textAnimation: preset,
  };
}

export function create3DLayerObject(
  id: string,
  duration: number,
  modelKind: ProceduralModelKind,
  label: string,
  assetId?: string,
): Extract<SceneObject, { kind: 'model3d' }> {
  return {
    id,
    name: label,
    kind: 'model3d',
    trackId: 'track_3d',
    start: 0,
    duration,
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    z: 0,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    opacity: 1,
    color: '#38bdf8',
    motionPreset: 'none',
    keyframes: [],
    modelKind,
    assetId,
    roughness: 0.32,
    metalness: modelKind === 'procedural_sculpture' ? 0.85 : 0.12,
    autoRotateSpeed: 14,
    customParam: 0.75,
  };
}

export function createShapeLayerObject(
  id: string,
  duration: number,
  shapeKind: ShapeKind,
  label: string,
): Extract<SceneObject, { kind: 'shape' }> {
  return {
    id,
    name: label,
    kind: 'shape',
    trackId: 'track_2d',
    start: 0.2,
    duration: Math.max(1.5, duration - 0.4),
    visible: true,
    locked: false,
    x: 50,
    y: 55,
    z: 0,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    opacity: 1,
    color: '#38bdf8',
    motionPreset: 'spring',
    keyframes: [],
    shapeKind,
    width: shapeKind === 'circle' || shapeKind === 'progress_ring' ? 22 : 34,
    height: shapeKind === 'line' || shapeKind === 'arrow' ? 4 : 20,
    strokeWidth: 5,
    filled: shapeKind === 'rectangle' || shapeKind === 'diagram_box',
    progress: shapeKind === 'progress_ring' ? 0.78 : undefined,
    labelText: shapeKind === 'progress_ring' ? '78%' : shapeKind === 'diagram_box' ? 'Stage 01' : undefined,
  };
}

export function createEducationalLayerObject(
  id: string,
  duration: number,
  educationalKind: EducationalKind,
  label: string,
): Extract<SceneObject, { kind: 'educational' }> {
  return {
    id,
    name: label,
    kind: 'educational',
    trackId: 'track_2d',
    start: 0.3,
    duration: Math.max(1.5, duration - 0.5),
    visible: true,
    locked: false,
    x: educationalKind === 'lower_third' ? 8 : 50,
    y: educationalKind === 'lower_third' ? 82 : 65,
    z: 0,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    opacity: 1,
    color: '#38bdf8',
    secondaryColor: '#f59e0b',
    motionPreset: 'slide',
    keyframes: [],
    educationalKind,
    title:
      educationalKind === 'lower_third'
        ? 'YOUR TITLE HERE'
        : educationalKind === 'comparison'
          ? 'CONCEPT A | CONCEPT B'
          : educationalKind === 'anatomical_label'
            ? 'KEY STRUCTURE'
            : label.toUpperCase(),
    subtitle: educationalKind === 'lower_third' ? 'Add a short supporting line' : 'Editable explanatory note',
    stepNumber: 1,
    targetX: educationalKind === 'callout_bubble' ? 72 : 50,
    targetY: educationalKind === 'callout_bubble' ? 34 : 48,
    items: ['Step 1: Input', 'Step 2: Process', 'Step 3: Result'],
  };
}

export function createMediaLayerObject(
  id: string,
  duration: number,
  assetId: string,
  name: string,
  kind: 'image' | 'video',
): Extract<SceneObject, { kind: 'image' | 'video' }> {
  return {
    id,
    name,
    kind,
    trackId: 'track_video',
    start: 0,
    duration,
    visible: true,
    locked: false,
    x: 50,
    y: 50,
    z: 0,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    opacity: 1,
    color: '#ffffff',
    motionPreset: 'fade',
    keyframes: [],
    assetId,
    width: 68,
    height: 58,
    fit: 'contain',
  };
}

export function createAudioLayerClip(
  id: string,
  name: string,
  assetId: string,
  duration: number,
  peaks: number[],
  trackType: AudioClip['trackType'],
): AudioClip {
  return {
    id,
    name,
    assetId,
    trackType,
    start: 0,
    duration: Math.max(1, duration || 6),
    trimStart: 0,
    volume: trackType === 'music' ? 0.55 : 1,
    fadeIn: 0.3,
    fadeOut: 0.5,
    muted: false,
    waveformPeaks:
      peaks.length > 0 ? peaks : Array.from({ length: 48 }, (_, index) => 0.25 + ((index * 19) % 50) / 100),
  };
}
