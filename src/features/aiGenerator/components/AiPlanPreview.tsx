import { CheckCircle2, Film, PlusCircle, Replace } from 'lucide-react';
import type { AiScenePlan } from '../../../shared/storage/projectValidation';
import type { Project } from '../../../shared/types/project';

export function AiPlanPreview({
  plan,
  activeProject,
  validationWarnings,
  rawJsonPreview,
  onCreateProject,
  onAppend,
  onRequestReplace,
}: {
  plan: AiScenePlan | null;
  activeProject: Project | null;
  validationWarnings: string[];
  rawJsonPreview: string;
  onCreateProject: () => void;
  onAppend: () => void;
  onRequestReplace: () => void;
}) {
  return (
    <div className="lg:col-span-7 space-y-4">
      {!plan ? (
        <div className="rounded-lg bg-[#14171d] border border-[#252b38] p-10 text-center space-y-2.5">
          <Film className="w-8 h-8 text-[#64748b] mx-auto" />
          <h2 className="text-sm font-semibold text-[#e6e9f0]">Production Plan Preview</h2>
          <p className="text-xs text-[#8b93a5] max-w-md mx-auto">
            Generated scenes appear here as validated structured JSON with duration, rendering engine, camera
            choreography, and narration before touching your project.
          </p>
        </div>
      ) : (
        <div className="rounded-lg bg-[#14171d] border border-[#252b38] p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#252b38] pb-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Validated Schema · {plan.scenes.length} Scenes ·{' '}
                {plan.scenes.reduce((a, scene) => a + scene.duration, 0).toFixed(1)}s
              </div>
              <h2 className="text-base font-bold text-[#f8fafc] mt-0.5">{plan.title}</h2>
              <p className="text-xs text-[#8b93a5]">{plan.summary}</p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={onCreateProject}
                className="px-3 py-1.5 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <PlusCircle className="w-3.5 h-3.5" /> New Project
              </button>
              {activeProject && (
                <>
                  <button
                    type="button"
                    onClick={onAppend}
                    className="px-3 py-1.5 rounded bg-[#1e2533] hover:bg-[#293246] border border-[#2f394e] text-[#e6e9f0] text-xs font-medium"
                  >
                    Append to Current
                  </button>
                  <button
                    type="button"
                    onClick={onRequestReplace}
                    className="px-3 py-1.5 rounded bg-[#2c1f1a] hover:bg-[#3d2821] border border-[#59362b] text-[#fdba74] text-xs font-medium flex items-center gap-1"
                  >
                    <Replace className="w-3.5 h-3.5" /> Replace Scenes
                  </button>
                </>
              )}
            </div>
          </div>
          {validationWarnings.length > 0 && (
            <div className="text-[11px] text-amber-300 bg-[#231e14] border border-[#4a3b1b] rounded px-3 py-2">
              {validationWarnings.join(' ')}
            </div>
          )}
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {plan.scenes.map((scene, idx) => (
              <div
                key={scene.scene_id + idx}
                className="p-3 rounded bg-[#181c25] border border-[#262d3b] space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#f1f5f9]">
                    Scene {idx + 1}: {scene.name}
                  </span>
                  <span className="font-mono text-[#94a3b8]">
                    {scene.duration}s · {scene.engine} · {scene.visual_type}
                  </span>
                </div>
                <p className="text-xs text-[#cbd5e1] italic">&ldquo;{scene.narration}&rdquo;</p>
                <div className="text-[11px] text-[#8b93a5] flex flex-wrap gap-2">
                  <span>Headline: {scene.headline}</span>
                  <span aria-hidden="true">·</span>
                  <span>Camera: {scene.cameraMovement}</span>
                  <span aria-hidden="true">·</span>
                  <span>Transition: {scene.transition}</span>
                </div>
              </div>
            ))}
          </div>
          <details className="text-xs">
            <summary className="cursor-pointer text-[#8b93a5] hover:text-[#e6e9f0]">
              Inspect Validated Raw JSON Output
            </summary>
            <pre className="mt-2 p-3 rounded bg-[#0c0e13] border border-[#232936] text-[11px] font-mono text-[#94a3b8] overflow-x-auto max-h-48">
              {rawJsonPreview}
            </pre>
          </details>
        </div>
      )}
    </div>
  );
}
