import { ArrowRight, Play, Sparkles } from 'lucide-react';
import { STUDIO_TEMPLATES } from '../../../shared/presets/demoProjects';
import { useStudioStore } from '../../../shared/store/studioStore';
import { INSTANT_SHOWCASE_TEMPLATES } from '../showcaseTemplates';

export function TemplatesView() {
  const createProjectFromObject = useStudioStore((s) => s.createProjectFromObject);
  const setCurrentTime = useStudioStore((s) => s.setCurrentTime);
  const setIsPlaying = useStudioStore((s) => s.setIsPlaying);

  const handleLaunchShowcase = async (buildProject: () => ReturnType<typeof INSTANT_SHOWCASE_TEMPLATES[0]['buildProject']>) => {
    await createProjectFromObject(buildProject(), true);
    setCurrentTime(0);
    setIsPlaying(true);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0e1014] p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="border-b border-[#222732] pb-5">
          <h1 className="text-2xl font-bold text-[#f8fafc]">Production Templates</h1>
          <p className="text-xs text-[#8b93a5] mt-1">
            Every template creates a real, fully editable multi-scene project with configured cameras, animations, transitions, and captions—100% locally.
          </p>
        </div>

        {/* 4 Polished 6–8s Instant 3D Showcase Starters */}
        <section className="space-y-3" data-testid="showcase-templates-section">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#38bdf8]" />
              <h2 className="text-sm font-semibold text-[#f8fafc]">Instant 3D Showcase Starters (6–8s)</h2>
            </div>
            <span className="text-[11px] font-mono text-[#7c8599]">Procedural Three.js + Kinetic 2D</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {INSTANT_SHOWCASE_TEMPLATES.map((tpl) => (
              <article
                key={tpl.id}
                className="rounded-lg bg-[#141923] border border-[#283244] hover:border-[#3b82f6] transition-colors p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#8b93a5]">
                    <span>{tpl.engineLabel}</span>
                    <span className="font-mono tabular-nums text-[#cbd5e1]">
                      {tpl.ratioLabel} · {tpl.durationSec.toFixed(1)}s
                    </span>
                  </div>
                  <div className="h-1 w-12 rounded-full" style={{ backgroundColor: tpl.accentColor }} />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">{tpl.name}</h3>
                  <p className="text-xs text-[#9aa3b5] leading-relaxed">{tpl.tagline}</p>
                </div>

                <div className="pt-3 border-t border-[#222938] flex items-center justify-between">
                  <span className="text-[11px] font-mono text-[#7c8599]">Ready to play</span>
                  <button
                    type="button"
                    onClick={() => void handleLaunchShowcase(tpl.buildProject)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-xs font-semibold text-white transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Open &amp; Play
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Full Catalog */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-[#e6e9f0]">Full Multi-Scene Templates</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {STUDIO_TEMPLATES.map((tpl) => (
              <article
                key={tpl.id}
                className="rounded-lg bg-[#14171d] border border-[#252b38] hover:border-[#394256] transition-colors p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#8b93a5]">
                    <span>{tpl.category}</span>
                    <span className="font-mono tabular-nums">
                      {tpl.ratioLabel} · {tpl.durationSec}s
                    </span>
                  </div>

                  <div className="h-1 w-10 rounded-full" style={{ backgroundColor: tpl.accentColor }} />

                  <h3 className="text-sm font-semibold text-[#f8fafc]">{tpl.name}</h3>
                  <p className="text-xs text-[#9aa3b5] leading-relaxed">{tpl.description}</p>
                </div>

                <div className="pt-3 border-t border-[#222732] flex items-center justify-between">
                  <span className="text-[11px] font-mono text-[#7c8599]">{tpl.engineLabel}</span>
                  <button
                    type="button"
                    onClick={() => void createProjectFromObject(tpl.buildProject(), true)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#222a3a] hover:bg-[#3b82f6] text-xs font-semibold text-white transition-colors"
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
