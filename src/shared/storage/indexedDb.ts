import type { AssetItem, Project, StudioGlobalSettings } from '../types/project';

const DB_NAME = 'MotionForgeStudioDB';
const DB_VERSION = 1;

const STORE_PROJECTS = 'projects';
const STORE_ASSETS_META = 'assets_meta';
const STORE_ASSETS_BLOBS = 'assets_blobs';
const STORE_SETTINGS = 'settings';

let dbPromise: Promise<IDBDatabase> | null = null;

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openStudioDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB is unavailable in this browser environment.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'projectId' });
      }
      if (!db.objectStoreNames.contains(STORE_ASSETS_META)) {
        db.createObjectStore(STORE_ASSETS_META, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_ASSETS_BLOBS)) {
        db.createObjectStore(STORE_ASSETS_BLOBS);
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
  return dbPromise;
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openStudioDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error(`IndexedDB operation failed on ${storeName}.`));
      }),
  );
}

export async function dbGetAllProjects(): Promise<Project[]> {
  try {
    const items = await runTx<Project[]>(STORE_PROJECTS, 'readonly', (s) => s.getAll());
    return items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch (error) {
    console.error('[storage:dbGetAllProjects] Error reading projects:', error);
    return [];
  }
}

export async function dbSaveProject(project: Project): Promise<void> {
  try {
    await runTx(STORE_PROJECTS, 'readwrite', (s) => s.put(project));
  } catch (error) {
    console.error('[storage:dbSaveProject] Failed to persist project:', error);
    throw error;
  }
}

export async function dbDeleteProject(projectId: string): Promise<void> {
  try {
    await runTx(STORE_PROJECTS, 'readwrite', (s) => s.delete(projectId));
  } catch (error) {
    console.error('[storage:dbDeleteProject] Failed to delete project:', error);
    throw error;
  }
}

export async function dbGetAllAssets(): Promise<AssetItem[]> {
  try {
    const items = await runTx<AssetItem[]>(STORE_ASSETS_META, 'readonly', (s) => s.getAll());
    return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    console.error('[storage:dbGetAllAssets] Failed to read assets:', error);
    return [];
  }
}

export async function dbSaveAsset(meta: AssetItem, blob?: Blob): Promise<void> {
  try {
    await runTx(STORE_ASSETS_META, 'readwrite', (s) => s.put(meta));
    if (blob) {
      await runTx(STORE_ASSETS_BLOBS, 'readwrite', (s) => s.put(blob, meta.id));
    }
  } catch (error) {
    console.error('[storage:dbSaveAsset] Failed to persist asset:', error);
    throw error;
  }
}

export async function dbGetAssetBlob(assetId: string): Promise<Blob | null> {
  try {
    const result = await runTx<Blob | undefined>(STORE_ASSETS_BLOBS, 'readonly', (s) => s.get(assetId));
    return result ?? null;
  } catch (error) {
    console.error('[storage:dbGetAssetBlob] Failed to load asset blob:', error);
    return null;
  }
}

export async function dbDeleteAsset(assetId: string): Promise<void> {
  try {
    await runTx(STORE_ASSETS_META, 'readwrite', (s) => s.delete(assetId));
    await runTx(STORE_ASSETS_BLOBS, 'readwrite', (s) => s.delete(assetId));
  } catch (error) {
    console.error('[storage:dbDeleteAsset] Failed to delete asset:', error);
    throw error;
  }
}

export async function dbLoadGlobalSettings(): Promise<StudioGlobalSettings | null> {
  try {
    const res = await runTx<StudioGlobalSettings | undefined>(STORE_SETTINGS, 'readonly', (s) =>
      s.get('global'),
    );
    return res ?? null;
  } catch (error) {
    console.error('[storage:dbLoadGlobalSettings] Failed to read settings:', error);
    return null;
  }
}

export async function dbSaveGlobalSettings(settings: StudioGlobalSettings): Promise<void> {
  try {
    await runTx(STORE_SETTINGS, 'readwrite', (s) => s.put(settings, 'global'));
  } catch (error) {
    console.error('[storage:dbSaveGlobalSettings] Failed to save settings:', error);
    throw error;
  }
}

export async function dbEstimateStorageBytes(): Promise<{ usedBytes: number; quotaBytes: number }> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      return {
        usedBytes: est.usage ?? 0,
        quotaBytes: est.quota ?? 0,
      };
    }
  } catch {
    // ignore storage estimate errors in restricted contexts
  }
  return { usedBytes: 0, quotaBytes: 0 };
}
