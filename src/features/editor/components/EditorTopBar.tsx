import {
  Download,
  Redo2,
  Save,
  Settings,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import { ASPECT_PRESETS } from '../../../shared/presets/stylePresets';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { PreviewQuality } from '../../../shared/types/project';

interface EditorTopBarProps {
  onOpenExportModal: () => void;
}

export function EditorTopBar({ onOpenExportModal }: EditorTopBarProps) {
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
    <div className="h-11 px-2 sm:px-3 bg-[#14171d] border-b border-[#252a36] flex items-center justify-between gap-2 shrink-0">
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
            className="bg-[#0e1014] border border-[#3b82f6] rounded px-2 py-0.5 text-sm font-semibold text-white w-52 focus:outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraftName(project.name);
              setEditingName(true);
            }}
            title="Click to rename project"
            className="text-xs sm:text-sm font-semibold text-[#f1f5f9] hover:text-white truncate max-w-[120px] sm:max-w-[220px] px-1.5 py-0.5 rounded hover:bg-[#1e232d] transition-colors whitespace-nowrap"
          >
            {project.name}
          </button>
        )}

        <span className="hidden md:inline text-[#3a4254]" aria-hidden="true">
          /
        </span>

        <div className="hidden md:flex items-center gap-0.5">
          <button
            type="button"
            onClick={undo}
            disabled={undoCount === 0}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded text-[#b0b8c9] hover:text-white hover:bg-[#1e232d] disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={redoCount === 0}
            aria-label="Redo"
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded text-[#b0b8c9] hover:text-white hover:bg-[#1e232d] disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => void saveActiveProjectNow()}
          title="Save project to IndexedDB now (Ctrl+S)"
          className="flex items-center gap-1.5 px-2 py-1 rounded text-xs text-[#9aa3b5] hover:text-white hover:bg-[#1e232d] transition-colors whitespace-nowrap shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span className="hidden md:inline">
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

      {/* Right: Preview Quality, Aspect Ratio, FPS, Export, Settings */}
      <div className="hidden md:flex items-center gap-2 shrink-0">
        <label className="flex items-center gap-1.5 text-xs text-[#8b93a5] whitespace-nowrap">
          <span className="hidden xl:inline">Quality</span>
          <select
            aria-label="Preview quality"
            value={project.settings.previewQuality}
            onChange={(e) => setPreviewQuality(e.target.value as PreviewQuality)}
            className="bg-[#1b1f27] border border-[#2b3140] rounded px-2 py-1 text-xs text-[#e6e9f0] focus:outline-none focus:border-[#3b82f6]"
          >
            <option value="draft">Draft (Fast)</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
          </select>
        </label>

        <label className="flex items-center gap-1.5 text-xs text-[#8b93a5] whitespace-nowrap">
          <span className="hidden xl:inline">Aspect</span>
          <select
            aria-label="Aspect ratio"
            value={currentAspectValue}
            onChange={(e) => {
              const [w, h] = e.target.value.split('x').map(Number);
              if (w && h) setProjectAspect(w, h);
            }}
            className="bg-[#1b1f27] border border-[#2b3140] rounded px-2 py-1 text-xs text-[#e6e9f0] tabular-nums focus:outline-none focus:border-[#3b82f6]"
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
          className="bg-[#1b1f27] border border-[#2b3140] rounded px-2 py-1 text-xs text-[#e6e9f0] tabular-nums focus:outline-none focus:border-[#3b82f6]"
        >
          <option value={24}>24 FPS</option>
          <option value={30}>30 FPS</option>
          <option value={60}>60 FPS</option>
        </select>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenExportModal}
          className="flex items-center gap-1 px-2 md:px-3 md:py-1.5 py-1.5 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-white text-[11px] md:text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('settings')}
          aria-label="Studio settings"
          title="Studio settings"
          className="p-1.5 rounded text-[#9aa3b5] hover:text-white hover:bg-[#1e232d] transition-colors shrink-0"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
