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
    <div className="h-8 px-3 bg-[#151921] border-b border-[#232936] flex items-center justify-between text-xs shrink-0">
      <div className="flex items-center gap-3">
        <span className="font-semibold text-[#e6e9f0]">Multitrack Timeline</span>
        <span className="text-[11px] text-[#8b93a5] font-mono">
          {project.scenes.length} scenes · {project.duration.toFixed(1)}s total
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSnap}
          className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] transition-colors ${
            project.settings.snapToGrid ? 'bg-[#1f293d] text-[#60a5fa]' : 'text-[#8b93a5] hover:text-white'
          }`}
        >
          <Magnet className="w-3 h-3" />
          Snap {project.settings.snapToGrid ? 'On' : 'Off'}
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onZoomChange(timelineZoom - 10)}
            aria-label="Zoom out timeline"
            className="p-1 rounded text-[#9aa3b5] hover:text-white hover:bg-[#222836]"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono text-[#8b93a5] w-10 text-center">
            {Math.round((timelineZoom / 44) * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onZoomChange(timelineZoom + 10)}
            aria-label="Zoom in timeline"
            className="p-1 rounded text-[#9aa3b5] hover:text-white hover:bg-[#222836]"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
