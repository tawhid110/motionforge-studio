import {
  Clapperboard,
  Code2,
  FolderKanban,
  FolderOpen,
  Keyboard,
  LayoutTemplate,
  ListVideo,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { AiGeneratorView } from '../features/aiGenerator';
import {
  EditorWorkspace,
  CommandPalette,
  KeyboardShortcutsModal,
  resolveStudioShortcut,
  stepTimeByFrames,
} from '../features/editor';
import { ProjectsView } from '../features/projects';
import { PwaInstallButton } from '../shared/pwa';
import { useStudioStore } from '../shared/store/studioStore';
import type { AppSection } from '../shared/types/project';

const AssetLibraryView = lazy(() =>
  import('../features/assets').then((module) => ({ default: module.AssetLibraryView })),
);
const CodeEditorView = lazy(() =>
  import('../features/codeEditor').then((module) => ({ default: module.CodeEditorView })),
);
const ExportModal = lazy(() =>
  import('../features/renderQueue').then((module) => ({ default: module.ExportModal })),
);
const RenderQueueView = lazy(() =>
  import('../features/renderQueue').then((module) => ({ default: module.RenderQueueView })),
);
const SettingsView = lazy(() =>
  import('../features/settings').then((module) => ({ default: module.SettingsView })),
);
const TemplatesView = lazy(() =>
  import('../features/templates').then((module) => ({ default: module.TemplatesView })),
);

const NAV_ITEMS: Array<{ id: AppSection; label: string; icon: typeof FolderKanban }> = [
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'editor', label: 'Video Editor', icon: Clapperboard },
  { id: 'code_editor', label: 'Code Editor', icon: Code2 },
  { id: 'assets', label: 'Assets', icon: FolderOpen },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'render_queue', label: 'Render Queue', icon: ListVideo },
  { id: 'ai_generator', label: 'AI Assistant', icon: Sparkles },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell() {
  const initialized = useStudioStore((s) => s.initialized);
  const activeSection = useStudioStore((s) => s.activeSection);
  const activeProjectId = useStudioStore((s) => s.activeProjectId);
  const saveStatus = useStudioStore((s) => s.saveStatus);
  const notices = useStudioStore((s) => s.notices);
  const activeRenderCount = useStudioStore(
    (s) =>
      s.renderJobs.filter(
        (j) => j.status === 'queued' || j.status === 'preparing' || j.status === 'rendering' || j.status === 'encoding',
      ).length,
  );

  const initializeStudio = useStudioStore((s) => s.initializeStudio);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);
  const dismissNotice = useStudioStore((s) => s.dismissNotice);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const saveActiveProjectNow = useStudioStore((s) => s.saveActiveProjectNow);

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  useEffect(() => {
    void initializeStudio();
  }, [initializeStudio]);

  // Warn user before leaving if autosave failed or unsaved changes remain
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveStatus === 'error' || saveStatus === 'unsaved') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [saveStatus]);

  // Global keyboard shortcuts (?, Space, Left/Right frame step, Ctrl+Z/Y, Ctrl+S, Delete)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable),
      );

      const action = resolveStudioShortcut({
        key: e.key,
        code: e.code,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        inInput,
        activeSection,
        shortcutsModalOpen: shortcutsOpen,
        commandPaletteOpen,
      });

      if (!action) return;
      e.preventDefault();

      const st = useStudioStore.getState();
      const proj = st.getActiveProject();

      switch (action) {
        case 'toggle_shortcuts':
          setShortcutsOpen((prev) => !prev);
          break;
        case 'close_shortcuts':
          setShortcutsOpen(false);
          break;
        case 'toggle_command_palette':
          setCommandPaletteOpen((prev) => !prev);
          break;
        case 'close_command_palette':
          setCommandPaletteOpen(false);
          break;
        case 'save':
          void saveActiveProjectNow();
          break;
        case 'undo':
          undo();
          break;
        case 'redo':
          redo();
          break;
        case 'toggle_play':
          st.setIsPlaying(!st.isPlaying);
          break;
        case 'step_prev_frame':
          if (proj) {
            st.setIsPlaying(false);
            const delta = e.shiftKey ? -10 : -1;
            st.setCurrentTime(stepTimeByFrames(st.currentTime, proj.fps, delta, proj.duration));
          }
          break;
        case 'step_next_frame':
          if (proj) {
            st.setIsPlaying(false);
            const delta = e.shiftKey ? 10 : 1;
            st.setCurrentTime(stepTimeByFrames(st.currentTime, proj.fps, delta, proj.duration));
          }
          break;
        case 'delete_selected':
          if (st.selectedSceneId && st.selectedObjectId) {
            st.deleteObject(st.selectedSceneId, st.selectedObjectId);
            st.pushNotice('info', 'Removed selected layer.');
          } else if (st.selectedAudioClipId) {
            st.deleteAudioClip(st.selectedAudioClipId);
            st.pushNotice('info', 'Removed selected audio clip.');
          }
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSection, shortcutsOpen, commandPaletteOpen, undo, redo, saveActiveProjectNow]);

  if (!initialized) {
    return (
      <div className="h-screen w-screen bg-[#0e1014] flex items-center justify-center text-sm text-[#8b93a5]">
        Loading MotionForge Studio...
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-[#0e1014] text-[#e6e9f0] flex flex-col overflow-hidden">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="h-12 px-2 sm:px-4 bg-[#101319] border-b border-[#222732] flex items-center justify-between gap-2 sm:gap-4 md:gap-6 shrink-0">
        <button
          type="button"
          onClick={() => setActiveSection('projects')}
          className="text-xs sm:text-sm font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          MotionForge Studio
        </button>

        <nav
          aria-label="Primary studio sections"
          className="flex flex-1 min-w-0 items-center justify-center gap-1 overflow-x-auto no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                aria-label={item.label}
                className={`flex items-center gap-1.5 px-1.5 sm:px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1d2433] text-white'
                    : 'text-[#8b93a5] hover:text-[#e6e9f0] hover:bg-[#171b24]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
                {item.id === 'render_queue' && activeRenderCount > 0 && (
                  <span className="font-mono text-[10px] text-[#60a5fa]">({activeRenderCount})</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:block">
            <PwaInstallButton />
          </div>
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            title="Command palette (Ctrl/Cmd+K)"
            aria-label="Open command palette"
            className="p-1.5 rounded bg-[#171b24] hover:bg-[#222938] border border-[#252c3b] text-[#94a3b8] hover:text-white transition-colors shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
            className="p-1.5 rounded bg-[#171b24] hover:bg-[#222938] border border-[#252c3b] text-[#94a3b8] hover:text-white transition-colors shrink-0"
          >
            <Keyboard className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeProjectId) {
                setExportModalOpen(true);
              } else {
                setActiveSection('projects');
              }
            }}
            className="px-3.5 py-1.5 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">{activeProjectId ? 'Export Video' : 'Open Project'}</span>
            <span className="sm:hidden">{activeProjectId ? 'Export' : 'Open'}</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeSection === 'projects' && <ProjectsView />}
        {activeSection === 'editor' && <EditorWorkspace onOpenExportModal={() => setExportModalOpen(true)} />}
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center text-sm text-[#8b93a5]" role="status">
              Loading workspace...
            </div>
          }
        >
          {activeSection === 'code_editor' && <CodeEditorView />}
          {activeSection === 'ai_generator' && <AiGeneratorView />}
          {activeSection === 'assets' && <AssetLibraryView />}
          {activeSection === 'templates' && <TemplatesView />}
          {activeSection === 'render_queue' && (
            <RenderQueueView onOpenExportModal={() => setExportModalOpen(true)} />
          )}
          {activeSection === 'settings' && <SettingsView />}
        </Suspense>
      </main>

      {/* Global Export & Keyboard Shortcuts Modals */}
      <Suspense fallback={null}>
        {exportModalOpen && <ExportModal open onClose={() => setExportModalOpen(false)} />}
      </Suspense>
      <KeyboardShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onOpenExportModal={() => setExportModalOpen(true)}
      />

      {/* Toast Notifications */}
      {notices.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
        >
          {notices.map((n) => (
            <div
              key={n.id}
              className={`pointer-events-auto rounded px-3.5 py-2.5 text-xs border shadow-lg flex items-center justify-between gap-3 ${
                n.tone === 'error'
                  ? 'bg-[#2a1519] border-[#612530] text-[#fecaca]'
                  : n.tone === 'success'
                    ? 'bg-[#122620] border-[#1f4d3d] text-[#bbf7d0]'
                    : 'bg-[#181e2a] border-[#2d374c] text-[#e2e8f0]'
              }`}
            >
              <span>{n.message}</span>
              <button
                type="button"
                onClick={() => dismissNotice(n.id)}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
