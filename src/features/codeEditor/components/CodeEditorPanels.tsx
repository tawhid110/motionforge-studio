import { AlertCircle, AlertTriangle, CheckCircle2, Code2, FileJson, Info, PlusCircle, Replace, ShieldCheck } from 'lucide-react';
import type { Project } from '../../../shared/types/project';
import type { CodeEditorMode, ParseDiagnostic } from '../types';

export function CodeEditorModeSwitcher({
  mode,
  onChange,
}: {
  mode: CodeEditorMode;
  onChange: (mode: CodeEditorMode) => void;
}) {
  const modes = [
    { id: 'pseudocode', label: 'Pseudocode DSL', icon: Code2 },
    { id: 'script', label: 'Sandboxed JS / TS', icon: ShieldCheck },
    { id: 'json', label: 'Structured JSON', icon: FileJson },
  ] as const;

  return (
    <div className="flex items-center gap-1 bg-[#14171d] border border-[#252b38] rounded p-1">
      {modes.map((item) => {
        const Icon = item.icon;
        const selected = mode === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
              selected ? 'bg-[#222a3a] text-white' : 'text-[#8b93a5] hover:text-[#e6e9f0]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function CodeEditorDiagnostics({
  diagnostics,
  onJumpToLine,
}: {
  diagnostics: ParseDiagnostic[];
  onJumpToLine: (line: number) => void;
}) {
  if (diagnostics.length === 0) return null;

  return (
    <div data-testid="code-editor-diagnostics" className="rounded-lg bg-[#14171d] border border-[#252b38] p-3.5 space-y-2">
      <div className="text-xs font-semibold text-[#e6e9f0]">Validation Diagnostics ({diagnostics.length})</div>
      <div className="space-y-1.5 max-h-44 overflow-y-auto">
        {diagnostics.map((diagnostic, index) => (
          <button
            type="button"
            key={index}
            onClick={() => onJumpToLine(diagnostic.line)}
            aria-label={`Jump to line ${diagnostic.line}: ${diagnostic.message}`}
            className={`px-2.5 py-2 rounded text-xs flex items-start gap-2 border ${
              diagnostic.severity === 'error'
                ? 'bg-[#2a1519] border-[#5c232d] text-[#fca5a5]'
                : diagnostic.severity === 'warning'
                  ? 'bg-[#231e14] border-[#4a3b1b] text-[#fcd34d]'
                  : 'bg-[#131d2a] border-[#253b54] text-[#93c5fd]'
            }`}
          >
            {diagnostic.severity === 'error' ? (
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            ) : diagnostic.severity === 'warning' ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            )}
            <span>
              <strong className="font-mono">Line {diagnostic.line}:</strong> {diagnostic.message}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function ParsedProjectPanel({
  project,
  hasActiveProject,
  onOpenAsNew,
  onAppend,
  onRequestReplace,
}: {
  project: Project;
  hasActiveProject: boolean;
  onOpenAsNew: () => void;
  onAppend: () => void;
  onRequestReplace: () => void;
}) {
  return (
    <div data-testid="code-editor-preview" className="rounded-lg bg-[#14171d] border border-[#252b38] p-4 space-y-4">
      <div className="space-y-1 border-b border-[#252b38] pb-3">
        <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Valid Unified Project · {project.scenes.length} Scenes · {project.duration.toFixed(1)}s
        </div>
        <h2 className="text-base font-bold text-[#f8fafc]">{project.name}</h2>
        <div className="text-[11px] font-mono text-[#8b93a5] tabular-nums">
          {project.width}×{project.height} · {project.fps} FPS · {project.captions.length} captions
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onOpenAsNew}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-white text-xs font-semibold"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          Open as New Project
        </button>
        {hasActiveProject && (
          <>
            <button
              type="button"
              onClick={onAppend}
              className="px-3 py-2 rounded bg-[#1e2533] hover:bg-[#293246] border border-[#2f394e] text-[#e6e9f0] text-xs font-medium"
            >
              Append to Active
            </button>
            <button
              type="button"
              onClick={onRequestReplace}
              className="flex items-center gap-1 px-3 py-2 rounded bg-[#2c1f1a] hover:bg-[#3d2821] border border-[#59362b] text-[#fdba74] text-xs font-medium"
            >
              <Replace className="w-3.5 h-3.5" />
              Replace Active
            </button>
          </>
        )}
      </div>

      <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
        {project.scenes.map((scene, index) => (
          <div key={scene.id + index} className="p-3 rounded bg-[#181c25] border border-[#262d3b] space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#f1f5f9]">
                {index + 1}. {scene.name}
              </span>
              <span className="font-mono text-[#94a3b8] tabular-nums">
                {scene.duration}s · {scene.engine} · {scene.objects.length} obj
              </span>
            </div>
            <div className="text-[11px] text-[#8b93a5] flex flex-wrap gap-2">
              <span>BG {scene.backgroundColor}</span>
              <span aria-hidden="true">·</span>
              <span>Camera: {scene.camera.movement}</span>
              <span aria-hidden="true">·</span>
              <span>Transition: {scene.transitionIn.type}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ConfirmReplaceDialog({
  activeProject,
  parsedProject,
  onCancel,
  onConfirm,
}: {
  activeProject: Project | null;
  parsedProject: Project | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!activeProject || !parsedProject) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg bg-[#14171d] border border-[#2a3140] p-5 space-y-4">
        <h2 className="text-base font-semibold text-white">Replace Scenes in Active Project?</h2>
        <p className="text-xs text-[#9aa3b5]">
          This replaces all {activeProject.scenes.length} scene(s) in &ldquo;{activeProject.name}&rdquo; with{' '}
          {parsedProject.scenes.length} scene(s) from the Code Editor. You can undo this change in the Video Editor.
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded bg-[#1d222d] text-xs text-[#cbd5e1]">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-3.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white"
          >
            Confirm Replace
          </button>
        </div>
      </div>
    </div>
  );
}

export function PseudocodeCommandReference() {
  return (
    <details className="rounded bg-[#14171d] border border-[#252b38] px-3.5 py-2.5 text-xs text-[#9aa3b5]">
      <summary className="cursor-pointer font-medium text-[#cbd5e1]">Pseudocode Command Reference</summary>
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
  );
}
