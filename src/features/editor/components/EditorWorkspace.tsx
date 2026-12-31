import { Code2, Layers, List, SlidersHorizontal } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useStudioStore } from '../../../shared/store/studioStore';
import { CaptionEditorDrawer } from './CaptionEditorDrawer';
import { EditorLeftSidebar } from './EditorLeftSidebar';
import { EditorTopBar } from './EditorTopBar';
import { InspectorPanel } from './InspectorPanel';
import { TimelinePanel } from './TimelinePanel';
import { ViewportCanvas } from './ViewportCanvas';

const CodeEditorView = lazy(() =>
  import('../../codeEditor').then((module) => ({ default: module.CodeEditorView })),
);

type MobileEditorTab = 'timeline' | 'layers' | 'inspector' | 'code';

interface EditorWorkspaceProps {
  onOpenExportModal: () => void;
}

export function EditorWorkspace({ onOpenExportModal }: EditorWorkspaceProps) {
  const activeProject = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);
  const [captionsOpen, setCaptionsOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileEditorTab>('timeline');

  if (!activeProject) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3 bg-[#0e1014]">
        <h2 className="text-base font-semibold text-[#f1f5f9]">No Active Project Open</h2>
        <p className="text-xs text-[#8b93a5] max-w-md">
          Select an existing project, create a blank workspace, or start from a template to launch the video editor.
        </p>
        <button
          type="button"
          onClick={() => setActiveSection('projects')}
          className="px-4 py-2 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-white text-xs font-semibold"
        >
          Go to Projects
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0e1014]">
      <EditorTopBar onOpenExportModal={onOpenExportModal} />

      <div className="flex-1 min-h-0 grid grid-cols-1 grid-rows-[minmax(200px,42vh)_minmax(0,1fr)_44px] md:grid-cols-[286px_minmax(0,1fr)_296px] md:grid-rows-[minmax(0,1fr)_248px] overflow-hidden">
        <div className="hidden md:flex min-h-0 overflow-hidden md:col-start-1 md:row-start-1">
          <EditorLeftSidebar onOpenCaptionsDrawer={() => setCaptionsOpen(true)} />
        </div>
        <div className="min-w-0 min-h-0 overflow-hidden col-start-1 row-start-1 md:col-start-2">
          <ViewportCanvas />
        </div>
        <div className="hidden md:block min-h-0 overflow-hidden md:col-start-3 md:row-start-1">
          <InspectorPanel />
        </div>
        <div className="min-h-0 min-w-0 overflow-hidden col-start-1 row-start-2 md:col-span-3 md:row-start-2">
          <div className="hidden md:block h-full">
            <TimelinePanel />
          </div>
          <div className="md:hidden h-full">
            {mobileTab === 'timeline' && <TimelinePanel mobile />}
            {mobileTab === 'layers' && <EditorLeftSidebar mobile onOpenCaptionsDrawer={() => setCaptionsOpen(true)} />}
            {mobileTab === 'inspector' && <InspectorPanel mobile />}
            {mobileTab === 'code' && (
              <Suspense fallback={<div className="p-4 text-xs text-[#8b93a5]">Loading code editor…</div>}>
                <CodeEditorView />
              </Suspense>
            )}
          </div>
        </div>
        <nav
          aria-label="Mobile editor panels"
          role="tablist"
          className="md:hidden col-start-1 row-start-3 flex items-center justify-around border-t border-[#252a36] bg-[#14171d] px-1"
        >
          {([
            { id: 'timeline', label: 'Timeline', icon: List },
            { id: 'layers', label: 'Layers', icon: Layers },
            { id: 'inspector', label: 'Inspector', icon: SlidersHorizontal },
            { id: 'code', label: 'Code', icon: Code2 },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            const selected = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setMobileTab(tab.id)}
                className={`flex h-10 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] ${
                  selected ? 'text-[#60a5fa]' : 'text-[#8b93a5]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <CaptionEditorDrawer open={captionsOpen} onClose={() => setCaptionsOpen(false)} />
    </div>
  );
}
