import { useState } from 'react';
import { useStudioStore } from '../../../shared/store/studioStore';
import { CaptionEditorDrawer } from './CaptionEditorDrawer';
import { EditorLeftSidebar } from './EditorLeftSidebar';
import { EditorTopBar } from './EditorTopBar';
import { InspectorPanel } from './InspectorPanel';
import { TimelinePanel } from './TimelinePanel';
import { ViewportCanvas } from './ViewportCanvas';

interface EditorWorkspaceProps {
  onOpenExportModal: () => void;
}

export function EditorWorkspace({ onOpenExportModal }: EditorWorkspaceProps) {
  const activeProject = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);
  const [captionsOpen, setCaptionsOpen] = useState(false);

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

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <EditorLeftSidebar onOpenCaptionsDrawer={() => setCaptionsOpen(true)} />
        <ViewportCanvas />
        <InspectorPanel />
      </div>

      <TimelinePanel />

      <CaptionEditorDrawer open={captionsOpen} onClose={() => setCaptionsOpen(false)} />
    </div>
  );
}
