import type { StateCreator } from 'zustand';
import {
  dbDeleteProject,
  dbGetAllAssets,
  dbGetAllProjects,
  dbLoadGlobalSettings,
  dbSaveProject,
} from '../storage/indexedDb';
import { createBlankProject, createSeedDemoProjects } from '../presets/demoProjects';
import { validateProjectPayload } from '../storage/projectValidation';
import { DEFAULT_GLOBAL_SETTINGS } from './studioStoreTypes';
import type { Project } from '../types/project';
import type { StudioState } from './studioStoreTypes';
import { cloneProject, touchProject } from './projectMutations';

type LifecycleSlice = Pick<StudioState, 'initializeStudio' | 'setActiveSection' | 'pushNotice' | 'dismissNotice' | 'getActiveProject' | 'createProject' | 'createProjectFromObject' | 'openProject' | 'renameProject' | 'duplicateProject' | 'deleteProject' | 'saveActiveProjectNow' | 'importProjectBackupJson'>;

export const createLifecycleSlice: StateCreator<StudioState, [], [], LifecycleSlice> = (set, get) => ({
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
});
