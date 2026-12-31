import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Code2,
  FileJson,
  Info,
  PlusCircle,
  Replace,
  ShieldCheck,
} from 'lucide-react';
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
    { id: 'pseudocode', label: 'Pseudocode', icon: Code2 },
    { id: 'script', label: 'JS / TS', icon: ShieldCheck },
    { id: 'json', label: 'JSON', icon: FileJson },
  ] as const;

  return (
    <div className="flex items-center gap-1 bg-[#16201B] border border-[#26362E] rounded-xl p-1">
      {modes.map((item) => {
        const Icon = item.icon;
        const selected = mode === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`min-h-[40px] flex items-center gap-1.5 px-3 rounded-lg text-[13px] font-medium transition active:scale-[0.98] ${
              selected ? 'bg-[#8FBF9F] text-[#0E1512]' : 'text-[#9BB0A5] hover:text-[#EEF3EF]'
            }`}
          >
            <Icon className="w-4 h-4" />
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
    <div
      data-testid="code-editor-diagnostics"
      className="rounded-xl bg-[#16201B] border border-[#26362E] p-4 space-y-2.5"
    >
      <div className="text-[13px] font-semibold text-[#EEF3EF]">Diagnostics ({diagnostics.length})</div>
      <div className="space-y-2 max-h-48 overflow-y-auto">
        {diagnostics.map((diagnostic, index) => (
          <button
            type="button"
            key={index}
            onClick={() => onJumpToLine(diagnostic.line)}
            aria-label={`Jump to line ${diagnostic.line}: ${diagnostic.message}`}
            className={`w-full text-left px-3 py-2.5 rounded-xl text-[13px] flex items-start gap-2.5 border transition ${
              diagnostic.severity === 'error'
                ? 'bg-[#251717] border-[#D97777]/50 text-[#F4C4C4]'
                : diagnostic.severity === 'warning'
                  ? 'bg-[#232016] border-[#C4B68C]/50 text-[#EAE0BE]'
                  : 'bg-[#16261F] border-[#8FBF9F]/40 text-[#EEF3EF]'
            }`}
          >
            {diagnostic.severity === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97777]" />
            ) : diagnostic.severity === 'warning' ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C4B68C]" />
            ) : (
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#8FBF9F]" />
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
    <div
      data-testid="code-editor-preview"
      className="rounded-xl bg-[#16201B] border border-[#26362E] p-4 space-y-4"
    >
      <div className="space-y-1 border-b border-[#26362E] pb-3">
        <div className="flex items-center gap-1.5 text-[13px] text-[#8FBF9F] font-medium">
          <CheckCircle2 className="w-4 h-4" />
          Valid Project · {project.scenes.length} Scenes · {project.duration.toFixed(1)}s
        </div>
        <h2 className="text-base font-bold text-[#EEF3EF]">{project.name}</h2>
        <div className="text-[13px] font-mono text-[#9BB0A5] tabular-nums">
          {project.width}×{project.height} · {project.fps} FPS · {project.captions.length} captions
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onOpenAsNew}
          className="min-h-[44px] flex items-center gap-1.5 px-4 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[#0E1512] text-[13px] font-semibold transition active:scale-[0.98]"
        >
          <PlusCircle className="w-4 h-4" />
          Open as New
        </button>
        {hasActiveProject && (
          <>
            <button
              type="button"
              onClick={onAppend}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#1E2B24] hover:bg-[#26362E] border border-[#26362E] text-[#EEF3EF] text-[13px] font-medium transition active:scale-[0.98]"
            >
              Append
            </button>
            <button
              type="button"
              onClick={onRequestReplace}
              className="min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl bg-[#251717] hover:bg-[#311E1E] border border-[#D97777]/45 text-[#F4C4C4] text-[13px] font-medium transition active:scale-[0.98]"
            >
              <Replace className="w-4 h-4 text-[#D97777]" />
              Replace Active
            </button>
          </>
        )}
      </div>

      <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
        {project.scenes.map((scene, index) => (
          <div key={scene.id + index} className="p-3 rounded-xl bg-[#0E1512] border border-[#26362E] space-y-1">
            <div className="flex items-center justify-between text-[13px] gap-2">
              <span className="font-semibold text-[#EEF3EF] truncate">
                {index + 1}. {scene.name}
              </span>
              <span className="font-mono text-[#9BB0A5] tabular-nums shrink-0">
                {scene.duration}s · {scene.engine}
              </span>
            </div>
            <div className="text-[13px] text-[#9BB0A5] flex flex-wrap gap-2">
              <span>{scene.objects.length} layers</span>
              <span aria-hidden="true">·</span>
              <span>Camera: {scene.camera.movement}</span>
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
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl bg-[#16201B] border border-[#26362E] p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#EEF3EF]">Replace Active Scenes?</h2>
        <p className="text-[13px] text-[#9BB0A5] leading-relaxed">
          This replaces all {activeProject.scenes.length} scene(s) in &ldquo;{activeProject.name}&rdquo; with{' '}
          {parsedProject.scenes.length} scene(s) from the Code Editor.
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 rounded-xl bg-[#1E2B24] hover:bg-[#26362E] text-[13px] text-[#EEF3EF]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] px-4 rounded-xl bg-[#D97777] hover:bg-[#E28888] text-[13px] font-semibold text-[#0E1512]"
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
    <details className="rounded-xl bg-[#16201B] border border-[#26362E] px-4 py-3 text-[13px] text-[#9BB0A5]">
      <summary className="cursor-pointer font-medium text-[#EEF3EF]">Pseudocode Command Reference</summary>
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[12px] text-[#9BB0A5]">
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
