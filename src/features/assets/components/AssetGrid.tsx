import { Box, Eye, FileAudio, Film, Image as ImageIcon, Pencil, Plus, Trash2 } from 'lucide-react';
import type { AssetItem } from '../../../shared/types/project';

interface AssetGridProps {
  assets: AssetItem[];
  renamingId: string | null;
  renameDraft: string;
  onRenameDraftChange: (value: string) => void;
  onFinishRename: (assetId: string) => void;
  onStartRename: (asset: AssetItem) => void;
  onInsert: (asset: AssetItem) => void;
  onPreview: (asset: AssetItem) => void;
  onPlayAudio: (asset: AssetItem) => void;
  onDelete: (assetId: string) => void;
}

export function AssetGrid({
  assets,
  renamingId,
  renameDraft,
  onRenameDraftChange,
  onFinishRename,
  onStartRename,
  onInsert,
  onPreview,
  onPlayAudio,
  onDelete,
}: AssetGridProps) {
  if (assets.length === 0) {
    return (
      <div className="rounded-lg border border-[#242a37] bg-[#14171d] p-12 text-center space-y-2">
        <Box className="w-8 h-8 text-[#64748b] mx-auto" />
        <h2 className="text-sm font-semibold text-[#e6e9f0]">No matching assets</h2>
        <p className="text-xs text-[#8b93a5]">
          Import local 3D models, images, videos, or audio files above. Built-in procedural 3D subjects (Eyeball, Solar
          System, Brain, Sculpture) are also ready directly inside the Editor’s 3D tab.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {assets.map((asset) => (
        <div key={asset.id} className="rounded-lg bg-[#14171d] border border-[#252b38] overflow-hidden flex flex-col">
          <div className="h-28 bg-[#0c0e13] border-b border-[#222732] flex items-center justify-center overflow-hidden">
            {asset.thumbnailDataUrl ? (
              <img
                src={asset.thumbnailDataUrl}
                alt={asset.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            ) : asset.category === 'model3d' ? (
              <div className="text-center space-y-1">
                <Box className="w-7 h-7 text-[#60a5fa] mx-auto" />
                <span className="text-[11px] font-mono text-[#94a3b8] uppercase">{asset.extension} 3D Mesh</span>
              </div>
            ) : asset.category === 'audio' ? (
              <div className="w-full px-4 flex items-center gap-[2px] h-14">
                {(asset.waveformPeaks ?? Array.from({ length: 32 }, () => 0.4)).slice(0, 48).map((peak, index) => (
                  <div
                    key={index}
                    style={{ height: `${Math.max(14, Math.round(peak * 100))}%` }}
                    className="flex-1 bg-[#10b981] rounded-xs opacity-80"
                  />
                ))}
              </div>
            ) : asset.category === 'video' ? (
              <Film className="w-7 h-7 text-amber-400" />
            ) : (
              <ImageIcon className="w-7 h-7 text-[#8b93a5]" />
            )}
          </div>

          <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
            <div>
              {renamingId === asset.id ? (
                <input
                  value={renameDraft}
                  onChange={(event) => onRenameDraftChange(event.target.value)}
                  onBlur={() => onFinishRename(asset.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') onFinishRename(asset.id);
                  }}
                  autoFocus
                  className="w-full bg-[#0e1014] border border-[#3b82f6] rounded px-2 py-0.5 text-xs text-white"
                />
              ) : (
                <div className="text-xs font-semibold text-[#f1f5f9] truncate">{asset.name}</div>
              )}
              <div className="mt-1 text-[11px] text-[#8b93a5] font-mono">
                {asset.extension.toUpperCase()} · {(asset.sizeBytes / 1024).toFixed(1)} KB
                {asset.duration ? ` · ${asset.duration.toFixed(1)}s` : ''}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#222732]">
              <button
                type="button"
                onClick={() => onInsert(asset)}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#222a3a] hover:bg-[#2c364b] text-[11px] font-medium text-white"
              >
                <Plus className="w-3 h-3" /> Add to Scene
              </button>

              <div className="flex items-center gap-1">
                {asset.category === 'model3d' && (
                  <button
                    type="button"
                    onClick={() => onPreview(asset)}
                    aria-label={`Preview 3D model ${asset.name}`}
                    title="3D Preview"
                    className="p-1.5 rounded text-[#9aa3b5] hover:text-white hover:bg-[#202634]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                )}
                {asset.category === 'audio' && (
                  <button
                    type="button"
                    onClick={() => onPlayAudio(asset)}
                    aria-label={`Play audio ${asset.name}`}
                    title="Play audio"
                    className="p-1.5 rounded text-[#9aa3b5] hover:text-white hover:bg-[#202634]"
                  >
                    <FileAudio className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onStartRename(asset)}
                  aria-label={`Rename ${asset.name}`}
                  className="p-1.5 rounded text-[#9aa3b5] hover:text-white hover:bg-[#202634]"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(asset.id)}
                  aria-label={`Delete ${asset.name}`}
                  className="p-1.5 rounded text-[#9aa3b5] hover:text-red-400 hover:bg-[#202634]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
