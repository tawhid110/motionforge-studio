import type {
  AppSection,
  AssetItem,
  AudioClip,
  Camera3DConfig,
  CaptionCue,
  CaptionStyle,
  Keyframe,
  Light3DConfig,
  PreviewQuality,
  Project,
  RenderJob,
  Scene,
  SceneObject,
  StudioGlobalSettings,
  StylePresetId,
  TimelineTrack,
} from '../types/project';

export interface StudioNotice {
  id: string;
  tone: 'info' | 'success' | 'error';
  message: string;
}

export interface StudioState {
  initialized: boolean;
  activeSection: AppSection;
  projects: Project[];
  activeProjectId: string | null;
  selectedSceneId: string | null;
  selectedObjectId: string | null;
  selectedAudioClipId: string | null;

  // Playback & timeline UI state
  currentTime: number;
  isPlaying: boolean;
  previewMode: 'full' | 'scene';
  timelineZoom: number; // pixels per second

  // History stack for active project (Undo / Redo)
  undoStack: Project[];
  redoStack: Project[];

  // Save state
  saveStatus: 'saved' | 'saving' | 'unsaved' | 'error';
  lastSavedAt: string | null;

  // Assets & Render Queue & Global Settings
  assets: AssetItem[];
  renderJobs: RenderJob[];
  activeRenderAbort: AbortController | null;
  globalSettings: StudioGlobalSettings;
  notices: StudioNotice[];

  // Lifecycle & Navigation
  initializeStudio: () => Promise<void>;
  setActiveSection: (section: AppSection) => void;
  pushNotice: (tone: StudioNotice['tone'], message: string) => void;
  dismissNotice: (id: string) => void;

  // Project Management
  getActiveProject: () => Project | null;
  createProject: (options: {
    name: string;
    width?: number;
    height?: number;
    fps?: 24 | 30 | 60;
    stylePresetId?: StylePresetId;
  }) => Promise<Project>;
  createProjectFromObject: (project: Project, openInEditor?: boolean) => Promise<void>;
  openProject: (projectId: string) => void;
  renameProject: (projectId: string, name: string) => Promise<void>;
  duplicateProject: (projectId: string) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  saveActiveProjectNow: () => Promise<boolean>;
  importProjectBackupJson: (rawJson: string) => Promise<{ ok: boolean; error?: string }>;

  // Editor Playback & Selection
  setCurrentTime: (t: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setPreviewMode: (mode: 'full' | 'scene') => void;
  setTimelineZoom: (zoom: number) => void;
  selectScene: (sceneId: string | null, jumpPlayhead?: boolean) => void;
  selectObject: (objectId: string | null) => void;
  selectAudioClip: (clipId: string | null) => void;

  // Active Project Mutations (recorded in Undo/Redo + Autosaved)
  applyActiveProjectMutation: (mutator: (proj: Project) => Project, recordUndo?: boolean) => void;
  undo: () => void;
  redo: () => void;

  setProjectAspect: (width: number, height: number) => void;
  setProjectFps: (fps: 24 | 30 | 60) => void;
  setPreviewQuality: (quality: PreviewQuality) => void;
  toggleSnapToGrid: () => void;

  addScene: (partial?: Partial<Scene>) => void;
  duplicateScene: (sceneId: string) => void;
  deleteScene: (sceneId: string) => void;
  reorderScenes: (fromIndex: number, toIndex: number) => void;
  updateScene: (sceneId: string, patch: Partial<Scene>) => void;
  updateCamera: (sceneId: string, patch: Partial<Camera3DConfig>) => void;
  updateLights: (sceneId: string, lights: Light3DConfig[]) => void;

  addObject: (sceneId: string, obj: SceneObject) => void;
  updateObject: (sceneId: string, objectId: string, patch: Partial<SceneObject>) => void;
  deleteObject: (sceneId: string, objectId: string) => void;
  duplicateObject: (sceneId: string, objectId: string) => void;
  addKeyframe: (sceneId: string, objectId: string, kf: Omit<Keyframe, 'id'>) => void;
  removeKeyframe: (sceneId: string, objectId: string, kfId: string) => void;

  updateTrack: (trackId: string, patch: Partial<TimelineTrack>) => void;
  reorderTrack: (trackId: string, direction: 'up' | 'down') => void;
  upsertAudioClip: (clip: AudioClip) => void;
  deleteAudioClip: (clipId: string) => void;
  setCaptions: (cues: CaptionCue[]) => void;
  updateCaptionStyle: (patch: Partial<CaptionStyle>) => void;

  // Assets
  addAsset: (meta: AssetItem, blob?: Blob) => Promise<void>;
  renameAsset: (assetId: string, name: string) => Promise<void>;
  deleteAsset: (assetId: string) => Promise<void>;

  // Render Queue
  enqueueRenderJob: (config: {
    projectId: string;
    width: number;
    height: number;
    fps: 24 | 30 | 60;
    quality: 'draft' | 'standard' | 'high';
    mimeType: string;
    formatLabel: string;
    encoderEngine?: 'webcodecs_mp4' | 'mediarecorder';
    fileName: string;
    burnInCaptions: boolean;
  }) => void;
  cancelRenderJob: (jobId: string) => void;
  removeRenderJob: (jobId: string) => void;
  processNextRenderJob: () => Promise<void>;

  // Global settings
  updateGlobalSettings: (patch: Partial<StudioGlobalSettings>) => Promise<void>;
}

export const DEFAULT_GLOBAL_SETTINGS: StudioGlobalSettings = {
  defaultPreviewQuality: 'normal',
  autosaveEnabled: true,
  autosaveDebounceMs: 800,
  aiEnabled: false,
  defaultAiProvider: 'none',
  resourceConsciousMode: true,
  maxConcurrentRenders: 1,
};
