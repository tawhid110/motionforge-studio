import { Redo2, Save, Settings, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { ASPECT_PRESETS } from '../../../shared/presets/stylePresets';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { PreviewQuality } from '../../../shared/types/project';

export function EditorTopBar() {
  const project = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const undoCount = useStudioStore((s) => s.undoStack.length);
  const redoCount = useStudioStore((s) => s.redoStack.length);
  const saveStatus = useStudioStore((s) => s.saveStatus);

  const renameProject = useStudioStore((s) => s.renameProject);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const saveActiveProjectNow = useStudioStore((s) => s.saveActiveProjectNow);
  const setPreviewQuality = useStudioStore((s) => s.setPreviewQuality);
  const setProjectAspect = useStudioStore((s) => s.setProjectAspect);
  const setProjectFps = useStudioStore((s) => s.setProjectFps);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');

  if (!project) return null;

  const currentAspectValue = `${project.width}x${project.height}`;

  const commitName = () => {
    setEditingName(false);
    if (draftName.trim() && draftName.trim() !== project.name) {
      void renameProject(project.projectId, draftName.trim());
    }
  };

  return (
    <div className="min-h-[48px] px-3 sm:px-4 bg-[#16201B] border-b border-[#26362E] flex items-center justify-between gap-2 shrink-0">
      {/* Left: Project Name + Undo/Redo + Save Status */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        {editingName ? (
          <input
            aria-label="Project name"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitName();
              if (e.key === 'Escape') setEditingName(false);
            }}
            autoFocus
            className="min-h-[36px] bg-[#0E1512] border border-[#8FBF9F] rounded-xl px-2.5 text-sm font-semibold text-[#EEF3EF] w-48 sm:w-56 focus:outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraftName(project.name);
              setEditingName(true);
            }}
            title="Click to rename project"
            className="min-h-[44px] text-[13px] sm:text-sm font-semibold text-[#EEF3EF] hover:text-white truncate max-w-[160px] sm:max-w-[240px] px-2 rounded-xl hover:bg-[#1E2B24] transition whitespace-nowrap"
          >
            {project.name}
          </button>
        )}

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={undo}
            disabled={undoCount === 0}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px] rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24] disabled:opacity-35 disabled:pointer-events-none transition active:scale-[0.98]"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={redoCount === 0}
            aria-label="Redo"
            title="Redo (Ctrl+Y)"
            className="min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px] rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24] disabled:opacity-35 disabled:pointer-events-none transition active:scale-[0.98]"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => void saveActiveProjectNow()}
          title="Save project now (Ctrl+S)"
          className="min-h-[44px] md:min-h-[36px] flex items-center gap-1.5 px-2.5 rounded-xl text-[13px] text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24] transition active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4 text-[#8FBF9F]" />
          <span className="hidden sm:inline">
            {saveStatus === 'saving'
              ? 'Saving...'
              : saveStatus === 'error'
                ? 'Save failed'
                : saveStatus === 'unsaved'
                  ? 'Unsaved'
                  : 'Saved'}
          </span>
        </button>
      </div>

      {/* Right: Quality, Aspect Ratio, FPS, Settings (no duplicate Export button) */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden md:flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-[13px] text-[#9BB0A5] whitespace-nowrap">
            <span className="hidden xl:inline">Quality</span>
            <select
              aria-label="Preview quality"
              value={project.settings.previewQuality}
              onChange={(e) => setPreviewQuality(e.target.value as PreviewQuality)}
              className="min-h-[36px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
            >
              <option value="draft">Draft</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-[13px] text-[#9BB0A5] whitespace-nowrap">
            <span className="hidden xl:inline">Aspect</span>
            <select
              aria-label="Aspect ratio"
              value={currentAspectValue}
              onChange={(e) => {
                const [w, h] = e.target.value.split('x').map(Number);
                if (w && h) setProjectAspect(w, h);
              }}
              className="min-h-[36px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 text-[13px] text-[#EEF3EF] tabular-nums focus:outline-none focus:border-[#8FBF9F]"
            >
              {ASPECT_PRESETS.map((preset) => (
                <option key={preset.id} value={`${preset.width}x${preset.height}`}>
                  {preset.ratioLabel} ({preset.width}×{preset.height})
                </option>
              ))}
            </select>
          </label>

          <select
            aria-label="Frame rate"
            value={project.fps}
            onChange={(e) => setProjectFps(Number(e.target.value) as 24 | 30 | 60)}
            className="min-h-[36px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 text-[13px] text-[#EEF3EF] tabular-nums focus:outline-none focus:border-[#8FBF9F]"
          >
            <option value={24}>24 FPS</option>
            <option value={30}>30 FPS</option>
            <option value={60}>60 FPS</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setActiveSection('settings')}
          aria-label="Studio settings"
          title="Studio settings"
          className="min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px] rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24] transition active:scale-[0.98] shrink-0"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
