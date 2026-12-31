export type AppSection =
  | 'projects'
  | 'editor'
  | 'code_editor'
  | 'ai_generator'
  | 'assets'
  | 'templates'
  | 'render_queue'
  | 'settings';

export type PreviewQuality = 'draft' | 'normal' | 'high';

export type AspectPresetId = 'youtube_landscape' | 'youtube_vertical' | 'square' | 'hd_preview';

export type SceneEngine = '2d' | 'threejs' | 'mixed' | 'media';

export type SceneType =
  | '2d_motion_graphics'
  | '3d_animation'
  | 'mixed_2d_3d'
  | 'image_animation'
  | 'typography'
  | 'educational_diagram'
  | 'video_footage';

export type TransitionType =
  | 'cut'
  | 'fade'
  | 'cross_dissolve'
  | 'slide_left'
  | 'slide_right'
  | 'zoom'
  | 'wipe';

export type EasingType = 'linear' | 'ease_in' | 'ease_out' | 'ease_in_out';

export type TextAnimationPreset =
  | 'fade_in'
  | 'typewriter'
  | 'word_reveal'
  | 'letter_reveal'
  | 'pop_up'
  | 'floating'
  | 'tracking'
  | 'highlight';

export type MotionPreset =
  | 'none'
  | 'zoom'
  | 'pan'
  | 'rotate'
  | 'scale'
  | 'bounce'
  | 'spring'
  | 'fade'
  | 'slide'
  | 'mask_reveal'
  | 'path_animation';

export type ShapeKind =
  | 'circle'
  | 'rectangle'
  | 'arrow'
  | 'line'
  | 'connecting_path'
  | 'diagram_box'
  | 'flowchart'
  | 'progress_ring';

export type EducationalKind =
  | 'label'
  | 'callout_bubble'
  | 'anatomical_label'
  | 'numbered_step'
  | 'comparison'
  | 'timeline_graphic'
  | 'scientific_diagram'
  | 'lower_third';

export type ProceduralModelKind =
  | 'procedural_eyeball'
  | 'procedural_solar_system'
  | 'procedural_brain'
  | 'procedural_sculpture'
  | 'procedural_dna_helix'
  | 'procedural_atom'
  | 'imported_glb'
  | 'imported_obj';

export type KeyframeProperty =
  | 'x'
  | 'y'
  | 'z'
  | 'rotationX'
  | 'rotationY'
  | 'rotationZ'
  | 'scale'
  | 'opacity'
  | 'cameraX'
  | 'cameraY'
  | 'cameraZ'
  | 'cameraFov'
  | 'fontSize';

export interface Keyframe {
  id: string;
  time: number; // seconds relative to clip/scene start
  property: KeyframeProperty;
  value: number;
  easing: EasingType;
}

export interface SceneObjectBase {
  id: string;
  name: string;
  kind:
    | 'text'
    | 'shape'
    | 'educational'
    | 'model3d'
    | 'image'
    | 'video'
    | 'actor'
    | 'fx'
    | 'badge'
    | 'diagram'
    | 'compare';
  trackId: string;
  start: number; // seconds relative to scene start
  duration: number;
  visible: boolean;
  locked: boolean;
  x: number; // 2D: normalized % (0-100), 3D: world units
  y: number;
  z: number;
  rotationX: number; // degrees
  rotationY: number;
  rotationZ: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  opacity: number; // 0..1
  color: string;
  secondaryColor?: string;
  motionPreset: MotionPreset;
  keyframes: Keyframe[];
}

export interface TextSceneObject extends SceneObjectBase {
  kind: 'text';
  text: string;
  highlightWords?: string[];
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  textAlign: 'left' | 'center' | 'right';
  textAnimation: TextAnimationPreset;
  letterSpacing?: number;
  backgroundColor?: string;
}

