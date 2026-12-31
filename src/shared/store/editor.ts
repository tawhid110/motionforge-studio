import type { StateCreator } from 'zustand';
import type { StudioState } from './studioStoreTypes';
import { dbSaveProject } from '../storage/indexedDb';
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

let autosaveTimer: ReturnType<typeof setTimeout> | null = null;
const MAX_HISTORY = 40;

type EditorSlice = Pick<StudioState, 'setCurrentTime' | 'setIsPlaying' | 'setPreviewMode' | 'setTimelineZoom' | 'selectScene' | 'selectObject' | 'selectAudioClip' | 'applyActiveProjectMutation' | 'undo' | 'redo' | 'setProjectAspect' | 'setProjectFps' | 'setPreviewQuality' | 'toggleSnapToGrid' | 'addScene' | 'duplicateScene' | 'deleteScene' | 'reorderScenes' | 'updateScene' | 'updateCamera' | 'updateLights' | 'addObject' | 'updateObject' | 'deleteObject' | 'duplicateObject' | 'addKeyframe' | 'removeKeyframe' | 'updateTrack' | 'reorderTrack' | 'upsertAudioClip' | 'deleteAudioClip' | 'setCaptions' | 'updateCaptionStyle'>;

export const createEditorSlice: StateCreator<StudioState, [], [], EditorSlice> = (set, get) => ({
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
});
