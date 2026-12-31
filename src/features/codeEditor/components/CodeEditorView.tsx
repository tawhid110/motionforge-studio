import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Code2,
  Download,
  Eye,
  EyeOff,
  FileJson,
  Info,
  Play,
  PlusCircle,
  RefreshCw,
  Replace,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { generateCaptionsFromSceneNarrations } from '../../../shared/captions/subtitleParser';
import { validateProjectPayload } from '../../../shared/storage/projectValidation';
import { touchProject } from '../../../shared/store/projectMutations';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { Project } from '../../../shared/types/project';
import { getSourceLineRange } from '../diagnosticNavigation';
import { parsePseudocodeToProject, serializeProjectToPseudocode } from '../pseudocodeParser';
import { SAMPLE_PSEUDOCODE, SAMPLE_TS_SCRIPT } from '../samples';
import { executeSandboxedSceneScript } from '../sandboxRunner';
import type { CodeEditorMode, ParseDiagnostic } from '../types';
import { LiveCanvasPreview } from './LiveCanvasPreview';

export function CodeEditorView() {
  const activeProject = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const assets = useStudioStore((s) => s.assets);
  const createProjectFromObject = useStudioStore((s) => s.createProjectFromObject);
  const applyActiveProjectMutation = useStudioStore((s) => s.applyActiveProjectMutation);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);
  const pushNotice = useStudioStore((s) => s.pushNotice);

  const [mode, setMode] = useState<CodeEditorMode>('pseudocode');
  const [pseudoSource, setPseudoSource] = useState<string>(SAMPLE_PSEUDOCODE);
  const [scriptSource, setScriptSource] = useState<string>(SAMPLE_TS_SCRIPT);
  const [jsonSource, setJsonSource] = useState<string>(() => {
    const initial = parsePseudocodeToProject(SAMPLE_PSEUDOCODE);
    return initial.project ? JSON.stringify(initial.project, null, 2) : '{}';
  });

  const [running, setRunning] = useState(false);
  const [parsedProject, setParsedProject] = useState<Project | null>(() => {
    return parsePseudocodeToProject(SAMPLE_PSEUDOCODE).project;
  });
  const [diagnostics, setDiagnostics] = useState<ParseDiagnostic[]>([]);
  const [livePreviewEnabled, setLivePreviewEnabled] = useState<boolean>(true);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Real-time debounced Pseudocode DSL parsing when side-by-side Live Preview is enabled
  useEffect(() => {
    if (!livePreviewEnabled || mode !== 'pseudocode') return;
    const timer = window.setTimeout(() => {
      const res = parsePseudocodeToProject(pseudoSource, assets);
      setDiagnostics(res.diagnostics);
      if (res.ok && res.project) {
        setParsedProject(res.project);
      } else {
        setParsedProject(null);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [pseudoSource, assets, livePreviewEnabled, mode]);

  const currentCode = mode === 'pseudocode' ? pseudoSource : mode === 'script' ? scriptSource : jsonSource;
  const setCurrentCode = (next: string) => {
    if (mode === 'pseudocode') setPseudoSource(next);
    else if (mode === 'script') setScriptSource(next);
    else setJsonSource(next);
  };

  const lineCount = Math.max(1, currentCode.split('\n').length);

  const jumpToDiagnosticLine = (requestedLine: number) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const range = getSourceLineRange(currentCode, requestedLine);
    textarea.focus();
    textarea.setSelectionRange(range.start, range.end);
    const lineHeight = Number.parseFloat(window.getComputedStyle(textarea).lineHeight) || 20;
    textarea.scrollTop = Math.max(0, (range.line - 1) * lineHeight - textarea.clientHeight / 3);
  };

  const handleValidateAndBuild = async () => {
    setRunning(true);
    setDiagnostics([]);

    try {
      if (mode === 'pseudocode') {
        const res = parsePseudocodeToProject(pseudoSource, assets);
        setDiagnostics(res.diagnostics);
        setParsedProject(res.project);
        if (res.ok && res.project) {
          setJsonSource(JSON.stringify(res.project, null, 2));
          pushNotice('success', `Parsed ${res.project.scenes.length} scene(s) from pseudocode.`);
        }
      } else if (mode === 'script') {
        const res = await executeSandboxedSceneScript(scriptSource, assets);
        setDiagnostics(res.diagnostics);
        setParsedProject(res.project);
        if (res.ok && res.project) {
          setJsonSource(JSON.stringify(res.project, null, 2));
          pushNotice('success', `Sandboxed script built ${res.project.scenes.length} scene(s).`);
        }
      } else {
        try {
          const raw = JSON.parse(jsonSource);
          const validated = validateProjectPayload(raw);
          if (!validated.ok || !validated.data) {
            setParsedProject(null);
            setDiagnostics(
              validated.errors.map((msg) => ({ line: 1, severity: 'error' as const, message: msg })),
            );
          } else {
            setParsedProject(validated.data);
            setDiagnostics(
              validated.warnings.map((msg) => ({ line: 1, severity: 'warning' as const, message: msg })),
            );
            pushNotice('success', `Validated JSON project "${validated.data.name}".`);
          }
        } catch (err) {
          setParsedProject(null);
          setDiagnostics([
            {
              line: 1,
              severity: 'error',
              message: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'parse error'}`,
            },
          ]);
        }
      }
    } finally {
      setRunning(false);
    }
  };

  const handleLoadActiveProject = () => {
    if (!activeProject) {
      pushNotice('info', 'Open a project first to load it into the Code Editor.');
      return;
    }
    if (mode === 'pseudocode') {
      const code = serializeProjectToPseudocode(activeProject);
      setPseudoSource(code);
      const res = parsePseudocodeToProject(code, assets);
      setParsedProject(res.project);
      setDiagnostics(res.diagnostics);
    } else if (mode === 'json') {
      const serialized = JSON.stringify(activeProject, null, 2);
      setJsonSource(serialized);
      setParsedProject(activeProject);
      setDiagnostics([]);
    } else {
      setMode('pseudocode');
      const code = serializeProjectToPseudocode(activeProject);
      setPseudoSource(code);
      const res = parsePseudocodeToProject(code, assets);
      setParsedProject(res.project);
      setDiagnostics(res.diagnostics);
    }
    pushNotice('info', `Loaded "${activeProject.name}" into the Code Editor.`);
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setMode('json');
    setJsonSource(text);
    try {
      const parsed = JSON.parse(text);
      const validated = validateProjectPayload(parsed);
      if (validated.ok && validated.data) {
        setParsedProject(validated.data);
        setDiagnostics(validated.warnings.map((w) => ({ line: 1, severity: 'warning', message: w })));
        pushNotice('success', `Loaded JSON file "${file.name}".`);
      } else {
        setParsedProject(null);
        setDiagnostics(validated.errors.map((err) => ({ line: 1, severity: 'error', message: err })));
      }
    } catch (err) {
      setParsedProject(null);
      setDiagnostics([
        { line: 1, severity: 'error', message: `Could not parse JSON: ${err instanceof Error ? err.message : 'invalid file'}` },
      ]);
    }
    e.target.value = '';
  };

  const handleExportJsonFile = () => {
    const target = parsedProject ?? activeProject;
    if (!target) {
      pushNotice('error', 'Validate a scene plan or open a project before exporting JSON.');
      return;
    }
    const blob = new Blob([JSON.stringify(target, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${target.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.motionforge.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushNotice('success', `Exported structured JSON for "${target.name}".`);
  };

  const applyAsNewProject = async () => {
    if (!parsedProject) return;
    await createProjectFromObject(
      {
        ...parsedProject,
        projectId: `proj_code_${Date.now()}`,
      },
      true,
    );
  };

  const appendToActiveProject = () => {
    if (!parsedProject || !activeProject) return;
    const stampedScenes = parsedProject.scenes.map((s, idx) => ({
      ...s,
      id: `scene_code_${Date.now()}_${idx}`,
      objects: s.objects.map((o, j) => ({ ...o, id: `obj_code_${Date.now()}_${idx}_${j}` })),
    }));
    applyActiveProjectMutation((proj) => {
      const nextScenes = [...proj.scenes, ...stampedScenes];
      return touchProject({
        ...proj,
        scenes: nextScenes,
        captions: generateCaptionsFromSceneNarrations(nextScenes),
      });
    });
    pushNotice('success', `Appended ${stampedScenes.length} scene(s) to "${activeProject.name}".`);
    setActiveSection('editor');
  };

  const replaceActiveProjectScenes = () => {
    if (!parsedProject || !activeProject) return;
    applyActiveProjectMutation((proj) =>
      touchProject({
        ...proj,
        width: parsedProject.width,
        height: parsedProject.height,
        fps: parsedProject.fps,
        scenes: parsedProject.scenes,
        captions: generateCaptionsFromSceneNarrations(parsedProject.scenes),
      }),
    );
    setConfirmReplaceOpen(false);
    pushNotice('success', `Replaced scenes in "${activeProject.name}" from Code Editor.`);
    setActiveSection('editor');
  };

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-[#0e1014] p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#222732] pb-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-[#f8fafc]">Code &amp; Pseudocode Editor</h1>
            <p className="text-xs text-[#8b93a5] max-w-2xl">
              Author multi-scene 2D &amp; 3D productions 100% locally using MotionForge Pseudocode, sandboxed JavaScript/TypeScript, or structured JSON—no external AI keys required.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleLoadActiveProject}
              disabled={!activeProject}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1a1f29] hover:bg-[#232a38] disabled:opacity-40 border border-[#2a3140] text-xs font-medium text-[#e6e9f0]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Load Active Project
            </button>
            <button
              type="button"
              onClick={() => jsonFileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1a1f29] hover:bg-[#232a38] border border-[#2a3140] text-xs font-medium text-[#e6e9f0]"
            >
              <Upload className="w-3.5 h-3.5" />
              Import JSON
            </button>
            <button
              type="button"
              onClick={handleExportJsonFile}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1a1f29] hover:bg-[#232a38] border border-[#2a3140] text-xs font-medium text-[#e6e9f0]"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            <input
              ref={jsonFileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportJsonFile}
              className="hidden"
            />
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 bg-[#14171d] border border-[#252b38] rounded p-1">
            {(
              [
                { id: 'pseudocode', label: 'Pseudocode DSL', icon: Code2 },
                { id: 'script', label: 'Sandboxed JS / TS', icon: ShieldCheck },
                { id: 'json', label: 'Structured JSON', icon: FileJson },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setDiagnostics([]);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                    active ? 'bg-[#222a3a] text-white' : 'text-[#8b93a5] hover:text-[#e6e9f0]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLivePreviewEnabled((prev) => !prev)}
              aria-pressed={livePreviewEnabled}
              data-testid="toggle-live-preview"
              className={`flex items-center gap-1.5 px-3 py-2 rounded border text-xs font-medium transition-colors ${
                livePreviewEnabled
                  ? 'bg-[#152438] border-[#2c4e75] text-[#93c5fd]'
                  : 'bg-[#14171d] border-[#252b38] text-[#8b93a5] hover:text-[#e6e9f0]'
              }`}
            >
              {livePreviewEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Live Preview: {livePreviewEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleValidateAndBuild()}
              disabled={running}
              className="flex items-center gap-1.5 px-4 py-2 rounded bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{running ? 'Running...' : 'Validate & Build Scenes'}</span>
            </button>
          </div>
        </div>

        {/* Two-column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Line-Numbered Code Pane */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {mode === 'script' && (
              <div className="rounded bg-[#111c24] border border-[#1f3b4d] px-3.5 py-2.5 text-xs text-[#93c5fd] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#38bdf8]" />
                <span>
                  Scripts run inside an isolated opaque-origin sandboxed iframe with network, DOM, and storage access blocked and a strict 1.8s execution timeout.
                </span>
              </div>
            )}

            <div className="rounded-lg bg-[#11141b] border border-[#252b38] overflow-hidden flex min-h-[420px]">
              {/* Line Number Gutter */}
              <div
                aria-hidden="true"
                className="w-11 bg-[#0c0e13] border-r border-[#1f2430] py-3 px-2 text-right font-mono text-[11px] leading-[1.6] text-[#556075] select-none shrink-0"
              >
                {Array.from({ length: lineCount }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                ref={textareaRef}
                data-testid="code-editor-textarea"
                spellCheck={false}
                value={currentCode}
                onChange={(e) => setCurrentCode(e.target.value)}
                rows={Math.max(20, lineCount)}
                className="flex-1 bg-transparent p-3 font-mono text-xs leading-[1.6] text-[#e6e9f0] focus:outline-none resize-none overflow-x-auto whitespace-pre"
              />
            </div>

            {mode === 'pseudocode' && (
              <details className="rounded bg-[#14171d] border border-[#252b38] px-3.5 py-2.5 text-xs text-[#9aa3b5]">
                <summary className="cursor-pointer font-medium text-[#cbd5e1]">
                  Pseudocode Command Reference
                </summary>
                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] text-[#94a3b8]">
                  <div>PROJECT &quot;Title&quot;</div>
                  <div>FORMAT 9:16 | 16:9 | 1:1</div>
                  <div>FPS 24 | 30 | 60</div>
                  <div>SCENE &quot;Name&quot; DURATION 5 ... END</div>
                  <div>BACKGROUND &quot;#FDF8EE&quot; [TO &quot;#182438&quot;]</div>
                  <div>TEXT &quot;Heading&quot; [AT x,y] [SIZE n] [COLOR &quot;#HEX&quot;]</div>
                  <div>ANIMATE TEXT FADE_IN|WORD_REVEAL DURATION 2</div>
                  <div>MODEL &quot;assets/eyeball.glb&quot; [SCALE 1]</div>
                  <div>ROTATE Y 360 DURATION 8</div>
                  <div>CAMERA ZOOM_IN|ORBIT_360 DURATION 5</div>
                  <div>CALLOUT &quot;Title&quot; &quot;Detail&quot; AT 50,78</div>
                  <div>LOWER_THIRD &quot;Title&quot; &quot;Subtitle&quot; AT 8,82</div>
                  <div>TRANSITION CROSS_DISSOLVE DURATION 0.5</div>
                </div>
              </details>
            )}
          </div>

          {/* Right: Diagnostics + Unified Scene Preview + Apply Actions */}
          <div className="lg:col-span-5 space-y-4">
            {/* Diagnostics */}
            {diagnostics.length > 0 && (
              <div
                data-testid="code-editor-diagnostics"
                className="rounded-lg bg-[#14171d] border border-[#252b38] p-3.5 space-y-2"
              >
                <div className="text-xs font-semibold text-[#e6e9f0]">
                  Validation Diagnostics ({diagnostics.length})
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {diagnostics.map((d, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => jumpToDiagnosticLine(d.line)}
                      aria-label={`Jump to line ${d.line}: ${d.message}`}
                      className={`px-2.5 py-2 rounded text-xs flex items-start gap-2 border ${
                        d.severity === 'error'
                          ? 'bg-[#2a1519] border-[#5c232d] text-[#fca5a5]'
                          : d.severity === 'warning'
                            ? 'bg-[#231e14] border-[#4a3b1b] text-[#fcd34d]'
                            : 'bg-[#131d2a] border-[#253b54] text-[#93c5fd]'
                      }`}
                    >
                      {d.severity === 'error' ? (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      ) : d.severity === 'warning' ? (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      ) : (
                        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      )}
                      <span>
                        <strong className="font-mono">Line {d.line}:</strong> {d.message}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Side-by-side Live 2D/3D Canvas Preview */}
            {livePreviewEnabled && parsedProject && <LiveCanvasPreview project={parsedProject} />}

            {/* Parsed Project Output */}
            {parsedProject ? (
              <div
                data-testid="code-editor-preview"
                className="rounded-lg bg-[#14171d] border border-[#252b38] p-4 space-y-4"
              >
                <div className="space-y-1 border-b border-[#252b38] pb-3">
                  <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Valid Unified Project · {parsedProject.scenes.length} Scenes · {parsedProject.duration.toFixed(1)}s
                  </div>
                  <h2 className="text-base font-bold text-[#f8fafc]">{parsedProject.name}</h2>
                  <div className="text-[11px] font-mono text-[#8b93a5] tabular-nums">
                    {parsedProject.width}×{parsedProject.height} · {parsedProject.fps} FPS · {parsedProject.captions.length} captions
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void applyAsNewProject()}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-white text-xs font-semibold"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    Open as New Project
                  </button>
                  {activeProject && (
                    <>
                      <button
                        type="button"
                        onClick={appendToActiveProject}
                        className="px-3 py-2 rounded bg-[#1e2533] hover:bg-[#293246] border border-[#2f394e] text-[#e6e9f0] text-xs font-medium"
                      >
                        Append to Active
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReplaceOpen(true)}
                        className="flex items-center gap-1 px-3 py-2 rounded bg-[#2c1f1a] hover:bg-[#3d2821] border border-[#59362b] text-[#fdba74] text-xs font-medium"
                      >
                        <Replace className="w-3.5 h-3.5" />
                        Replace Active
                      </button>
                    </>
                  )}
                </div>

                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {parsedProject.scenes.map((sc, idx) => (
                    <div
                      key={sc.id + idx}
                      className="p-3 rounded bg-[#181c25] border border-[#262d3b] space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#f1f5f9]">
                          {idx + 1}. {sc.name}
                        </span>
                        <span className="font-mono text-[#94a3b8] tabular-nums">
                          {sc.duration}s · {sc.engine} · {sc.objects.length} obj
                        </span>
                      </div>
                      <div className="text-[11px] text-[#8b93a5] flex flex-wrap gap-2">
                        <span>BG {sc.backgroundColor}</span>
                        <span aria-hidden="true">·</span>
                        <span>Camera: {sc.camera.movement}</span>
                        <span aria-hidden="true">·</span>
                        <span>Transition: {sc.transitionIn.type}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-[#14171d] border border-[#252b38] p-8 text-center space-y-2 text-xs text-[#8b93a5]">
                Fix the validation errors above and click &ldquo;Validate &amp; Build Scenes&rdquo; to preview and open in the Video Editor.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirm Replace Modal */}
      {confirmReplaceOpen && activeProject && parsedProject && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-lg bg-[#14171d] border border-[#2a3140] p-5 space-y-4">
            <h2 className="text-base font-semibold text-white">Replace Scenes in Active Project?</h2>
            <p className="text-xs text-[#9aa3b5]">
              This replaces all {activeProject.scenes.length} scene(s) in &ldquo;{activeProject.name}&rdquo; with {parsedProject.scenes.length} scene(s) from the Code Editor. You can undo this change in the Video Editor.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReplaceOpen(false)}
                className="px-3 py-1.5 rounded bg-[#1d222d] text-xs text-[#cbd5e1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={replaceActiveProjectScenes}
                className="px-3.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white"
              >
                Confirm Replace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
