import { create } from 'zustand';
import {
  dbDeleteAsset,
  dbDeleteProject,
  dbGetAllAssets,
  dbGetAllProjects,
  dbLoadGlobalSettings,
  dbSaveAsset,
  dbSaveGlobalSettings,
  dbSaveProject,
} from '../storage/indexedDb';
import { createBlankProject, createSeedDemoProjects } from '../presets/demoProjects';
import { validateProjectPayload } from '../storage/projectValidation';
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
import {
  addObjectToScene,
  addSceneToProject,
  cloneProject,
  deleteAudioClipFromProject,
  deleteObjectFromScene,
  deleteObjectKeyframe,
  deleteSceneFromProject,
  duplicateObjectInScene,
  duplicateSceneInProject,
  reorderScenesInProject,
  reorderTracksInProject,
  setProjectCaptions,
  touchProject,
  updateObjectInScene,
  updateProjectCaptionStyle,
  updateSceneCamera,
  updateSceneInProject,
  updateSceneLights,
  updateTrackInProject,
  upsertAudioClipInProject,
  upsertObjectKeyframe,
} from './projectMutations';

export interface StudioNotice {
  id: string;
  tone: 'info' | 'success' | 'error';
  message: string;
}

interface StudioState {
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

const DEFAULT_GLOBAL_SETTINGS: StudioGlobalSettings = {
  defaultPreviewQuality: 'normal',
  autosaveEnabled: true,
  autosaveDebounceMs: 800,
  aiEnabled: false,
  defaultAiProvider: 'none',
  resourceConsciousMode: true,
  maxConcurrentRenders: 1,
};

let autosaveTimer: ReturnType<typeof setTimeout> | null = null;
const MAX_HISTORY = 40;

export const useStudioStore = create<StudioState>((set, get) => ({
  initialized: false,
  activeSection: 'projects',
  projects: [],
  activeProjectId: null,
  selectedSceneId: null,
  selectedObjectId: null,
  selectedAudioClipId: null,

  currentTime: 0,
  isPlaying: false,
  previewMode: 'full',
  timelineZoom: 44,

  undoStack: [],
  redoStack: [],

  saveStatus: 'saved',
  lastSavedAt: null,

  assets: [],
  renderJobs: [],
  activeRenderAbort: null,
  globalSettings: DEFAULT_GLOBAL_SETTINGS,
  notices: [],

  initializeStudio: async () => {
    if (get().initialized) return;
    try {
      const [storedProjects, storedAssets, storedSettings] = await Promise.all([
        dbGetAllProjects(),
        dbGetAllAssets(),
        dbLoadGlobalSettings(),
      ]);

      let projects = storedProjects;
      if (projects.length === 0) {
        const seeded = createSeedDemoProjects();
        for (const demo of seeded) {
          await dbSaveProject(demo);
        }
        projects = seeded;
      }

      const firstProject = projects[0] ?? null;
      const params = new URLSearchParams(window.location.search);
      const autostartEditor = params.get('autostart') === '1';

      set({
        initialized: true,
        projects,
        assets: storedAssets,
        globalSettings: storedSettings ? { ...DEFAULT_GLOBAL_SETTINGS, ...storedSettings } : DEFAULT_GLOBAL_SETTINGS,
        activeProjectId: firstProject?.projectId ?? null,
        selectedSceneId: firstProject?.scenes[0]?.id ?? null,
        activeSection: autostartEditor && firstProject ? 'editor' : 'projects',
        saveStatus: 'saved',
        lastSavedAt: firstProject?.updatedAt ?? null,
      });
    } catch (error) {
      console.error('[studioStore:initializeStudio] Initialization fallback:', error);
      const seeded = createSeedDemoProjects();
      set({
        initialized: true,
        projects: seeded,
        activeProjectId: seeded[0].projectId,
        selectedSceneId: seeded[0].scenes[0]?.id ?? null,
        saveStatus: 'error',
      });
      get().pushNotice('error', 'IndexedDB storage could not be opened. Projects are running in memory only.');
    }
  },

  setActiveSection: (section) => {
    set({ activeSection: section, isPlaying: false });
  },

  pushNotice: (tone, message) => {
    const id = `notice_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    set((state) => ({ notices: [...state.notices.slice(-3), { id, tone, message }] }));
    setTimeout(() => {
      set((state) => ({ notices: state.notices.filter((n) => n.id !== id) }));
    }, 4500);
  },

  dismissNotice: (id) => {
    set((state) => ({ notices: state.notices.filter((n) => n.id !== id) }));
  },

  getActiveProject: () => {
    const { projects, activeProjectId } = get();
    return projects.find((p) => p.projectId === activeProjectId) ?? null;
  },

  createProject: async (options) => {
    const proj = createBlankProject(options);
    await dbSaveProject(proj);
    set((state) => ({
      projects: [proj, ...state.projects],
      activeProjectId: proj.projectId,
      selectedSceneId: proj.scenes[0]?.id ?? null,
      selectedObjectId: proj.scenes[0]?.objects[0]?.id ?? null,
      currentTime: 0,
      isPlaying: false,
      undoStack: [],
      redoStack: [],
      activeSection: 'editor',
      saveStatus: 'saved',
      lastSavedAt: proj.updatedAt,
    }));
    get().pushNotice('success', `Created project "${proj.name}".`);
    return proj;
  },

  createProjectFromObject: async (project, openInEditor = true) => {
    const fresh = touchProject({
      ...cloneProject(project),
      projectId: project.projectId || `proj_${Date.now()}`,
    });
    await dbSaveProject(fresh);
    set((state) => ({
      projects: [fresh, ...state.projects.filter((p) => p.projectId !== fresh.projectId)],
      activeProjectId: openInEditor ? fresh.projectId : state.activeProjectId,
      selectedSceneId: openInEditor ? fresh.scenes[0]?.id ?? null : state.selectedSceneId,
      selectedObjectId: openInEditor ? fresh.scenes[0]?.objects[0]?.id ?? null : state.selectedObjectId,
      currentTime: openInEditor ? 0 : state.currentTime,
      isPlaying: false,
      undoStack: openInEditor ? [] : state.undoStack,
      redoStack: openInEditor ? [] : state.redoStack,
      activeSection: openInEditor ? 'editor' : state.activeSection,
      saveStatus: 'saved',
      lastSavedAt: fresh.updatedAt,
    }));
    get().pushNotice('success', `Opened "${fresh.name}" in MotionForge Editor.`);
  },

  openProject: (projectId) => {
    const found = get().projects.find((p) => p.projectId === projectId);
    if (!found) return;
    const firstDur = found.scenes[0]?.duration ?? 4;
    set({
      activeProjectId: found.projectId,
      selectedSceneId: found.scenes[0]?.id ?? null,
      selectedObjectId: found.scenes[0]?.objects[0]?.id ?? null,
      selectedAudioClipId: null,
      currentTime: Number(Math.min(1.2, firstDur * 0.28).toFixed(2)),
      isPlaying: false,
      undoStack: [],
      redoStack: [],
      activeSection: 'editor',
      saveStatus: 'saved',
      lastSavedAt: found.updatedAt,
    });
  },

  renameProject: async (projectId, name) => {
    const clean = name.trim();
    if (!clean) return;
    const target = get().projects.find((p) => p.projectId === projectId);
    if (!target) return;
    const updated = touchProject({ ...target, name: clean });
    await dbSaveProject(updated);
    set((state) => ({
      projects: state.projects.map((p) => (p.projectId === projectId ? updated : p)),
      saveStatus: 'saved',
      lastSavedAt: updated.updatedAt,
    }));
  },

  duplicateProject: async (projectId) => {
    const target = get().projects.find((p) => p.projectId === projectId);
    if (!target) return;
    const now = new Date().toISOString();
    const copy: Project = {
      ...cloneProject(target),
      projectId: `proj_${Date.now()}_copy`,
      name: `${target.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await dbSaveProject(copy);
    set((state) => ({ projects: [copy, ...state.projects] }));
    get().pushNotice('success', `Duplicated project as "${copy.name}".`);
  },

  deleteProject: async (projectId) => {
    await dbDeleteProject(projectId);
    set((state) => {
      const remaining = state.projects.filter((p) => p.projectId !== projectId);
      const nextActive =
        state.activeProjectId === projectId ? remaining[0]?.projectId ?? null : state.activeProjectId;
      const nextProj = remaining.find((p) => p.projectId === nextActive) ?? null;
      return {
        projects: remaining,
        activeProjectId: nextActive,
        selectedSceneId: nextProj?.scenes[0]?.id ?? null,
        selectedObjectId: null,
        currentTime: 0,
        isPlaying: false,
      };
    });
    get().pushNotice('info', 'Project deleted.');
  },

  saveActiveProjectNow: async () => {
    const proj = get().getActiveProject();
    if (!proj) return false;
    set({ saveStatus: 'saving' });
    try {
      await dbSaveProject(proj);
      set({ saveStatus: 'saved', lastSavedAt: new Date().toISOString() });
      get().pushNotice('success', 'Project saved successfully.');
      return true;
    } catch (err) {
      console.error('[studioStore:saveActiveProjectNow] Save failed:', err);
      set({ saveStatus: 'error' });
      get().pushNotice('error', 'Failed to save project to browser storage.');
      return false;
    }
  },

  importProjectBackupJson: async (rawJson) => {
    try {
      const parsed = JSON.parse(rawJson);
      const validation = validateProjectPayload(parsed);
      if (!validation.ok || !validation.data) {
        return { ok: false, error: validation.errors.join(' ') };
      }
      const imported = touchProject({
        ...validation.data,
        projectId: `proj_imp_${Date.now()}`,
      });
      await dbSaveProject(imported);
      set((state) => ({
        projects: [imported, ...state.projects],
      }));
      get().pushNotice('success', `Imported project "${imported.name}".`);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: `Invalid project JSON file: ${err instanceof Error ? err.message : 'parse error'}`,
      };
    }
  },

  setCurrentTime: (t) => {
    const proj = get().getActiveProject();
    const maxT = proj ? Math.max(0.1, proj.duration) : 10;
    set({ currentTime: Math.max(0, Math.min(maxT, t)) });
  },

  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setPreviewMode: (mode) => set({ previewMode: mode }),
  setTimelineZoom: (zoom) => set({ timelineZoom: Math.max(16, Math.min(140, zoom)) }),

  selectScene: (sceneId, jumpPlayhead = false) => {
    const proj = get().getActiveProject();
    if (!proj || !sceneId) {
      set({ selectedSceneId: sceneId, selectedObjectId: null });
      return;
    }
    let startOffset = 0;
    for (const s of proj.scenes) {
      if (s.id === sceneId) break;
      startOffset += s.duration;
    }
    const targetScene = proj.scenes.find((s) => s.id === sceneId);
    const previewOffset = targetScene ? Math.min(1.1, targetScene.duration * 0.25) : 0;
    set((state) => ({
      selectedSceneId: sceneId,
      selectedObjectId: targetScene?.objects[0]?.id ?? null,
      currentTime: jumpPlayhead ? Number((startOffset + previewOffset).toFixed(2)) : state.currentTime,
    }));
  },

  selectObject: (objectId) => set({ selectedObjectId: objectId, selectedAudioClipId: null }),
  selectAudioClip: (clipId) => set({ selectedAudioClipId: clipId, selectedObjectId: null }),

  applyActiveProjectMutation: (mutator, recordUndo = true) => {
    const current = get().getActiveProject();
    if (!current) return;

    const snapshotBefore = recordUndo ? cloneProject(current) : null;
    const updated = mutator(current);

    set((state) => ({
      projects: state.projects.map((p) => (p.projectId === updated.projectId ? updated : p)),
      undoStack: snapshotBefore
        ? [...state.undoStack.slice(-(MAX_HISTORY - 1)), snapshotBefore]
        : state.undoStack,
      redoStack: recordUndo ? [] : state.redoStack,
      saveStatus: state.globalSettings.autosaveEnabled ? 'saving' : 'unsaved',
    }));

    if (get().globalSettings.autosaveEnabled) {
      if (autosaveTimer) clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(async () => {
        const latest = get().getActiveProject();
        if (!latest) return;
        try {
          await dbSaveProject(latest);
          set({ saveStatus: 'saved', lastSavedAt: new Date().toISOString() });
        } catch (err) {
          console.error('[studioStore:autosave] Autosave failed:', err);
          set({ saveStatus: 'error' });
        }
      }, get().globalSettings.autosaveDebounceMs);
    }
  },

  undo: () => {
    const { undoStack } = get();
    const current = get().getActiveProject();
    if (!current || undoStack.length === 0) return;

    const previous = undoStack[undoStack.length - 1];
    set((state) => ({
      projects: state.projects.map((p) => (p.projectId === previous.projectId ? previous : p)),
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack.slice(-(MAX_HISTORY - 1)), cloneProject(current)],
      saveStatus: 'saving',
    }));
    void dbSaveProject(previous).then(() => set({ saveStatus: 'saved' }));
  },

  redo: () => {
    const { redoStack } = get();
    const current = get().getActiveProject();
    if (!current || redoStack.length === 0) return;

    const next = redoStack[redoStack.length - 1];
    set((state) => ({
      projects: state.projects.map((p) => (p.projectId === next.projectId ? next : p)),
      redoStack: state.redoStack.slice(0, -1),
      undoStack: [...state.undoStack.slice(-(MAX_HISTORY - 1)), cloneProject(current)],
      saveStatus: 'saving',
    }));
    void dbSaveProject(next).then(() => set({ saveStatus: 'saved' }));
  },

  setProjectAspect: (width, height) => {
    get().applyActiveProjectMutation((p) => touchProject({ ...p, width, height }));
  },

  setProjectFps: (fps) => {
    get().applyActiveProjectMutation((p) => touchProject({ ...p, fps }));
  },

  setPreviewQuality: (quality) => {
    get().applyActiveProjectMutation(
      (p) => touchProject({ ...p, settings: { ...p.settings, previewQuality: quality } }),
      false,
    );
  },

  toggleSnapToGrid: () => {
    get().applyActiveProjectMutation(
      (p) => touchProject({ ...p, settings: { ...p.settings, snapToGrid: !p.settings.snapToGrid } }),
      false,
    );
  },

  addScene: (partial) => {
    let createdId = '';
    get().applyActiveProjectMutation((p) => {
      const res = addSceneToProject(p, partial);
      createdId = res.sceneId;
      return res.project;
    });
    if (createdId) {
      get().selectScene(createdId, true);
    }
  },

  duplicateScene: (sceneId) => {
    let dupId: string | null = null;
    get().applyActiveProjectMutation((p) => {
      const res = duplicateSceneInProject(p, sceneId);
      dupId = res.newSceneId;
      return res.project;
    });
    if (dupId) {
      get().selectScene(dupId, true);
    }
  },

  deleteScene: (sceneId) => {
    const proj = get().getActiveProject();
    if (!proj || proj.scenes.length <= 1) {
      get().pushNotice('info', 'A project must keep at least one scene.');
      return;
    }
    get().applyActiveProjectMutation((p) => deleteSceneFromProject(p, sceneId));
    const updated = get().getActiveProject();
    if (updated && !updated.scenes.some((s) => s.id === get().selectedSceneId)) {
      set({ selectedSceneId: updated.scenes[0]?.id ?? null, selectedObjectId: null });
    }
  },

  reorderScenes: (fromIndex, toIndex) => {
    get().applyActiveProjectMutation((p) => reorderScenesInProject(p, fromIndex, toIndex));
  },

  updateScene: (sceneId, patch) => {
    get().applyActiveProjectMutation((p) => updateSceneInProject(p, sceneId, patch));
  },

  updateCamera: (sceneId, patch) => {
    get().applyActiveProjectMutation((p) => updateSceneCamera(p, sceneId, patch));
  },

  updateLights: (sceneId, lights) => {
    get().applyActiveProjectMutation((p) => updateSceneLights(p, sceneId, lights));
  },

  addObject: (sceneId, obj) => {
    get().applyActiveProjectMutation((p) => addObjectToScene(p, sceneId, obj));
    set({ selectedSceneId: sceneId, selectedObjectId: obj.id, selectedAudioClipId: null });
  },

  updateObject: (sceneId, objectId, patch) => {
    get().applyActiveProjectMutation((p) => updateObjectInScene(p, sceneId, objectId, patch));
  },

  deleteObject: (sceneId, objectId) => {
    get().applyActiveProjectMutation((p) => deleteObjectFromScene(p, sceneId, objectId));
    if (get().selectedObjectId === objectId) {
      set({ selectedObjectId: null });
    }
  },

  duplicateObject: (sceneId, objectId) => {
    let newId: string | null = null;
    get().applyActiveProjectMutation((p) => {
      const res = duplicateObjectInScene(p, sceneId, objectId);
      newId = res.newObjectId;
      return res.project;
    });
    if (newId) set({ selectedObjectId: newId });
  },

  addKeyframe: (sceneId, objectId, kf) => {
    get().applyActiveProjectMutation((p) => upsertObjectKeyframe(p, sceneId, objectId, kf));
  },

  removeKeyframe: (sceneId, objectId, kfId) => {
    get().applyActiveProjectMutation((p) => deleteObjectKeyframe(p, sceneId, objectId, kfId));
  },

  updateTrack: (trackId, patch) => {
    get().applyActiveProjectMutation((p) => updateTrackInProject(p, trackId, patch));
  },

  reorderTrack: (trackId, direction) => {
    get().applyActiveProjectMutation((p) => reorderTracksInProject(p, trackId, direction));
  },

  upsertAudioClip: (clip) => {
    get().applyActiveProjectMutation((p) => upsertAudioClipInProject(p, clip));
  },

  deleteAudioClip: (clipId) => {
    get().applyActiveProjectMutation((p) => deleteAudioClipFromProject(p, clipId));
    if (get().selectedAudioClipId === clipId) {
      set({ selectedAudioClipId: null });
    }
  },

  setCaptions: (cues) => {
    get().applyActiveProjectMutation((p) => setProjectCaptions(p, cues));
  },

  updateCaptionStyle: (patch) => {
    get().applyActiveProjectMutation((p) => updateProjectCaptionStyle(p, patch));
  },

  addAsset: async (meta, blob) => {
    await dbSaveAsset(meta, blob);
    set((state) => ({
      assets: [meta, ...state.assets.filter((a) => a.id !== meta.id)],
    }));
  },

  renameAsset: async (assetId, name) => {
    const clean = name.trim();
    if (!clean) return;
    const found = get().assets.find((a) => a.id === assetId);
    if (!found) return;
    const updated = { ...found, name: clean };
    await dbSaveAsset(updated);
    set((state) => ({
      assets: state.assets.map((a) => (a.id === assetId ? updated : a)),
    }));
  },

  deleteAsset: async (assetId) => {
    await dbDeleteAsset(assetId);
    set((state) => ({
      assets: state.assets.filter((a) => a.id !== assetId),
    }));
    get().pushNotice('info', 'Asset removed from local library.');
  },

  enqueueRenderJob: (config) => {
    const proj = get().projects.find((p) => p.projectId === config.projectId);
    if (!proj) return;
    const totalFrames = Math.max(1, Math.ceil(Math.max(1, proj.duration) * config.fps));
    const job: RenderJob = {
      id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      projectId: proj.projectId,
      projectName: proj.name,
      status: 'queued',
      progress: 0,
      width: config.width,
      height: config.height,
      fps: config.fps,
      quality: config.quality,
      mimeType: config.mimeType,
      formatLabel: config.formatLabel,
      encoderEngine: config.encoderEngine,
      fileName: config.fileName,
      burnInCaptions: config.burnInCaptions,
      currentFrame: 0,
      totalFrames,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ renderJobs: [job, ...state.renderJobs] }));
    void get().processNextRenderJob();
  },

