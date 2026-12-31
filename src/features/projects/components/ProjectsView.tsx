import {
  Code2,
  Copy,
  Download,
  Film,
  FolderUp,
  LayoutTemplate,
  Pencil,
  Play,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ASPECT_PRESETS, VISUAL_STYLE_PRESETS } from '../../../shared/presets/stylePresets';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { Project, StylePresetId } from '../../../shared/types/project';
import { decodeProjectShare, encodeProjectShare } from '../shareProject';
import { INSTANT_SHOWCASE_TEMPLATES } from '../../templates/showcaseTemplates';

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

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0e1014] p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Onboarding Header & Quick Actions */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#222732] pb-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#f8fafc]">Projects</h1>
            <p className="text-sm text-[#8b93a5] max-w-xl">
              Local-first hybrid 2D motion graphics and Three.js 3D video studio. Build manually, script with Pseudocode/JS, or import JSON—fully offline with zero API keys required.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              New Project
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('code_editor')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1a1f29] hover:bg-[#232a38] border border-[#2a3140] text-xs font-medium text-[#e6e9f0] transition-colors whitespace-nowrap"
            >
              <Code2 className="w-3.5 h-3.5" />
              Code / Pseudocode
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('templates')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1a1f29] hover:bg-[#232a38] border border-[#2a3140] text-xs font-medium text-[#e6e9f0] transition-colors whitespace-nowrap"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              Start from Template
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1a1f29] hover:bg-[#232a38] border border-[#2a3140] text-xs font-medium text-[#e6e9f0] transition-colors whitespace-nowrap"
            >
              <FolderUp className="w-3.5 h-3.5" />
              Import Backup
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </div>
        </div>

        {/* Try Live Demo Quick-Launch Bar */}
        <section
          data-testid="live-demo-bar"
          className="rounded-lg bg-[#131822] border border-[#253045] p-4 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#38bdf8]">
                Try Live Demo — 1-Click 3D + 2D Starters
              </h2>
              <p className="text-xs text-[#94a3b8] mt-0.5">
                Open and immediately play a 6–8 second procedural Three.js + kinetic typography production right in the browser.
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#7c8599] whitespace-nowrap">
              Zero setup · 100% offline
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {INSTANT_SHOWCASE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => void handleLaunchLiveDemo(tpl.id)}
                className="text-left rounded bg-[#171d2a] hover:bg-[#1e2739] border border-[#283247] hover:border-[#3b82f6] p-3 transition-colors group flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: tpl.accentColor }}
                    />
                    <span className="text-xs font-semibold text-[#f8fafc] truncate">
                      {tpl.shortTitle}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8b93a5] line-clamp-1">{tpl.tagline}</p>
                </div>
                <span className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#222c40] group-hover:bg-[#3b82f6] text-[11px] font-semibold text-white shrink-0 transition-colors">
                  <Play className="w-3 h-3" />
                  Play
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Projects Grid */}
        {projects.length === 0 ? (
          <div className="border border-[#252b38] rounded-lg bg-[#14171d] p-12 text-center space-y-3">
            <Film className="w-8 h-8 text-[#64748b] mx-auto" />
            <h2 className="text-base font-semibold text-[#f1f5f9]">No projects yet</h2>
            <p className="text-xs text-[#8b93a5] max-w-md mx-auto">
              Create your first production workspace, import an existing JSON backup, or open one of the demonstration templates.
            </p>
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="px-4 py-2 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-white text-xs font-semibold"
            >
              Create First Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((proj) => {
              const isPortrait = proj.height > proj.width;
              const isSquare = proj.width === proj.height;
              const ratioText = isSquare ? '1:1' : isPortrait ? '9:16' : '16:9';

              return (
                <article
                  key={proj.projectId}
                  className="rounded-lg bg-[#14171d] border border-[#252a36] hover:border-[#394256] transition-colors flex flex-col overflow-hidden"
                >
                  {/* Visual Thumbnail Preview */}
                  <button
                    type="button"
                    onClick={() => openProject(proj.projectId)}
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
                        style={{ backgroundColor: proj.thumbnailAccent || '#3b82f6' }}
                      />
                      <span className="text-[10px] font-semibold text-[#e2e8f0] line-clamp-2 leading-tight">
                        {proj.scenes[0]?.name || proj.name}
                      </span>
                    </div>
                    <span className="mt-2 text-[11px] text-[#8b93a5]">{proj.thumbnailLabel}</span>
                  </button>

                  {/* Project Details & Actions */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      {renamingId === proj.projectId ? (
                        <input
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onBlur={() => {
                            if (renameDraft.trim()) void renameProject(proj.projectId, renameDraft.trim());
                            setRenamingId(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              if (renameDraft.trim()) void renameProject(proj.projectId, renameDraft.trim());
                              setRenamingId(null);
                            }
                            if (e.key === 'Escape') setRenamingId(null);
                          }}
                          autoFocus
                          aria-label="Rename project"
                          className="w-full bg-[#0e1014] border border-[#3b82f6] rounded px-2 py-0.5 text-sm font-semibold text-white focus:outline-none"
                        />
                      ) : (
                        <h2 className="text-sm font-semibold text-[#f8fafc] truncate">{proj.name}</h2>
                      )}
                      <div className="mt-1 text-xs text-[#8b93a5] flex flex-wrap items-center gap-1.5 font-mono tabular-nums">
                        <span>{ratioText}</span>
                        <span aria-hidden="true">·</span>
                        <span>{proj.width}×{proj.height}</span>
                        <span aria-hidden="true">·</span>
                        <span>{proj.duration.toFixed(1)}s</span>
                        <span aria-hidden="true">·</span>
                        <span>{proj.scenes.length} scenes</span>
                      </div>
                      <div className="mt-1 text-[11px] text-[#6b7487]">
                        Modified {formatDate(proj.updatedAt)}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#222732] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openProject(proj.projectId)}
                        className="px-3 py-1.5 rounded bg-[#222a3a] hover:bg-[#2c364b] text-xs font-semibold text-[#f1f5f9] transition-colors"
                      >
                        Open Editor
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleShareProject(proj)}
                          aria-label={`Copy share link for ${proj.name}`}
                          title="Share Project Link"
                          className="p-1.5 rounded text-[#8b93a5] hover:text-white hover:bg-[#202634]"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span className="ml-1 text-[11px]">Share</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(proj.projectId);
                            setRenameDraft(proj.name);
                          }}
                          aria-label={`Rename ${proj.name}`}
                          title="Rename project"
                          className="p-1.5 rounded text-[#8b93a5] hover:text-white hover:bg-[#202634]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void duplicateProject(proj.projectId)}
                          aria-label={`Duplicate ${proj.name}`}
                          title="Duplicate project"
                          className="p-1.5 rounded text-[#8b93a5] hover:text-white hover:bg-[#202634]"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportBackup(proj)}
                          aria-label={`Export backup for ${proj.name}`}
                          title="Export JSON backup"
                          className="p-1.5 rounded text-[#8b93a5] hover:text-white hover:bg-[#202634]"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProject(proj)}
                          aria-label={`Delete ${proj.name}`}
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
            })}
          </div>
        )}
      </div>

      {/* Create New Project Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md rounded-lg bg-[#14171d] border border-[#2a3140] p-5 space-y-4"
          >
            <h2 className="text-base font-semibold text-[#f8fafc]">Create New Project</h2>

            <label className="block space-y-1 text-xs">
              <span className="text-[#9aa3b5]">Project Name</span>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-[#3b82f6]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[#9aa3b5]">Resolution &amp; Aspect</span>
                <select
                  value={newAspect}
                  onChange={(e) => setNewAspect(e.target.value)}
                  className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-2.5 py-2 text-xs text-white"
                >
                  {ASPECT_PRESETS.map((p) => (
                    <option key={p.id} value={`${p.width}x${p.height}`}>
                      {p.name} ({p.ratioLabel})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[#9aa3b5]">Frame Rate</span>
                <select
                  value={newFps}
                  onChange={(e) => setNewFps(Number(e.target.value) as 24 | 30 | 60)}
                  className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-2.5 py-2 text-xs text-white"
                >
                  <option value={24}>24 FPS</option>
                  <option value={30}>30 FPS</option>
                  <option value={60}>60 FPS</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-[#9aa3b5]">Visual Style Preset</span>
              <select
                value={newStyle}
                onChange={(e) => setNewStyle(e.target.value as StylePresetId)}
                className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-2.5 py-2 text-xs text-white"
              >
                {VISUAL_STYLE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-3.5 py-2 rounded bg-[#1d222d] hover:bg-[#262d3c] text-xs text-[#cbd5e1]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-xs font-semibold text-white"
              >
                Create Project
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDeleteProject && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-lg bg-[#14171d] border border-[#2a3140] p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#f8fafc]">Delete Project?</h2>
            <p className="text-xs text-[#9aa3b5]">
              Are you sure you want to permanently delete &ldquo;{confirmDeleteProject.name}&rdquo;? This cannot be undone unless you exported a JSON backup.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteProject(null)}
                className="px-3.5 py-1.5 rounded bg-[#1d222d] text-xs text-[#cbd5e1]"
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
                className="px-3.5 py-1.5 rounded bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
