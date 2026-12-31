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

export function EditorWorkspace() {
  const activeProject = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);
  const [captionsOpen, setCaptionsOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileEditorTab>('timeline');

  if (!activeProject) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 bg-[#0E1512]">
        <h2 className="text-base font-semibold text-[#EEF3EF]">No Active Project Open</h2>
        <p className="text-[13px] text-[#9BB0A5] max-w-md">
          Select an existing project, create a blank workspace, or launch a live demo to open the video editor.
        </p>
        <button
          type="button"
          onClick={() => setActiveSection('projects')}
          className="min-h-[44px] px-5 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[#0E1512] text-[13px] font-semibold transition active:scale-[0.98]"
        >
          Go to Projects
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0E1512]">
      <EditorTopBar />

      <div className="flex-1 min-h-0 grid grid-cols-1 grid-rows-[minmax(280px,48vh)_minmax(0,1fr)_52px] md:grid-cols-[292px_minmax(0,1fr)_304px] md:grid-rows-[minmax(0,1fr)_248px] overflow-hidden">
        <div className="hidden md:flex min-h-0 h-full overflow-hidden md:col-start-1 md:row-start-1">
          <EditorLeftSidebar onOpenCaptionsDrawer={() => setCaptionsOpen(true)} />
        </div>
        <div className="min-w-0 min-h-0 h-full flex flex-col overflow-hidden col-start-1 row-start-1 md:col-start-2">
          <ViewportCanvas />
        </div>
        <div className="hidden md:flex min-h-0 h-full overflow-hidden md:col-start-3 md:row-start-1">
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
              <Suspense fallback={<div className="p-4 text-[13px] text-[#9BB0A5]">Loading code editor…</div>}>
                <CodeEditorView />
              </Suspense>
            )}
          </div>
        </div>
        <nav
          aria-label="Mobile editor panels"
          role="tablist"
          className="md:hidden col-start-1 row-start-3 flex items-center justify-around border-t border-[#26362E] bg-[#16201B] px-2"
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
                className={`min-h-[44px] min-w-0 flex-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[12px] font-medium transition active:scale-[0.98] ${
                  selected ? 'text-[#8FBF9F]' : 'text-[#9BB0A5]'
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
