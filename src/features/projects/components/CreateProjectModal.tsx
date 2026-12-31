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
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-lg bg-[#14171d] border border-[#2a3140] p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#f8fafc]">Create New Project</h2>
        <label className="block space-y-1 text-xs">
          <span className="text-[#9aa3b5]">Project Name</span>
          <input
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            required
            className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-[#3b82f6]"
          />
        </label>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-[#9aa3b5]">Resolution &amp; Aspect</span>
            <select
              value={aspect}
              onChange={(e) => onAspectChange(e.target.value)}
              className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-2.5 py-2 text-xs text-white"
            >
              {ASPECT_PRESETS.map((preset) => (
                <option key={preset.id} value={`${preset.width}x${preset.height}`}>
                  {preset.name} ({preset.ratioLabel})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[#9aa3b5]">Frame Rate</span>
            <select
              value={fps}
              onChange={(e) => onFpsChange(Number(e.target.value) as 24 | 30 | 60)}
              className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-2.5 py-2 text-xs text-white"
            >
              <option value={24}>24 FPS</option>
              <option value={30}>30 FPS</option>
              <option value={60}>60 FPS</option>
            </select>
          </label>
        </div>
        <label className="block space-y-1 text-xs">
          <span className="text-[#9aa3b5]">Visual Style Preset</span>
          <select
            value={style}
            onChange={(e) => onStyleChange(e.target.value as StylePresetId)}
            className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-2.5 py-2 text-xs text-white"
          >
            {VISUAL_STYLE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded bg-[#1d222d] hover:bg-[#262d3c] text-xs text-[#cbd5e1]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-xs font-semibold text-white"
          >
            Create Project
          </button>
        </div>
      </form>
    </div>
  );
}