export interface ShapeSceneObject extends SceneObjectBase {
  kind: 'shape';
  shapeKind: ShapeKind;
  width: number; // normalized % of canvas width
  height: number;
  strokeWidth: number;
  filled: boolean;
  progress?: number; // 0..1
  labelText?: string;
}

export interface EducationalSceneObject extends SceneObjectBase {
  kind: 'educational';
  educationalKind: EducationalKind;
  title: string;
  subtitle?: string;
  stepNumber?: number;
  targetX?: number; // pointer target in normalized %
  targetY?: number;
  items?: string[];
}

export interface Model3DSceneObject extends SceneObjectBase {
  kind: 'model3d';
  modelKind: ProceduralModelKind;
  assetId?: string;
  roughness: number;
  metalness: number;
  autoRotateSpeed: number; // degrees per second
  wireframe?: boolean;
  customParam?: number; // e.g. pupil dilation or orbit speed multiplier
}

export interface MediaSceneObject extends SceneObjectBase {
  kind: 'image' | 'video';
  assetId: string;
  width: number;
  height: number;
  fit: 'contain' | 'cover';
}

export type ActorPose =
  | 'idle'
  | 'sitting_thumbs_up'
  | 'poking_head'
  | 'stub_toe'
  | 'zen_meditate'
  | 'panicking'
  | 'pointing'
  | 'flexing';

export type ActorFace = 'neutral' | 'smug' | 'panicked' | 'zen' | 'angry' | 'shocked' | 'deadpan';

export type ActorProp =
  | 'exposed_brain'
  | 'probe'
  | 'syringe'
  | 'table_leg'
  | 'barbell'
  | 'lightning'
  | 'sweat'
  | 'anger_vein'
  | 'question_marks';

export interface ActorSceneObject extends SceneObjectBase {
  kind: 'actor';
  actorId: string;
  pose: ActorPose;
  face: ActorFace;
  prop?: ActorProp;
}

export type KineticFxType = 'pulse_rings' | 'starburst' | 'screen_shake' | 'signal_flow';

export interface FxSceneObject extends SceneObjectBase {
  kind: 'fx';
  fxType: KineticFxType;
}

export interface BadgeSceneObject extends SceneObjectBase {
  kind: 'badge';
  label: string;
  animation: 'pop_spring' | 'slide_up';
}

export type KineticDiagramType = 'brain_layers' | 'nerve_pathway' | 'magnifying_scan';

export interface DiagramSceneObject extends SceneObjectBase {
  kind: 'diagram';
  diagramType: KineticDiagramType;
}

export interface CompareSceneObject extends SceneObjectBase {
  kind: 'compare';
  leftTitle: string;
  leftDescription: string;
  rightTitle: string;
  rightDescription: string;
}

export type SceneObject =
  | TextSceneObject
  | ShapeSceneObject
  | EducationalSceneObject
  | Model3DSceneObject
  | MediaSceneObject
  | ActorSceneObject
  | FxSceneObject
  | BadgeSceneObject
  | DiagramSceneObject
  | CompareSceneObject;

export interface Camera3DConfig {
  type: 'perspective' | 'orthographic';
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  movement: 'static' | 'slow_push_in' | 'orbit_360' | 'pan_left_to_right' | 'top_down_tilt';
  keyframes: Keyframe[];
}

export interface Light3DConfig {
  id: string;
  type: 'ambient' | 'directional' | 'point' | 'spot' | 'hemisphere';
  color: string;
  groundColor?: string;
  intensity: number;
  position: [number, number, number];
  enabled: boolean;
}

export interface SceneTransition {
  type: TransitionType;
  duration: number; // seconds
}

export interface Scene {
  id: string;
  name: string;
  duration: number; // seconds
  engine: SceneEngine;
  sceneType: SceneType;
  backgroundColor: string;
  backgroundGradientTo?: string;
  backgroundSpotlight?: string;
  backgroundParticleCount?: number;
  narration?: string;
  objects: SceneObject[];
  camera: Camera3DConfig;
  lights: Light3DConfig[];
  transitionIn: SceneTransition;
  stylePresetId?: StylePresetId;
}

