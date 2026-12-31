import { AlertCircle, Clapperboard, Code2, Loader2, Settings, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { generateCaptionsFromSceneNarrations } from '../../../shared/captions/subtitleParser';
import { convertAiPlanToScenes, createBlankProject } from '../../../shared/presets/demoProjects';
import { VISUAL_STYLE_PRESETS } from '../../../shared/presets/stylePresets';
import {
  computeProjectDuration,
  parseAndValidateAiScenePlan,
  type AiScenePlan,
} from '../../../shared/storage/projectValidation';
import { touchProject } from '../../../shared/store/projectMutations';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { StylePresetId } from '../../../shared/types/project';
import { fetchAiProviderStatus, requestAiScenePlan, type AiProviderStatusResponse } from '../api';
import { AiPlanPreview } from './AiPlanPreview';

const SAMPLE_PROMPTS = [
  'Explain how the human eye processes light. Start with light entering the eye, show the cornea and pupil, travel through the lens, reach the retina, and explain how photoreceptors transmit information to the brain.',
  'Create a 30-second astronomy explainer about our Solar System: introduce the Sun, demonstrate planetary orbits, compare relative planet sizes, and close with a cosmic summary.',
  'Explain how neurons transmit signals across synapses in the human brain using clean scientific labels and 3D anatomical views.',
];

export function AiGeneratorView() {
  const activeProject = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const globalSettings = useStudioStore((s) => s.globalSettings);
  const applyActiveProjectMutation = useStudioStore((s) => s.applyActiveProjectMutation);
  const createProjectFromObject = useStudioStore((s) => s.createProjectFromObject);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);
  const pushNotice = useStudioStore((s) => s.pushNotice);

  const [prompt, setPrompt] = useState(SAMPLE_PROMPTS[0]);
  const [stylePreset, setStylePreset] = useState<StylePresetId>('scientific_explainer');
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9' | '1:1'>('9:16');
  const [targetDuration, setTargetDuration] = useState(32);
  const [provider, setProvider] = useState<'gemini' | 'openai_compatible'>(
    globalSettings.defaultAiProvider === 'openai_compatible' ? 'openai_compatible' : 'gemini',
  );

  const [providerStatus, setProviderStatus] = useState<AiProviderStatusResponse | null>(null);
  const [statusChecked, setStatusChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [plan, setPlan] = useState<AiScenePlan | null>(null);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [rawJsonPreview, setRawJsonPreview] = useState<string>('');
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  useEffect(() => {
    void fetchAiProviderStatus()
      .then((res) => setProviderStatus(res))
      .catch(() => setProviderStatus(null))
      .finally(() => setStatusChecked(true));
  }, []);

  const selectedProviderConfigured =
    provider === 'gemini'
      ? Boolean(providerStatus?.providers.gemini.configured)
      : Boolean(providerStatus?.providers.openai_compatible.configured);

  const aiReady = globalSettings.aiEnabled && selectedProviderConfigured;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setValidationWarnings([]);

    if (!aiReady) {
      setErrorMsg(
        !globalSettings.aiEnabled
          ? 'AI Assistant is disabled in Settings. Enable it in Settings or continue with Manual / Code Editor.'
          : 'AI not configured on server. Configure an optional provider in server settings or continue with Manual / Code Editor.',
      );
      return;
    }

    if (prompt.trim().length < 6) {
      setErrorMsg('Please enter a script or topic description of at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const response = await requestAiScenePlan({
        prompt: prompt.trim(),
        stylePreset,
        aspectRatio,
        targetDuration,
        provider,
      });

      setRawJsonPreview(response.rawText);
      const validated = parseAndValidateAiScenePlan(response.rawText);
      if (!validated.ok || !validated.data) {
        setErrorMsg(validated.errors.join(' '));
        setPlan(null);
      } else {
        setPlan(validated.data);
        setValidationWarnings(validated.warnings);
        pushNotice('success', `Generated validated ${validated.data.scenes.length}-scene production plan.`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI scene generation failed.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const applyAsNewProject = async () => {
    if (!plan) return;
    const dims =
      aspectRatio === '9:16'
        ? { width: 1080, height: 1920 }
        : aspectRatio === '1:1'
          ? { width: 1080, height: 1080 }
          : { width: 1920, height: 1080 };
    const base = createBlankProject({ name: plan.title, ...dims, stylePresetId: stylePreset });
    const scenes = convertAiPlanToScenes(plan, stylePreset);
    const fullProject = touchProject({
      ...base,
      scenes,
      duration: computeProjectDuration(scenes),
      captions: generateCaptionsFromSceneNarrations(scenes),
    });
    await createProjectFromObject(fullProject, true);
  };

  const appendToActiveProject = () => {
    if (!plan || !activeProject) return;
    const scenes = convertAiPlanToScenes(plan, stylePreset);
    applyActiveProjectMutation((proj) => {
      const nextScenes = [...proj.scenes, ...scenes];
      return touchProject({
        ...proj,
        scenes: nextScenes,
        captions: generateCaptionsFromSceneNarrations(nextScenes),
      });
    });
    pushNotice('success', `Appended ${scenes.length} scenes to "${activeProject.name}".`);
    setActiveSection('editor');
  };

  const replaceActiveProjectScenes = () => {
    if (!plan || !activeProject) return;
    const scenes = convertAiPlanToScenes(plan, stylePreset);
    applyActiveProjectMutation((proj) =>
      touchProject({
        ...proj,
        scenes,
        captions: generateCaptionsFromSceneNarrations(scenes),
      }),
    );
    setConfirmReplaceOpen(false);
    pushNotice('success', `Replaced scenes in "${activeProject.name}" with AI plan.`);
    setActiveSection('editor');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0E1512] p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-5">
        {statusChecked && !aiReady && (
          <div
            data-testid="ai-not-configured-banner"
            className="rounded-xl bg-[#16201B] border border-[#26362E] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#EEF3EF]">
                {!selectedProviderConfigured
                  ? 'AI not configured (Local-First Mode)'
                  : 'Optional AI Assistant is disabled'}
              </div>
              <p className="text-[13px] text-[#9BB0A5] max-w-2xl">
                {!selectedProviderConfigured
                  ? 'MotionForge Studio runs 100% offline without AI credentials for manual editing, pseudocode scripting, 3D rendering, and video export.'
                  : 'Enable the optional AI Assistant in Settings whenever you want to generate scene plans from scripts.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSection('settings')}
                className="min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl bg-[#1E2B24] hover:bg-[#26362E] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF]"
              >
                <Settings className="w-4 h-4 text-[#8FBF9F]" />
                Settings
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('code_editor')}
                className="min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF]"
              >
                <Code2 className="w-4 h-4 text-[#8FBF9F]" />
                Code Editor
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('editor')}
                className="min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF]"
              >
                <Clapperboard className="w-4 h-4 text-[#8FBF9F]" />
                Manual Editor
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleGenerate} className="lg:col-span-5 space-y-4">
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-[#EEF3EF]">Optional AI Assistant</h1>
              <p className="text-[13px] text-[#9BB0A5]">
                Optionally convert a narration script into the same validated scene format used by the Manual and Code editors.
              </p>
            </div>

            <div className="rounded-xl bg-[#16201B] border border-[#26362E] p-4 space-y-4">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span className="font-medium text-[#EEF3EF]">Script or Brief</span>
                <div className="flex gap-2">
                  {SAMPLE_PROMPTS.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPrompt(SAMPLE_PROMPTS[idx])}
                      className="text-[13px] text-[#8FBF9F] hover:underline"
                    >
                      Ex {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={5}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Paste your narration script or describe the video..."
                className="w-full bg-[#0E1512] border border-[#26362E] rounded-xl p-3 text-[13px] text-[#EEF3EF] leading-relaxed focus:outline-none focus:border-[#8FBF9F]"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                <label className="space-y-1">
                  <span className="text-[#9BB0A5]">Visual Preset</span>
                  <select
                    value={stylePreset}
                    onChange={(e) => setStylePreset(e.target.value as StylePresetId)}
                    className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 text-[13px] text-[#EEF3EF]"
                  >
                    {VISUAL_STYLE_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[#9BB0A5]">Aspect Ratio</span>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value as '9:16' | '16:9' | '1:1')}
                    className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 text-[13px] text-[#EEF3EF]"
                  >
                    <option value="9:16">9:16 Vertical</option>
                    <option value="16:9">16:9 Landscape</option>
                    <option value="1:1">1:1 Square</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[#9BB0A5]">Duration (sec)</span>
                  <input
                    type="number"
                    min={10}
                    max={180}
                    value={targetDuration}
                    onChange={(e) => setTargetDuration(Number(e.target.value) || 30)}
                    className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 font-mono text-[13px] text-[#EEF3EF]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[#9BB0A5]">Provider</span>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value as 'gemini' | 'openai_compatible')}
                    className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 text-[13px] text-[#EEF3EF]"
                  >
                    <option value="gemini">Gemini</option>
                    <option value="openai_compatible">OpenAI-Compatible</option>
                  </select>
                </label>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-[#251717] border border-[#D97777]/50 text-[13px] text-[#F4C4C4] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97777]" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !aiReady}
                className="w-full min-h-[44px] rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] disabled:opacity-45 text-[#0E1512] text-[13px] font-semibold flex items-center justify-center gap-2 transition active:scale-[0.98]"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>
                  {loading
                    ? 'Generating Scene Plan...'
                    : !aiReady
                      ? 'AI Not Configured / Disabled'
                      : 'Generate Scene Plan'}
                </span>
              </button>
            </div>
          </form>

          <AiPlanPreview
            plan={plan}
            activeProject={activeProject}
            validationWarnings={validationWarnings}
            rawJsonPreview={rawJsonPreview}
            onCreateProject={() => void applyAsNewProject()}
            onAppend={appendToActiveProject}
            onRequestReplace={() => setConfirmReplaceOpen(true)}
          />
        </div>
      </div>

      {confirmReplaceOpen && activeProject && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-[#16201B] border border-[#26362E] p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#EEF3EF]">Replace Existing Scenes?</h2>
            <p className="text-[13px] text-[#9BB0A5] leading-relaxed">
              This replaces all {activeProject.scenes.length} existing scenes in &ldquo;{activeProject.name}&rdquo; with the newly generated plan.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReplaceOpen(false)}
                className="min-h-[44px] px-4 rounded-xl bg-[#1E2B24] text-[13px] text-[#EEF3EF]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={replaceActiveProjectScenes}
                className="min-h-[44px] px-4 rounded-xl bg-[#D97777] hover:bg-[#E28888] text-[13px] font-semibold text-[#0E1512]"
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
