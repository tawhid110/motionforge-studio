import { ASPECT_PRESETS, VISUAL_STYLE_PRESETS } from '../../../shared/presets/stylePresets';
import type { StylePresetId } from '../../../shared/types/project';

export function CreateProjectModal({
  name,
  aspect,
  fps,
  style,
  onNameChange,
  onAspectChange,
  onFpsChange,
  onStyleChange,
  onClose,
  onSubmit,
}: {
  name: string;
  aspect: string;
  fps: 24 | 30 | 60;
  style: StylePresetId;
  onNameChange: (value: string) => void;
  onAspectChange: (value: string) => void;
  onFpsChange: (value: 24 | 30 | 60) => void;
  onStyleChange: (value: StylePresetId) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-xl bg-[#16201B] border border-[#26362E] p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#EEF3EF]">New Project</h2>
        <label className="block space-y-1.5 text-[13px]">
          <span className="text-[#9BB0A5]">Project Name</span>
          <input
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            required
            className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3.5 text-sm text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
          <label className="space-y-1.5">
            <span className="text-[#9BB0A5]">Aspect &amp; Resolution</span>
            <select
              value={aspect}
              onChange={(e) => onAspectChange(e.target.value)}
              className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
            >
              {ASPECT_PRESETS.map((preset) => (
                <option key={preset.id} value={`${preset.width}x${preset.height}`}>
                  {preset.name} ({preset.ratioLabel})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-[#9BB0A5]">Frame Rate</span>
            <select
              value={fps}
              onChange={(e) => onFpsChange(Number(e.target.value) as 24 | 30 | 60)}
              className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
            >
              <option value={24}>24 FPS</option>
              <option value={30}>30 FPS</option>
              <option value={60}>60 FPS</option>
            </select>
          </label>
        </div>
        <label className="block space-y-1.5 text-[13px]">
          <span className="text-[#9BB0A5]">Visual Style Preset</span>
          <select
            value={style}
            onChange={(e) => onStyleChange(e.target.value as StylePresetId)}
            className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
          >
            {VISUAL_STYLE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-[#1E2B24] hover:bg-[#26362E] text-[13px] font-medium text-[#EEF3EF] transition active:scale-[0.98]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[13px] font-semibold text-[#0E1512] transition active:scale-[0.98]"
          >
            Create Project
          </button>
        </div>
      </form>
    </div>
  );
}