export type TrackType =
  | 'video'
  | 'graphics2d'
  | 'scene3d'
  | 'text'
  | 'images'
  | 'audio'
  | 'narration'
  | 'effects';

export interface TimelineTrack {
  id: string;
  name: string;
  type: TrackType;
  muted: boolean;
  hidden: boolean;
  locked: boolean;
  order: number;
}

export interface AudioClip {
  id: string;
  name: string;
  assetId: string;
  trackType: 'narration' | 'music' | 'sfx';
  start: number; // project global seconds
  duration: number;
  trimStart: number;
  volume: number; // 0..1.5
  fadeIn: number; // seconds
  fadeOut: number; // seconds
  muted: boolean;
  waveformPeaks: number[]; // normalized 0..1 array
}

export interface CaptionCue {
  id: string;
  start: number; // project global seconds
  end: number;
  text: string;
}

export interface CaptionStyle {
  enabled: boolean;
  position: 'bottom' | 'center' | 'top';
  fontFamily: string;
  fontSize: number;
  color: string;
  outlineColor: string;
  outlineWidth: number;
  backgroundColor: string;
  backgroundOpacity: number;
  textAlign: 'left' | 'center' | 'right';
}

export type AssetCategory =
  | 'model3d'
  | 'image'
  | 'video'
  | 'audio'
  | 'font'
  | 'graphic2d'
  | 'template';

export interface AssetItem {
  id: string;
  name: string;
  category: AssetCategory;
  mimeType: string;
  sizeBytes: number;
  extension: string;
  createdAt: string;
  duration?: number;
  width?: number;
  height?: number;
  waveformPeaks?: number[];
  thumbnailDataUrl?: string;
  source: 'local' | 'builtin';
}

export type StylePresetId =
  | 'scientific_explainer'
  | 'flat_vector'
  | 'minimal_motion'
  | 'presentation_3d'
  | 'comic_explainer'
  | 'realistic_educational';

export interface ProjectSettings {
  stylePresetId: StylePresetId;
  previewQuality: PreviewQuality;
  snapToGrid: boolean;
  snapInterval: number; // seconds
  burnInCaptions: boolean;
}

export interface Project {
  projectId: string;
  name: string;
  version: number;
  fps: 24 | 30 | 60;
  width: number;
  height: number;
  duration: number;
  createdAt: string;
  updatedAt: string;
  thumbnailAccent: string;
  thumbnailLabel: string;
  scenes: Scene[];
  tracks: TimelineTrack[];
  assets: string[]; // AssetItem ids referenced
  audioClips: AudioClip[];
  captions: CaptionCue[];
  captionStyle: CaptionStyle;
  settings: ProjectSettings;
}

export type RenderJobStatus =
  | 'queued'
  | 'preparing'
  | 'rendering'
  | 'encoding'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface RenderJob {
  id: string;
  projectId: string;
  projectName: string;
  status: RenderJobStatus;
  progress: number; // 0..100
  width: number;
  height: number;
  fps: 24 | 30 | 60;
  quality: 'draft' | 'standard' | 'high';
  mimeType: string;
  formatLabel: string;
  encoderEngine?: 'webcodecs_mp4' | 'mediarecorder';
  fileName: string;
  burnInCaptions: boolean;
  createdAt: string;
  startedAt?: number;
  estimatedRemainingSec?: number;
  currentFrame?: number;
  totalFrames?: number;
  outputUrl?: string;
  outputSizeBytes?: number;
  outputDurationSec?: number;
  errorMessage?: string;
}

export interface StudioGlobalSettings {
  defaultPreviewQuality: PreviewQuality;
  autosaveEnabled: boolean;
  autosaveDebounceMs: number;
  aiEnabled: boolean;
  defaultAiProvider: 'none' | 'gemini' | 'openai_compatible';
  resourceConsciousMode: boolean;
  maxConcurrentRenders: 1;
}
