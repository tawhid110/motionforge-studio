import { Code2, Film, FolderUp, LayoutTemplate, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DemoPreviewThumb } from '../../../shared/components/DemoPreviewThumb';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { Project, StylePresetId } from '../../../shared/types/project';
import { INSTANT_SHOWCASE_TEMPLATES } from '../../templates/showcaseTemplates';
import { decodeProjectShare, encodeProjectShare } from '../shareProject';
import { CreateProjectModal } from './CreateProjectModal';
import { ProjectCard } from './ProjectCard';

export function ProjectsView() {
  const projects = useStudioStore((s) => s.projects);
  const createProject = useStudioStore((s) => s.createProject);
  const createProjectFromObject = useStudioStore((s) => s.createProjectFromObject);
  const openProject = useStudioStore((s) => s.openProject);
  const setCurrentTime = useStudioStore((s) => s.setCurrentTime);
  const setIsPlaying = useStudioStore((s) => s.setIsPlaying);
  const renameProject = useStudioStore((s) => s.renameProject);
  const duplicateProject = useStudioStore((s) => s.duplicateProject);
  const deleteProject = useStudioStore((s) => s.deleteProject);
  const importProjectBackupJson = useStudioStore((s) => s.importProjectBackupJson);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);
  const pushNotice = useStudioStore((s) => s.pushNotice);
  const initialized = useStudioStore((s) => s.initialized);

  const consumedShareHash = useRef<string | null>(null);
  const handleLaunchLiveDemo = async (templateId: string) => {
    const tpl = INSTANT_SHOWCASE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    await createProjectFromObject(tpl.buildProject(), true);
    setCurrentTime(0);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (!initialized) return;
    const shareHash = window.location.hash;
    if (!shareHash.includes('share=') || consumedShareHash.current === shareHash) return;
    consumedShareHash.current = shareHash;

    void (async () => {
      try {
        const sharedProject = await decodeProjectShare(shareHash);
        const uniqueId = `proj_shared_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await createProjectFromObject({ ...sharedProject, projectId: uniqueId }, true);
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
        setCurrentTime(0);
        setIsPlaying(true);
      } catch (error) {
        pushNotice(
          'error',
          error instanceof Error ? error.message : 'Unable to open the shared project link.',
        );
      }
    })();
  }, [initialized, createProjectFromObject, pushNotice, setCurrentTime, setIsPlaying]);

  const handleShareProject = async (project: Project) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard access is unavailable in this browser.');
      }
      const shareHash = await encodeProjectShare(project);
      const shareUrl = `${window.location.origin}${window.location.pathname}${shareHash}`;
      await navigator.clipboard.writeText(shareUrl);
      pushNotice('success', `Share link copied for "${project.name}".`);
    } catch (error) {
      pushNotice(
        'error',
        error instanceof Error ? `Could not create share link: ${error.message}` : 'Could not create share link.',
      );
    }
  };

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState('Untitled Explainer');
  const [newAspect, setNewAspect] = useState('1920x1080');
  const [newFps, setNewFps] = useState<24 | 30 | 60>(30);
  const [newStyle, setNewStyle] = useState<StylePresetId>('scientific_explainer');

  const [confirmDeleteProject, setConfirmDeleteProject] = useState<Project | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) {
      pushNotice('error', 'Please enter a project name.');
      return;
    }
    const [w, h] = newAspect.split('x').map(Number);
    await createProject({
      name: clean,
      width: w || 1920,
      height: h || 1080,
      fps: newFps,
      stylePresetId: newStyle,
    });
    setCreateModalOpen(false);
    setNewName('Untitled Explainer');
  };

  const handleExportBackup = (proj: Project) => {
    const json = JSON.stringify(proj, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${proj.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.motionforge.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushNotice('success', `Exported project backup for "${proj.name}".`);
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json')) {
      pushNotice('error', 'Please select a valid .json MotionForge project backup.');
      e.target.value = '';
      return;
    }
    const text = await file.text();
    const res = await importProjectBackupJson(text);
    if (!res.ok) {
      pushNotice('error', res.error || 'Could not import project backup.');
    }
    e.target.value = '';
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0E1512] p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Intro & Primary Actions */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#EEF3EF]">Projects</h1>
            <p className="text-[13px] sm:text-sm text-[#9BB0A5]">
              Offline 2D &amp; 3D video studio — edit, code &amp; export MP4.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[#0E1512] text-sm font-semibold flex items-center justify-center gap-2 transition active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              New Project
            </button>

            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setActiveSection('templates')}
                className="min-h-[44px] px-3 rounded-xl bg-[#16201B] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF] flex items-center justify-center gap-2 transition active:scale-[0.98]"
              >
                <LayoutTemplate className="w-4 h-4 text-[#8FBF9F] shrink-0" />
                <span>Template</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('code_editor')}
                className="min-h-[44px] px-3 rounded-xl bg-[#16201B] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF] flex items-center justify-center gap-2 transition active:scale-[0.98]"
              >
                <Code2 className="w-4 h-4 text-[#8FBF9F] shrink-0" />
                <span>Code</span>
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="min-h-[44px] px-3 rounded-xl bg-[#16201B] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF] flex items-center justify-center gap-2 transition active:scale-[0.98]"
              >
                <FolderUp className="w-4 h-4 text-[#8FBF9F] shrink-0" />
                <span>Import</span>
              </button>
            </div>
            <input
              ref={importInputRef}
              type="file"
              accept=".json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </div>
        </section>

        {/* Try Live Demos: 2-column mobile, 4-column desktop */}
        <section data-testid="live-demo-bar" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#EEF3EF]">Try Live Demos</h2>
            <span className="text-[13px] text-[#9BB0A5]">Tap a card to play</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {INSTANT_SHOWCASE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => void handleLaunchLiveDemo(tpl.id)}
                className="group text-left rounded-xl bg-[#16201B] hover:bg-[#1E2B24] border border-[#26362E] hover:border-[#8FBF9F]/60 p-3 space-y-2.5 transition active:scale-[0.98]"
              >
                <DemoPreviewThumb templateId={tpl.id} ratioLabel={tpl.ratioLabel} />
                <div className="px-0.5">
                  <div className="text-[13px] sm:text-sm font-semibold text-[#EEF3EF] truncate">
                    {tpl.shortTitle}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Saved Projects */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#EEF3EF]">Saved Projects</h2>
            <span className="text-[13px] text-[#9BB0A5] tabular-nums">{projects.length}</span>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-xl bg-[#16201B] border border-[#26362E] p-8 text-center space-y-4">
              <Film className="w-8 h-8 text-[#8FBF9F] mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[#EEF3EF]">No saved projects yet</h3>
                <p className="text-[13px] text-[#9BB0A5] max-w-sm mx-auto">
                  Start a blank project, pick a live demo above, or import a backup file.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(true)}
                className="min-h-[44px] px-5 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[#0E1512] text-[13px] font-semibold transition active:scale-[0.98]"
              >
                Create First Project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((proj) => (
                <ProjectCard
                  key={proj.projectId}
                  project={proj}
                  isRenaming={renamingId === proj.projectId}
                  renameDraft={renameDraft}
                  onRenameDraftChange={setRenameDraft}
                  onOpen={() => openProject(proj.projectId)}
                  onShare={() => void handleShareProject(proj)}
                  onBeginRename={() => {
                    setRenamingId(proj.projectId);
                    setRenameDraft(proj.name);
                  }}
                  onCommitRename={() => {
                    if (renameDraft.trim()) void renameProject(proj.projectId, renameDraft.trim());
                    setRenamingId(null);
                  }}
                  onCancelRename={() => setRenamingId(null)}
                  onDuplicate={() => void duplicateProject(proj.projectId)}
                  onExport={() => handleExportBackup(proj)}
                  onDelete={() => setConfirmDeleteProject(proj)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Create New Project Modal */}
      {createModalOpen && (
        <CreateProjectModal
          name={newName}
          aspect={newAspect}
          fps={newFps}
          style={newStyle}
          onNameChange={setNewName}
          onAspectChange={setNewAspect}
          onFpsChange={setNewFps}
          onStyleChange={setNewStyle}
          onClose={() => setCreateModalOpen(false)}
          onSubmit={handleCreateSubmit}
        />
      )}

      {/* Confirm Delete Modal */}
      {confirmDeleteProject && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-[#16201B] border border-[#26362E] p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#EEF3EF]">Delete Project?</h2>
            <p className="text-[13px] text-[#9BB0A5] leading-relaxed">
              Permanently delete &ldquo;{confirmDeleteProject.name}&rdquo;? This cannot be undone unless you exported a JSON backup.
            </p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteProject(null)}
                className="min-h-[44px] px-4 rounded-xl bg-[#1E2B24] hover:bg-[#26362E] text-[13px] font-medium text-[#EEF3EF] transition active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = confirmDeleteProject.projectId;
                  setConfirmDeleteProject(null);
                  void deleteProject(id);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#D97777] hover:bg-[#E28888] text-[13px] font-semibold text-[#0E1512] transition active:scale-[0.98]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
