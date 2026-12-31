import {
  Clapperboard,
  Code2,
  FolderKanban,
  FolderOpen,
  Keyboard,
  LayoutTemplate,
  ListVideo,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import { PwaInstallButton } from '../shared/pwa';
import type { AppSection } from '../shared/types/project';

const NAV_ITEMS: Array<{ id: AppSection; label: string; description: string; icon: typeof FolderKanban }> = [
  { id: 'projects', label: 'Projects', description: 'Hub, demos & saved work', icon: FolderKanban },
  { id: 'editor', label: 'Video Editor', description: 'Canvas, timeline & inspector', icon: Clapperboard },
  { id: 'code_editor', label: 'Code Editor', description: 'Pseudocode, JS & JSON scenes', icon: Code2 },
  { id: 'templates', label: 'Templates', description: 'Starter rigs & layouts', icon: LayoutTemplate },
  { id: 'assets', label: 'Assets', description: 'Models, images & audio', icon: FolderOpen },
  { id: 'render_queue', label: 'Render Queue', description: 'MP4 & WebM exports', icon: ListVideo },
  { id: 'ai_generator', label: 'AI Assistant', description: 'Optional local/BYOK helper', icon: Sparkles },
  { id: 'settings', label: 'Settings', description: 'Defaults & storage', icon: Settings },
];

export function StudioMenuDrawer({
  open,
  activeSection,
  activeRenderCount,
  onSelectSection,
  onOpenShortcuts,
  onClose,
}: {
  open: boolean;
  activeSection: AppSection;
  activeRenderCount: number;
  onSelectSection: (section: AppSection) => void;
  onOpenShortcuts: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Studio navigation menu"
        className="w-full max-w-xs h-full bg-[#16201B] border-l border-[#26362E] flex flex-col shadow-2xl"
      >
        <div className="h-14 px-4 border-b border-[#26362E] flex items-center justify-between shrink-0">
          <span className="text-sm font-semibold tracking-tight text-[#EEF3EF]">Studio Menu</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="min-h-[44px] min-w-[44px] -mr-1.5 rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24] transition active:scale-[0.98]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Primary studio sections" className="flex-1 overflow-y-auto p-4 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onClose();
                }}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-left transition active:scale-[0.98] ${
                  active
                    ? 'bg-[#8FBF9F] text-[#0E1512]'
                    : 'text-[#EEF3EF] hover:bg-[#1E2B24] border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#0E1512]' : 'text-[#8FBF9F]'}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold leading-tight flex items-center justify-between gap-2">
                    <span className="truncate">{item.label}</span>
                    {item.id === 'render_queue' && activeRenderCount > 0 && (
                      <span
                        className={`font-mono text-[13px] px-1.5 py-0.5 rounded-md ${
                          active ? 'bg-[#0E1512]/15 text-[#0E1512]' : 'bg-[#1E2B24] text-[#8FBF9F]'
                        }`}
                      >
                        {activeRenderCount}
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[13px] truncate mt-0.5 ${
                      active ? 'text-[#0E1512]/75' : 'text-[#9BB0A5]'
                    }`}
                  >
                    {item.description}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#26362E] space-y-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShortcuts();
            }}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF] flex items-center justify-between transition active:scale-[0.98]"
          >
            <span className="flex items-center gap-2.5">
              <Keyboard className="w-4 h-4 text-[#8FBF9F]" />
              Keyboard Shortcuts
            </span>
            <span className="font-mono text-[13px] text-[#9BB0A5]">?</span>
          </button>
          <PwaInstallButton fullWidth />
        </div>
      </aside>
    </div>
  );
}
