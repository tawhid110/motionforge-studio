import { create } from 'zustand';
import { DEFAULT_GLOBAL_SETTINGS, type StudioState } from './studioStoreTypes';
import { createAssetsSlice } from './assets';
import { createEditorSlice } from './editor';
import { createLifecycleSlice } from './lifecycle';
import { createRenderQueueSlice } from './renderQueue';

export const useStudioStore = create<StudioState>()((...args) => ({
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
  ...createLifecycleSlice(...args),
  ...createEditorSlice(...args),
  ...createAssetsSlice(...args),
  ...createRenderQueueSlice(...args),
}));
