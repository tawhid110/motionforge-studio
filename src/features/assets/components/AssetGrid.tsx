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
      <div className="rounded-xl border border-[#26362E] bg-[#16201B] p-10 text-center space-y-2.5">
        <Box className="w-8 h-8 text-[#8FBF9F] mx-auto" />
        <h2 className="text-base font-semibold text-[#EEF3EF]">No matching assets</h2>
        <p className="text-[13px] text-[#9BB0A5] max-w-md mx-auto">
          Import local 3D models, images, videos, or audio above. Built-in procedural 3D subjects are also ready inside the Editor’s 3D tab.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {assets.map((asset) => (
        <div key={asset.id} className="rounded-xl bg-[#16201B] border border-[#26362E] overflow-hidden flex flex-col">
          <div className="h-32 bg-[#0E1512] border-b border-[#26362E] flex items-center justify-center overflow-hidden">
            {asset.thumbnailDataUrl ? (
              <img
                src={asset.thumbnailDataUrl}
                alt={asset.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            ) : asset.category === 'model3d' ? (
              <div className="text-center space-y-1.5">
                <Box className="w-7 h-7 text-[#8FBF9F] mx-auto" />
                <span className="text-[13px] font-mono text-[#9BB0A5] uppercase">{asset.extension} 3D Mesh</span>
              </div>
            ) : asset.category === 'audio' ? (
              <div className="w-full px-4 flex items-center gap-[2px] h-14">
                {(asset.waveformPeaks ?? Array.from({ length: 32 }, () => 0.4)).slice(0, 48).map((peak, index) => (
                  <div
                    key={index}
                    style={{ height: `${Math.max(14, Math.round(peak * 100))}%` }}
                    className="flex-1 bg-[#8FBF9F] rounded-xs opacity-80"
                  />
                ))}
              </div>
            ) : asset.category === 'video' ? (
              <Film className="w-7 h-7 text-[#C4B68C]" />
            ) : (
              <ImageIcon className="w-7 h-7 text-[#9BB0A5]" />
            )}
          </div>

          <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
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
                  className="w-full min-h-[38px] bg-[#0E1512] border border-[#8FBF9F] rounded-xl px-2.5 text-[13px] text-[#EEF3EF]"
                />
              ) : (
                <div className="text-[13px] font-semibold text-[#EEF3EF] truncate">{asset.name}</div>
              )}
              <div className="mt-1 text-[13px] text-[#9BB0A5] font-mono">
                {asset.extension.toUpperCase()} · {(asset.sizeBytes / 1024).toFixed(1)} KB
                {asset.duration ? ` · ${asset.duration.toFixed(1)}s` : ''}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#26362E]">
              <button
                type="button"
                onClick={() => onInsert(asset)}
                className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-xl bg-[#1E2B24] hover:bg-[#8FBF9F] text-[13px] font-medium text-[#EEF3EF] hover:text-[#0E1512] border border-[#26362E] transition active:scale-[0.98]"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>

              <div className="flex items-center gap-1">
                {asset.category === 'model3d' && (
                  <button
                    type="button"
                    onClick={() => onPreview(asset)}
                    aria-label={`Preview 3D model ${asset.name}`}
                    title="3D Preview"
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24]"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                )}
                {asset.category === 'audio' && (
                  <button
                    type="button"
                    onClick={() => onPlayAudio(asset)}
                    aria-label={`Play audio ${asset.name}`}
                    title="Play audio"
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24]"
                  >
                    <FileAudio className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onStartRename(asset)}
                  aria-label={`Rename ${asset.name}`}
                  className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24]"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(asset.id)}
                  aria-label={`Delete ${asset.name}`}
                  className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#D97777] hover:bg-[#251717]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
