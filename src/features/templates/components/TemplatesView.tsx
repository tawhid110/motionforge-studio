import { ArrowRight, Play, Sparkles } from 'lucide-react';
import { DemoPreviewThumb } from '../../../shared/components/DemoPreviewThumb';
import { STUDIO_TEMPLATES } from '../../../shared/presets/demoProjects';
import { useStudioStore } from '../../../shared/store/studioStore';
import { INSTANT_SHOWCASE_TEMPLATES } from '../showcaseTemplates';

export function TemplatesView() {
  const createProjectFromObject = useStudioStore((s) => s.createProjectFromObject);
  const setCurrentTime = useStudioStore((s) => s.setCurrentTime);
  const setIsPlaying = useStudioStore((s) => s.setIsPlaying);

  const handleLaunchShowcase = async (
    buildProject: () => ReturnType<(typeof INSTANT_SHOWCASE_TEMPLATES)[0]['buildProject']>,
  ) => {
    await createProjectFromObject(buildProject(), true);
    setCurrentTime(0);
    setIsPlaying(true);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0E1512] p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="border-b border-[#26362E] pb-4 space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-[#EEF3EF]">Production Templates</h1>
          <p className="text-[13px] sm:text-sm text-[#9BB0A5]">
            Multi-scene starter projects with 3D rigs, cameras, animations, and captions — ready offline.
          </p>
        </div>

        {/* 4 Polished 6–8s Instant 3D Showcase Starters */}
        <section className="space-y-3" data-testid="showcase-templates-section">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#8FBF9F]" />
              <h2 className="text-sm font-semibold text-[#EEF3EF]">Instant 3D Showcases</h2>
            </div>
            <span className="text-[13px] font-mono text-[#9BB0A5]">Three.js + 2D</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {INSTANT_SHOWCASE_TEMPLATES.map((tpl) => (
              <article
                key={tpl.id}
                className="rounded-xl bg-[#16201B] border border-[#26362E] hover:border-[#8FBF9F]/60 transition-colors p-4 flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-3">
                  <DemoPreviewThumb templateId={tpl.id} ratioLabel={tpl.ratioLabel} />
                  <div className="space-y-1">
                    <div className="text-[13px] font-mono text-[#9BB0A5] tabular-nums">
                      {tpl.ratioLabel} · {tpl.durationSec.toFixed(1)}s
                    </div>
                    <h3 className="text-sm font-semibold text-[#EEF3EF]">{tpl.name}</h3>
                    <p className="text-[13px] text-[#9BB0A5] leading-relaxed">{tpl.tagline}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleLaunchShowcase(tpl.buildProject)}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[13px] font-semibold text-[#0E1512] transition active:scale-[0.98]"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Open &amp; Play
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* Full Catalog */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-[#EEF3EF]">Multi-Scene Templates</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {STUDIO_TEMPLATES.map((tpl) => (
              <article
                key={tpl.id}
                className="rounded-xl bg-[#16201B] border border-[#26362E] hover:border-[#364B40] transition-colors p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[13px] text-[#9BB0A5]">
                    <span>{tpl.category}</span>
                    <span className="font-mono tabular-nums">
                      {tpl.ratioLabel} · {tpl.durationSec}s
                    </span>
                  </div>

                  <div className="h-1 w-10 rounded-full bg-[#8FBF9F]" />

                  <h3 className="text-sm font-semibold text-[#EEF3EF]">{tpl.name}</h3>
                  <p className="text-[13px] text-[#9BB0A5] leading-relaxed">{tpl.description}</p>
                </div>

                <div className="pt-3 border-t border-[#26362E] flex items-center justify-between gap-2">
                  <span className="text-[13px] font-mono text-[#9BB0A5] truncate">{tpl.engineLabel}</span>
                  <button
                    type="button"
                    onClick={() => void createProjectFromObject(tpl.buildProject(), true)}
                    className="min-h-[44px] flex items-center gap-1.5 px-4 rounded-xl bg-[#1E2B24] hover:bg-[#8FBF9F] text-[13px] font-semibold text-[#EEF3EF] hover:text-[#0E1512] border border-[#26362E] hover:border-[#8FBF9F] transition active:scale-[0.98] shrink-0"
                  >
                    Use Template
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
