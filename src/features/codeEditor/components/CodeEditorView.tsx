import { Eye, EyeOff, Play, ShieldCheck } from 'lucide-react';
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
import { CodeEditorHeader } from './CodeEditorHeader';
import {
  CodeEditorDiagnostics,
  CodeEditorModeSwitcher,
  ConfirmReplaceDialog,
  ParsedProjectPanel,
  PseudocodeCommandReference,
} from './CodeEditorPanels';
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
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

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
    <div className="h-full min-h-0 overflow-y-auto bg-[#0E1512] p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-5">
        <CodeEditorHeader
          activeProjectAvailable={Boolean(activeProject)}
          onLoadActiveProject={handleLoadActiveProject}
          onImportJsonFile={handleImportJsonFile}
          onExportJsonFile={handleExportJsonFile}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <CodeEditorModeSwitcher
            mode={mode}
            onChange={(nextMode) => {
              setMode(nextMode);
              setDiagnostics([]);
            }}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLivePreviewEnabled((prev) => !prev)}
              aria-pressed={livePreviewEnabled}
              data-testid="toggle-live-preview"
              className={`min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl border text-[13px] font-medium transition active:scale-[0.98] ${
                livePreviewEnabled
                  ? 'bg-[#1E2B24] border-[#8FBF9F]/60 text-[#8FBF9F]'
                  : 'bg-[#16201B] border-[#26362E] text-[#9BB0A5] hover:text-[#EEF3EF]'
              }`}
            >
              {livePreviewEnabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span>Live Preview: {livePreviewEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleValidateAndBuild()}
              disabled={running}
              className="min-h-[44px] flex items-center gap-2 px-4 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] disabled:opacity-50 text-[#0E1512] text-[13px] font-semibold transition active:scale-[0.98]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{running ? 'Running...' : 'Validate & Build'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 flex flex-col gap-4">
            {mode === 'script' && (
              <div className="rounded-xl bg-[#16201B] border border-[#26362E] px-4 py-3 text-[13px] text-[#EEF3EF] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#8FBF9F]" />
                <span>
                  Scripts run inside an isolated sandboxed iframe with network, DOM, and storage access blocked and a strict 1.8s timeout.
                </span>
              </div>
            )}

            <div className="rounded-xl bg-[#16201B] border border-[#26362E] overflow-hidden flex min-h-[380px]">
              <div
                aria-hidden="true"
                className="w-11 bg-[#0E1512] border-r border-[#26362E] py-3 px-2 text-right font-mono text-[12px] leading-[1.6] text-[#9BB0A5]/65 select-none shrink-0"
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
                rows={Math.max(18, lineCount)}
                className="flex-1 bg-transparent p-3 font-mono text-[13px] leading-[1.6] text-[#EEF3EF] focus:outline-none resize-none overflow-x-auto whitespace-pre"
              />
            </div>

            {mode === 'pseudocode' && <PseudocodeCommandReference />}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <CodeEditorDiagnostics diagnostics={diagnostics} onJumpToLine={jumpToDiagnosticLine} />

            {livePreviewEnabled && parsedProject && <LiveCanvasPreview project={parsedProject} />}

            {parsedProject ? (
              <ParsedProjectPanel
                project={parsedProject}
                hasActiveProject={Boolean(activeProject)}
                onOpenAsNew={() => void applyAsNewProject()}
                onAppend={appendToActiveProject}
                onRequestReplace={() => setConfirmReplaceOpen(true)}
              />
            ) : (
              <div className="rounded-xl bg-[#16201B] border border-[#26362E] p-8 text-center text-[13px] text-[#9BB0A5]">
                Fix the validation errors above and tap &ldquo;Validate &amp; Build&rdquo; to preview and open in the Video Editor.
              </div>
            )}
          </div>
        </div>
      </div>

      {confirmReplaceOpen && (
        <ConfirmReplaceDialog
          activeProject={activeProject}
          parsedProject={parsedProject}
          onCancel={() => setConfirmReplaceOpen(false)}
          onConfirm={replaceActiveProjectScenes}
        />
      )}
    </div>
  );
}