  cancelRenderJob: (jobId) => {
    const target = get().renderJobs.find((j) => j.id === jobId);
    if (!target) return;
    if (target.status === 'preparing' || target.status === 'rendering' || target.status === 'encoding') {
      get().activeRenderAbort?.abort();
    }
    set((state) => ({
      renderJobs: state.renderJobs.map((j) =>
        j.id === jobId ? { ...j, status: 'cancelled', errorMessage: 'Cancelled by user.' } : j,
      ),
    }));
  },

  removeRenderJob: (jobId) => {
    const target = get().renderJobs.find((j) => j.id === jobId);
    if (target?.outputUrl) {
      URL.revokeObjectURL(target.outputUrl);
    }
    set((state) => ({ renderJobs: state.renderJobs.filter((j) => j.id !== jobId) }));
  },

  processNextRenderJob: async () => {
    const state = get();
    const alreadyRunning = state.renderJobs.some(
      (j) => j.status === 'preparing' || j.status === 'rendering' || j.status === 'encoding',
    );
    if (alreadyRunning) return;

    const nextJob = [...state.renderJobs].reverse().find((j) => j.status === 'queued');
    if (!nextJob) return;

    const project = state.projects.find((p) => p.projectId === nextJob.projectId);
    if (!project) {
      set((s) => ({
        renderJobs: s.renderJobs.map((j) =>
          j.id === nextJob.id ? { ...j, status: 'failed', errorMessage: 'Source project no longer exists.' } : j,
        ),
      }));
      return;
    }

    const abortController = new AbortController();
    set({ activeRenderAbort: abortController });

    try {
      const { runUnifiedVideoExport, replaceFileExtension } = await import('../../features/renderQueue');
      const result = await runUnifiedVideoExport({
        project: cloneProject(project),
        width: nextJob.width,
        height: nextJob.height,
        fps: nextJob.fps,
        quality: nextJob.quality,
        mimeType: nextJob.mimeType,
        encoderEngine: nextJob.encoderEngine,
        burnInCaptions: nextJob.burnInCaptions,
        signal: abortController.signal,
        onStatus: (status, progress, etaSec, frameInfo) => {
          set((s) => ({
            renderJobs: s.renderJobs.map((j) =>
              j.id === nextJob.id
                ? {
                    ...j,
                    status,
                    progress,
                    estimatedRemainingSec: etaSec,
                    currentFrame: frameInfo?.currentFrame ?? j.currentFrame,
                    totalFrames: frameInfo?.totalFrames ?? j.totalFrames,
                  }
                : j,
            ),
          }));
        },
      });

      const finalFileName = result.fellBackFromMp4
        ? replaceFileExtension(nextJob.fileName, result.actualExtension)
        : nextJob.fileName;

      set((s) => ({
        activeRenderAbort: null,
        renderJobs: s.renderJobs.map((j) =>
          j.id === nextJob.id
            ? {
                ...j,
                status: 'completed',
                progress: 100,
                currentFrame: j.totalFrames,
                estimatedRemainingSec: 0,
                mimeType: result.actualMimeType,
                formatLabel: result.actualFormatLabel ?? j.formatLabel,
                encoderEngine: result.usedEngine,
                fileName: finalFileName,
                outputUrl: result.url,
                outputSizeBytes: result.sizeBytes,
                outputDurationSec: result.durationSec,
              }
            : j,
        ),
      }));
      get().pushNotice(
        'success',
        result.fellBackFromMp4
          ? `Export completed via WebM fallback: ${finalFileName}`
          : `Export completed: ${finalFileName}`,
      );
    } catch (error) {
      const wasCancelled = abortController.signal.aborted;
      const msg = error instanceof Error ? error.message : 'Export failed due to an encoding error.';
      set((s) => ({
        activeRenderAbort: null,
        renderJobs: s.renderJobs.map((j) =>
          j.id === nextJob.id
            ? {
                ...j,
                status: wasCancelled ? 'cancelled' : 'failed',
                errorMessage: msg,
              }
            : j,
        ),
      }));
      if (!wasCancelled) {
        get().pushNotice('error', msg);
      }
    }

    // Sequentially start next queued job if any
    void get().processNextRenderJob();
  },

  updateGlobalSettings: async (patch) => {
    const next = { ...get().globalSettings, ...patch };
    set({ globalSettings: next });
    await dbSaveGlobalSettings(next);
  },
}));
