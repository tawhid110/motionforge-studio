import { Magnet, ZoomIn, ZoomOut } from 'lucide-react';
import type { Project } from '../../../shared/types/project';

interface TimelineToolbarProps {
  project: Project;
  timelineZoom: number;
  onToggleSnap: () => void;
  onZoomChange: (zoom: number) => void;
}

export function TimelineToolbar({ project, timelineZoom, onToggleSnap, onZoomChange }: TimelineToolbarProps) {
  return (
    <div className="min-h-[38px] px-3 bg-[#16201B] border-b border-[#26362E] flex items-center justify-between gap-2 text-[13px] shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="font-semibold text-[#EEF3EF] truncate">Timeline</span>
        <span className="text-[13px] text-[#9BB0A5] font-mono whitespace-nowrap">
          {project.scenes.length} scenes · {project.duration.toFixed(1)}s
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleSnap}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[13px] font-medium transition ${
            project.settings.snapToGrid
              ? 'bg-[#8FBF9F] text-[#0E1512]'
              : 'bg-[#0E1512] text-[#9BB0A5] hover:text-[#EEF3EF] border border-[#26362E]'
          }`}
        >
          <Magnet className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Snap {project.settings.snapToGrid ? 'On' : 'Off'}</span>
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onZoomChange(timelineZoom - 10)}
            aria-label="Zoom out timeline"
            className="p-1.5 rounded-lg text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24]"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[13px] font-mono text-[#9BB0A5] w-11 text-center">
            {Math.round((timelineZoom / 44) * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onZoomChange(timelineZoom + 10)}
            aria-label="Zoom in timeline"
            className="p-1.5 rounded-lg text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24]"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
