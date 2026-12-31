import { Trash2 } from 'lucide-react';
import type { AudioClip } from '../../../shared/types/project';

export function AudioClipInspector({
  audioClip,
  onUpdate,
  onDelete,
}: {
  audioClip: AudioClip;
  onUpdate: (clip: AudioClip) => void;
  onDelete: (clipId: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-[#252b38] pb-2">
        <h2 className="text-xs font-semibold text-[#f1f5f9]">Audio Clip Properties</h2>
        <button
          type="button"
          onClick={() => onDelete(audioClip.id)}
          aria-label="Delete audio clip"
          className="p-1 rounded text-[#8b93a5] hover:text-red-400 hover:bg-[#1e2430]"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="text-xs text-[#cbd5e1] truncate">{audioClip.name}</div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <label className="space-y-1">
          <span className="text-[11px] text-[#8b93a5]">Start (s)</span>
          <input
            type="number"
            step={0.1}
            min={0}
            value={audioClip.start}
            onChange={(e) => onUpdate({ ...audioClip, start: Math.max(0, Number(e.target.value) || 0) })}
            className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-[#8b93a5]">Duration (s)</span>
          <input
            type="number"
            step={0.1}
            min={0.5}
            value={audioClip.duration}
            onChange={(e) => onUpdate({ ...audioClip, duration: Math.max(0.5, Number(e.target.value) || 1) })}
            className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-[#8b93a5]">Fade In (s)</span>
          <input
            type="number"
            step={0.1}
            min={0}
            value={audioClip.fadeIn}
            onChange={(e) => onUpdate({ ...audioClip, fadeIn: Math.max(0, Number(e.target.value) || 0) })}
            className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-[#8b93a5]">Fade Out (s)</span>
          <input
            type="number"
            step={0.1}
            min={0}
            value={audioClip.fadeOut}
            onChange={(e) => onUpdate({ ...audioClip, fadeOut: Math.max(0, Number(e.target.value) || 0) })}
            className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
          />
        </label>
      </div>
      <label className="block space-y-1 text-xs">
        <div className="flex justify-between text-[11px] text-[#8b93a5]">
          <span>Volume</span>
          <span className="font-mono">{Math.round(audioClip.volume * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1.5}
          step={0.05}
          value={audioClip.volume}
          onChange={(e) => onUpdate({ ...audioClip, volume: Number(e.target.value) })}
          className="w-full accent-[#3b82f6]"
        />
      </label>
      <label className="flex items-center gap-2 text-xs text-[#cbd5e1]">
        <input
          type="checkbox"
          checked={audioClip.muted}
          onChange={(e) => onUpdate({ ...audioClip, muted: e.target.checked })}
        />
        Mute Clip
      </label>
    </div>
  );
}
