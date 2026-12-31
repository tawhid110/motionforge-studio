import { Menu, Search, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { AiGeneratorView } from '../features/aiGenerator';
import {
  CommandPalette,
  EditorWorkspace,
  KeyboardShortcutsModal,
  resolveStudioShortcut,
  stepTimeByFrames,
} from '../features/editor';
import { ProjectsView } from '../features/projects';
import { useStudioStore } from '../shared/store/studioStore';
import { StudioMenuDrawer } from './StudioMenuDrawer';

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
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    void initializeStudio();
  }, [initializeStudio]);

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
      <div className="h-screen w-screen bg-[#0E1512] flex items-center justify-center text-sm text-[#9BB0A5]">
        Loading MotionForge Studio...
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-[#0E1512] text-[#EEF3EF] flex flex-col overflow-hidden">
      {/* Minimal Forest & Sage Header: App Name, Search, Export, Menu */}
      <header className="h-14 px-4 bg-[#16201B] border-b border-[#26362E] flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setActiveSection('projects')}
          className="min-h-[44px] flex items-center text-[15px] sm:text-base font-bold tracking-tight text-[#EEF3EF] whitespace-nowrap shrink-0 transition active:scale-[0.98]"
        >
          MotionForge Studio
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            title="Search & commands (Ctrl/Cmd+K)"
            aria-label="Open command palette"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[#9BB0A5] hover:text-[#EEF3EF] flex items-center justify-center transition active:scale-[0.98]"
          >
            <Search className="w-4 h-4" />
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
            className="min-h-[44px] px-4 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[#0E1512] text-[13px] sm:text-sm font-semibold transition active:scale-[0.98] whitespace-nowrap"
          >
            Export
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            title="Open studio menu"
            aria-label="Open studio menu"
            aria-expanded={menuOpen}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[#EEF3EF] flex items-center justify-center transition active:scale-[0.98] relative"
          >
            <Menu className="w-5 h-5" />
            {activeRenderCount > 0 && (
              <span className="sr-only">{activeRenderCount} active renders</span>
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeSection === 'projects' && <ProjectsView />}
        {activeSection === 'editor' && <EditorWorkspace />}
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center text-sm text-[#9BB0A5]" role="status">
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

      {/* Slide-over Navigation & Secondary Tools Menu */}
      <StudioMenuDrawer
        open={menuOpen}
        activeSection={activeSection}
        activeRenderCount={activeRenderCount}
        onSelectSection={setActiveSection}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onClose={() => setMenuOpen(false)}
      />

      {/* Global Modals */}
      <Suspense fallback={null}>
        {exportModalOpen && <ExportModal open onClose={() => setExportModalOpen(false)} />}
      </Suspense>
      <KeyboardShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onOpenExportModal={() => setExportModalOpen(true)}
      />

      {/* Forest & Sage Toast Notifications */}
      {notices.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2 sm:max-w-sm pointer-events-none"
        >
          {notices.map((n) => (
            <div
              key={n.id}
              className={`pointer-events-auto rounded-xl px-4 py-3 text-[13px] border shadow-lg flex items-center justify-between gap-3 ${
                n.tone === 'error'
                  ? 'bg-[#251717] border-[#D97777]/50 text-[#F4C4C4]'
                  : n.tone === 'success'
                    ? 'bg-[#16271F] border-[#8FBF9F]/50 text-[#EEF3EF]'
                    : 'bg-[#16201B] border-[#26362E] text-[#EEF3EF]'
              }`}
            >
              <span>{n.message}</span>
              <button
                type="button"
                onClick={() => dismissNotice(n.id)}
                aria-label="Dismiss notification"
                className="min-h-[32px] min-w-[32px] -mr-1 rounded-lg flex items-center justify-center opacity-75 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
