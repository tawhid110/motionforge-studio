import { Copy, Download, Pencil, Share2, Trash2 } from 'lucide-react';
import type { Project } from '../../../shared/types/project';

export function ProjectCard({
  project,
  isRenaming,
  renameDraft,
  formattedUpdatedAt,
  onRenameDraftChange,
  onOpen,
  onShare,
  onBeginRename,
  onCommitRename,
  onCancelRename,
  onDuplicate,
  onExport,
  onDelete,
}: {
  project: Project;
  isRenaming: boolean;
  renameDraft: string;
  formattedUpdatedAt: string;
  onRenameDraftChange: (value: string) => void;
  onOpen: () => void;
  onShare: () => void;
  onBeginRename: () => void;
  onCommitRename: () => void;
  onCancelRename: () => void;
  onDuplicate: () => void;
  onExport: () => void;
  onDelete: () => void;
}) {
  const isPortrait = project.height > project.width;
  const isSquare = project.width === project.height;
  const ratioText = isSquare ? '1:1' : isPortrait ? '9:16' : '16:9';

  return (
    <article className="rounded-lg bg-[#14171d] border border-[#252a36] hover:border-[#394256] transition-colors flex flex-col overflow-hidden">
      <button
        type="button"
        onClick={onOpen}
        className="h-36 w-full bg-[#0c0e13] border-b border-[#222732] relative flex flex-col items-center justify-center p-4 text-center group"
      >
        <div
          className="border border-[#2d3648] rounded bg-[#151a24] flex flex-col items-center justify-center px-3 py-2 transition-transform group-hover:scale-[1.03]"
          style={{
            width: isPortrait ? '64px' : isSquare ? '96px' : '148px',
            height: isPortrait ? '104px' : isSquare ? '96px' : '86px',
          }}
        >
          <span
            className="w-6 h-1 rounded-full mb-2"
            style={{ backgroundColor: project.thumbnailAccent || '#3b82f6' }}
          />
          <span className="text-[10px] font-semibold text-[#e2e8f0] line-clamp-2 leading-tight">
            {project.scenes[0]?.name || project.name}
          </span>
        </div>
        <span className="mt-2 text-[11px] text-[#8b93a5]">{project.thumbnailLabel}</span>
      </button>
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          {isRenaming ? (
            <input
              value={renameDraft}
              onChange={(e) => onRenameDraftChange(e.target.value)}
              onBlur={onCommitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onCommitRename();
                if (e.key === 'Escape') onCancelRename();
              }}
              autoFocus
              aria-label="Rename project"
              className="w-full bg-[#0e1014] border border-[#3b82f6] rounded px-2 py-0.5 text-sm font-semibold text-white focus:outline-none"
            />
          ) : (
            <h2 className="text-sm font-semibold text-[#f8fafc] truncate">{project.name}</h2>
          )}
          <div className="mt-1 text-xs text-[#8b93a5] flex flex-wrap items-center gap-1.5 font-mono tabular-nums">
            <span>{ratioText}</span>
            <span aria-hidden="true">·</span>
            <span>{project.width}×{project.height}</span>
            <span aria-hidden="true">·</span>
            <span>{project.duration.toFixed(1)}s</span>
            <span aria-hidden="true">·</span>
            <span>{project.scenes.length} scenes</span>
          </div>
          <div className="mt-1 text-[11px] text-[#6b7487]">Modified {formattedUpdatedAt}</div>
        </div>
        <div className="pt-2 border-t border-[#222732] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="px-3 py-1.5 rounded bg-[#222a3a] hover:bg-[#2c364b] text-xs font-semibold text-[#f1f5f9] transition-colors"
          >
            Open Editor
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onShare}
              aria-label={`Copy share link for ${project.name}`}
              title="Share Project Link"
              className="p-1.5 rounded text-[#8b93a5] hover:text-white hover:bg-[#202634]"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="ml-1 text-[11px]">Share</span>
            </button>
            <button
              type="button"
              onClick={onBeginRename}
              aria-label={`Rename ${project.name}`}
              title="Rename project"
              className="p-1.5 rounded text-[#8b93a5] hover:text-white hover:bg-[#202634]"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDuplicate}
              aria-label={`Duplicate ${project.name}`}
              title="Duplicate project"
              className="p-1.5 rounded text-[#8b93a5] hover:text-white hover:bg-[#202634]"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onExport}
              aria-label={`Export backup for ${project.name}`}
              title="Export JSON backup"
              className="p-1.5 rounded text-[#8b93a5] hover:text-white hover:bg-[#202634]"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete ${project.name}`}
              title="Delete project"
              className="p-1.5 rounded text-[#8b93a5] hover:text-red-400 hover:bg-[#202634]"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
