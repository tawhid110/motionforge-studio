import type { StateCreator } from 'zustand';
import { dbDeleteAsset, dbSaveAsset, dbSaveGlobalSettings } from '../storage/indexedDb';
import type { StudioState } from './studioStoreTypes';

type AssetsSlice = Pick<StudioState, 'addAsset' | 'renameAsset' | 'deleteAsset' | 'updateGlobalSettings'>;

export const createAssetsSlice: StateCreator<StudioState, [], [], AssetsSlice> = (set, get) => ({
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

  updateGlobalSettings: async (patch) => {
    const next = { ...get().globalSettings, ...patch };
    set({ globalSettings: next });
    await dbSaveGlobalSettings(next);
  },
});
