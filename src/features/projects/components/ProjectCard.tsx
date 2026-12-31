import { Copy, Download, MoreHorizontal, Pencil, Share2, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Project } from '../../../shared/types/project';

export function ProjectCard({
  project,
  isRenaming,
  renameDraft,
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const isPortrait = project.height > project.width;
  const isSquare = project.width === project.height;
  const ratioText = isSquare ? '1:1' : isPortrait ? '9:16' : '16:9';
  const sceneCountLabel = `${project.scenes.length} ${project.scenes.length === 1 ? 'scene' : 'scenes'}`;
  const firstScene = project.scenes[0];
  const has3D = project.scenes.some(
    (s) => s.engine === 'threejs' || s.engine === 'mixed' || s.objects.some((o) => o.kind === 'model3d'),
  );

  return (
    <article className="rounded-xl bg-[#16201B] border border-[#26362E] hover:border-[#364B40] transition-colors flex flex-col">
      {/* True-aspect-ratio large preview thumbnail */}
      <button
        type="button"
        onClick={onOpen}
        className="w-full h-48 bg-[#0E1512] border-b border-[#26362E] rounded-t-xl p-4 flex items-center justify-center group overflow-hidden"
      >
        <div
          className="rounded-lg border border-[#26362E] bg-[#16201B] relative flex flex-col items-center justify-center px-3 py-3 text-center transition-transform group-hover:scale-[1.02] overflow-hidden"
          style={{
            aspectRatio: `${project.width} / ${project.height}`,
            height: isPortrait ? '100%' : isSquare ? '144px' : 'auto',
            width: isPortrait ? 'auto' : isSquare ? '144px' : '228px',
            maxWidth: '100%',
            maxHeight: '100%',
          }}
        >
          <div className="w-8 h-1 rounded-full bg-[#8FBF9F] mb-2.5 shrink-0" />
          <span className="text-[13px] font-semibold text-[#EEF3EF] line-clamp-2 leading-snug">
            {firstScene?.name || project.name}
          </span>
          <span className="mt-1.5 text-[11px] font-mono text-[#9BB0A5]">
            {has3D ? '3D + 2D' : '2D Motion'}
          </span>
        </div>
      </button>

      {/* Card Body: Title, 1-line metadata, Open + Overflow Menu */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1">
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
              className="w-full min-h-[44px] bg-[#0E1512] border border-[#8FBF9F] rounded-xl px-3 text-sm font-semibold text-[#EEF3EF] focus:outline-none"
            />
          ) : (
            <h3 className="text-sm font-semibold text-[#EEF3EF] truncate">{project.name}</h3>
          )}

          <p className="text-[13px] text-[#9BB0A5] font-mono tabular-nums truncate">
            {ratioText} · {project.duration.toFixed(1)}s · {sceneCountLabel}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#1E2B24] hover:bg-[#8FBF9F] text-[#EEF3EF] hover:text-[#0E1512] border border-[#26362E] hover:border-[#8FBF9F] text-[13px] font-semibold transition active:scale-[0.98]"
          >
            Open
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={`More actions for ${project.name}`}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[#9BB0A5] hover:text-[#EEF3EF] flex items-center justify-center transition active:scale-[0.98]"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 bottom-12 z-30 w-48 rounded-xl bg-[#16201B] border border-[#26362E] shadow-xl p-1.5 space-y-0.5"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onShare();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-lg text-[13px] text-[#EEF3EF] hover:bg-[#1E2B24] flex items-center gap-2.5 text-left transition"
                >
                  <Share2 className="w-4 h-4 text-[#8FBF9F]" />
                  Share Link
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onBeginRename();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-lg text-[13px] text-[#EEF3EF] hover:bg-[#1E2B24] flex items-center gap-2.5 text-left transition"
                >
                  <Pencil className="w-4 h-4 text-[#9BB0A5]" />
                  Rename
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onDuplicate();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-lg text-[13px] text-[#EEF3EF] hover:bg-[#1E2B24] flex items-center gap-2.5 text-left transition"
                >
                  <Copy className="w-4 h-4 text-[#9BB0A5]" />
                  Duplicate
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onExport();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-lg text-[13px] text-[#EEF3EF] hover:bg-[#1E2B24] flex items-center gap-2.5 text-left transition"
                >
                  <Download className="w-4 h-4 text-[#9BB0A5]" />
                  Export JSON
                </button>
                <div className="my-1 border-t border-[#26362E]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-lg text-[13px] text-[#D97777] hover:bg-[#251717] flex items-center gap-2.5 text-left transition"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
