import {
  Search,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { analyzeAudioBlob } from '../../../shared/audio/audioEngine';
import { dbGetAssetBlob } from '../../../shared/storage/indexedDb';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { AssetCategory, AssetItem, SceneObject } from '../../../shared/types/project';
import { AssetGrid } from './AssetGrid';
import { ModelPreviewModal } from './ModelPreviewModal';

const ACCEPTED_EXTENSIONS: Record<string, AssetCategory> = {
  glb: 'model3d',
  gltf: 'model3d',
  obj: 'model3d',
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  webp: 'image',
  svg: 'graphic2d',
  mp4: 'video',
  webm: 'video',
  mp3: 'audio',
  wav: 'audio',
  aac: 'audio',
  m4a: 'audio',
  ogg: 'audio',
  woff2: 'font',
  ttf: 'font',
};

export function AssetLibraryView() {
  const assets = useStudioStore((s) => s.assets);
  const activeProject = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);

  const addAsset = useStudioStore((s) => s.addAsset);
  const renameAsset = useStudioStore((s) => s.renameAsset);
  const deleteAsset = useStudioStore((s) => s.deleteAsset);
  const addObject = useStudioStore((s) => s.addObject);
  const upsertAudioClip = useStudioStore((s) => s.upsertAudioClip);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);
  const pushNotice = useStudioStore((s) => s.pushNotice);

  const [categoryFilter, setCategoryFilter] = useState<'all' | AssetCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dragging, setDragging] = useState(false);
  const [previewModel, setPreviewModel] = useState<AssetItem | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [playingAudioUrl, setPlayingAudioUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const processImportedFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    for (const file of list) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const category = ACCEPTED_EXTENSIONS[ext];
      if (!category) {
        pushNotice('error', `Unsupported file type ".${ext}". Supported: GLB, GLTF, OBJ, PNG, JPG, MP4, WebM, MP3, WAV, AAC.`);
        continue;
      }
      if (file.size > 50 * 1024 * 1024) {
        pushNotice('error', `"${file.name}" exceeds the 50 MB local IndexedDB import limit.`);
        continue;
      }

      const id = `asset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      let duration: number | undefined;
      let waveformPeaks: number[] | undefined;
      let thumbnailDataUrl: string | undefined;

      try {
        if (category === 'audio') {
          const analysis = await analyzeAudioBlob(file);
          duration = analysis.duration;
          waveformPeaks = analysis.waveformPeaks;
        } else if (category === 'image' || category === 'graphic2d') {
          thumbnailDataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.onerror = () => resolve('');
            reader.readAsDataURL(file);
          });
        }

        const meta: AssetItem = {
          id,
          name: file.name,
          category,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          extension: ext,
          createdAt: new Date().toISOString(),
          duration,
          waveformPeaks,
          thumbnailDataUrl,
          source: 'local',
        };
        await addAsset(meta, file);
        pushNotice('success', `Imported "${file.name}" into local library.`);
      } catch (err) {
        console.error('[assets:processImportedFiles] Import error:', err);
        pushNotice('error', `Unable to import "${file.name}". The file may be corrupted or unsupported.`);
      }
    }
  };

  const handleInsertIntoProject = (asset: AssetItem) => {
    if (!activeProject) {
      pushNotice('info', 'Open a project first before inserting assets.');
      return;
    }
    const targetSceneId = selectedSceneId || activeProject.scenes[0]?.id;
    const targetScene = activeProject.scenes.find((s) => s.id === targetSceneId);
    if (!targetScene) return;

    if (asset.category === 'audio') {
      upsertAudioClip({
        id: `aud_${Date.now()}`,
        name: asset.name,
        assetId: asset.id,
        trackType: 'narration',
        start: 0,
        duration: asset.duration ?? 6,
        trimStart: 0,
        volume: 1.0,
        fadeIn: 0.2,
        fadeOut: 0.3,
        muted: false,
        waveformPeaks: asset.waveformPeaks ?? [],
      });
      pushNotice('success', `Added audio "${asset.name}" to timeline.`);
      setActiveSection('editor');
      return;
    }

    if (asset.category === 'model3d') {
      const obj: SceneObject = {
        id: `obj_3d_${Date.now()}`,
        name: asset.name,
        kind: 'model3d',
        trackId: 'track_3d',
        start: 0,
        duration: targetScene.duration,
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
        color: '#cbd5e1',
        motionPreset: 'none',
        keyframes: [],
        modelKind: asset.extension === 'obj' ? 'imported_obj' : 'imported_glb',
        assetId: asset.id,
        roughness: 0.38,
        metalness: 0.15,
        autoRotateSpeed: 16,
      };
      addObject(targetScene.id, obj);
      pushNotice('success', `Placed 3D model "${asset.name}" in ${targetScene.name}.`);
      setActiveSection('editor');
      return;
    }

    if (asset.category === 'image' || asset.category === 'video' || asset.category === 'graphic2d') {
      const obj: SceneObject = {
        id: `obj_media_${Date.now()}`,
        name: asset.name,
        kind: asset.category === 'video' ? 'video' : 'image',
        trackId: 'track_video',
        start: 0,
        duration: targetScene.duration,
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
        assetId: asset.id,
        width: 68,
        height: 58,
        fit: 'contain',
      };
      addObject(targetScene.id, obj);
      pushNotice('success', `Inserted "${asset.name}" into ${targetScene.name}.`);
      setActiveSection('editor');
    }
  };

  const handleAudioPreview = async (asset: AssetItem) => {
    const blob = await dbGetAssetBlob(asset.id);
    if (!blob) return;
    if (playingAudioUrl) URL.revokeObjectURL(playingAudioUrl);
    const url = URL.createObjectURL(blob);
    setPlayingAudioUrl(url);
  };

  const finishRename = (assetId: string) => {
    if (renameDraft.trim()) void renameAsset(assetId, renameDraft.trim());
    setRenamingId(null);
  };

  const filtered = assets.filter((a) => {
    if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
    if (searchQuery.trim() && !a.name.toLowerCase().includes(searchQuery.trim().toLowerCase())) return false;
    return true;
  });

  const categories: Array<{ id: 'all' | AssetCategory; label: string }> = [
    { id: 'all', label: 'All Assets' },
    { id: 'model3d', label: '3D Models' },
    { id: 'image', label: 'Images' },
    { id: 'video', label: 'Videos' },
    { id: 'audio', label: 'Audio' },
    { id: 'graphic2d', label: '2D Graphics' },
    { id: 'font', label: 'Fonts' },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-[#0e1014] p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#222732] pb-5">
          <div>
            <h1 className="text-2xl font-bold text-[#f8fafc]">Asset Library</h1>
            <p className="text-xs text-[#8b93a5] mt-1">
              Local-first storage in IndexedDB. Assets remain strictly on your device and are never uploaded automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-4 py-2 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-white text-xs font-semibold whitespace-nowrap self-start md:self-auto"
          >
            <Upload className="w-4 h-4" /> Import Files
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".glb,.gltf,.obj,.png,.jpg,.jpeg,.webp,.svg,.mp4,.webm,.mp3,.wav,.aac,.m4a,.ogg,.woff2,.ttf"
            onChange={(e) => {
              if (e.target.files) void processImportedFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>

        {/* Drag-and-Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files) void processImportedFiles(e.dataTransfer.files);
          }}
          className={`rounded-lg border border-dashed p-5 text-center transition-colors ${
            dragging ? 'border-[#3b82f6] bg-[#162033]' : 'border-[#2c3446] bg-[#13171e]'
          }`}
        >
          <p className="text-xs text-[#cbd5e1]">
            Drag and drop <strong className="text-white">GLB, GLTF, OBJ, PNG, JPG, MP4, WebM, MP3, WAV, or AAC</strong> files here
          </p>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 bg-[#14171d] p-1 rounded border border-[#242a37]">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-2.5 py-1 rounded text-xs transition-colors whitespace-nowrap ${
                  categoryFilter === cat.id
                    ? 'bg-[#242d3f] text-white font-medium'
                    : 'text-[#8b93a5] hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search local assets..."
              aria-label="Search assets"
              className="w-full bg-[#14171d] border border-[#252b38] rounded pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#3b82f6]"
            />
          </div>
        </div>

        {playingAudioUrl && (
          <div className="p-3 rounded bg-[#14171d] border border-[#252b38] flex items-center justify-between gap-3">
            <audio src={playingAudioUrl} controls autoPlay className="h-8 flex-1" />
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(playingAudioUrl);
                setPlayingAudioUrl(null);
              }}
              className="text-xs text-[#8b93a5] hover:text-white"
            >
              Close Player
            </button>
          </div>
        )}

        <AssetGrid
          assets={filtered}
          renamingId={renamingId}
          renameDraft={renameDraft}
          onRenameDraftChange={setRenameDraft}
          onFinishRename={finishRename}
          onStartRename={(asset) => {
            setRenamingId(asset.id);
            setRenameDraft(asset.name);
          }}
          onInsert={handleInsertIntoProject}
          onPreview={setPreviewModel}
          onPlayAudio={(asset) => void handleAudioPreview(asset)}
          onDelete={(assetId) => void deleteAsset(assetId)}
        />
      </div>

      <ModelPreviewModal asset={previewModel} onClose={() => setPreviewModel(null)} />
    </div>
  );
}
