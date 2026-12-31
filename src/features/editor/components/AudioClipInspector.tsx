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
      <div className="flex items-center justify-between border-b border-[#26362E] pb-2">
        <h2 className="text-[13px] font-semibold text-[#EEF3EF]">Audio Clip</h2>
        <button
          type="button"
          onClick={() => onDelete(audioClip.id)}
          aria-label="Delete audio clip"
          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#9BB0A5] hover:text-[#D97777] hover:bg-[#251717]"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      <div className="text-[13px] text-[#EEF3EF] truncate">{audioClip.name}</div>
      <div className="grid grid-cols-2 gap-2.5 text-[13px]">
        <label className="space-y-1">
          <span className="text-[13px] text-[#9BB0A5]">Start (s)</span>
          <input
            type="number"
            step={0.1}
            min={0}
            value={audioClip.start}
            onChange={(e) => onUpdate({ ...audioClip, start: Math.max(0, Number(e.target.value) || 0) })}
            className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 font-mono text-[13px] text-[#EEF3EF]"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[13px] text-[#9BB0A5]">Duration (s)</span>
          <input
            type="number"
            step={0.1}
            min={0.5}
            value={audioClip.duration}
            onChange={(e) => onUpdate({ ...audioClip, duration: Math.max(0.5, Number(e.target.value) || 1) })}
            className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 font-mono text-[13px] text-[#EEF3EF]"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[13px] text-[#9BB0A5]">Fade In (s)</span>
          <input
            type="number"
            step={0.1}
            min={0}
            value={audioClip.fadeIn}
            onChange={(e) => onUpdate({ ...audioClip, fadeIn: Math.max(0, Number(e.target.value) || 0) })}
            className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 font-mono text-[13px] text-[#EEF3EF]"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[13px] text-[#9BB0A5]">Fade Out (s)</span>
          <input
            type="number"
            step={0.1}
            min={0}
            value={audioClip.fadeOut}
            onChange={(e) => onUpdate({ ...audioClip, fadeOut: Math.max(0, Number(e.target.value) || 0) })}
            className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 font-mono text-[13px] text-[#EEF3EF]"
          />
        </label>
      </div>
      <label className="block space-y-1 text-[13px]">
        <div className="flex justify-between text-[#9BB0A5]">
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
          className="w-full accent-[#8FBF9F]"
        />
      </label>
      <label className="flex items-center gap-2 text-[13px] text-[#EEF3EF]">
        <input
          type="checkbox"
          checked={audioClip.muted}
          onChange={(e) => onUpdate({ ...audioClip, muted: e.target.checked })}
          className="accent-[#8FBF9F]"
        />
        Mute Clip
      </label>
    </div>
  );
}
