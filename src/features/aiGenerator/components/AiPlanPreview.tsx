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
        <div className="rounded-xl bg-[#16201B] border border-[#26362E] p-10 text-center space-y-3">
          <Film className="w-8 h-8 text-[#8FBF9F] mx-auto" />
          <h2 className="text-base font-semibold text-[#EEF3EF]">Production Plan Preview</h2>
          <p className="text-[13px] text-[#9BB0A5] max-w-md mx-auto">
            Generated scenes appear here as validated structured JSON before touching your project.
          </p>
        </div>
      ) : (
        <div className="rounded-xl bg-[#16201B] border border-[#26362E] p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#26362E] pb-3">
            <div>
              <div className="flex items-center gap-1.5 text-[13px] text-[#8FBF9F] font-medium">
                <CheckCircle2 className="w-4 h-4" />
                Validated · {plan.scenes.length} Scenes ·{' '}
                {plan.scenes.reduce((a, scene) => a + scene.duration, 0).toFixed(1)}s
              </div>
              <h2 className="text-base font-bold text-[#EEF3EF] mt-0.5">{plan.title}</h2>
              <p className="text-[13px] text-[#9BB0A5]">{plan.summary}</p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={onCreateProject}
                className="min-h-[44px] px-4 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[#0E1512] text-[13px] font-semibold flex items-center gap-1.5 transition active:scale-[0.98]"
              >
                <PlusCircle className="w-4 h-4" /> New Project
              </button>
              {activeProject && (
                <>
                  <button
                    type="button"
                    onClick={onAppend}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#1E2B24] hover:bg-[#26362E] border border-[#26362E] text-[#EEF3EF] text-[13px] font-medium"
                  >
                    Append
                  </button>
                  <button
                    type="button"
                    onClick={onRequestReplace}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#251717] hover:bg-[#311E1E] border border-[#D97777]/50 text-[#F4C4C4] text-[13px] font-medium flex items-center gap-1.5"
                  >
                    <Replace className="w-4 h-4 text-[#D97777]" /> Replace
                  </button>
                </>
              )}
            </div>
          </div>
          {validationWarnings.length > 0 && (
            <div className="text-[13px] text-[#EAE0BE] bg-[#232016] border border-[#C4B68C]/50 rounded-xl px-3.5 py-2.5">
              {validationWarnings.join(' ')}
            </div>
          )}
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {plan.scenes.map((scene, idx) => (
              <div
                key={scene.scene_id + idx}
                className="p-3.5 rounded-xl bg-[#0E1512] border border-[#26362E] space-y-1.5"
              >
                <div className="flex items-center justify-between text-[13px] gap-2">
                  <span className="font-semibold text-[#EEF3EF]">
                    Scene {idx + 1}: {scene.name}
                  </span>
                  <span className="font-mono text-[#9BB0A5] shrink-0">
                    {scene.duration}s · {scene.engine}
                  </span>
                </div>
                <p className="text-[13px] text-[#EEF3EF]/90 italic">&ldquo;{scene.narration}&rdquo;</p>
                <div className="text-[13px] text-[#9BB0A5] flex flex-wrap gap-2">
                  <span>Headline: {scene.headline}</span>
                  <span aria-hidden="true">·</span>
                  <span>Camera: {scene.cameraMovement}</span>
                </div>
              </div>
            ))}
          </div>
          <details className="text-[13px]">
            <summary className="cursor-pointer text-[#9BB0A5] hover:text-[#EEF3EF]">
              Inspect Validated Raw JSON Output
            </summary>
            <pre className="mt-2 p-3 rounded-xl bg-[#0E1512] border border-[#26362E] text-[12px] font-mono text-[#9BB0A5] overflow-x-auto max-h-48">
              {rawJsonPreview}
            </pre>
          </details>
        </div>
      )}
    </div>
  );
}
