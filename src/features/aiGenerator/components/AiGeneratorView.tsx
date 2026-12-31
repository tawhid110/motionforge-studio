import {
  AlertCircle,
  CheckCircle2,
  Clapperboard,
  Code2,
  Film,
  Loader2,
  PlusCircle,
  Replace,
  Settings,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { generateCaptionsFromSceneNarrations } from '../../../shared/captions/subtitleParser';
import {
  convertAiPlanToScenes,
  createBlankProject,
} from '../../../shared/presets/demoProjects';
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
          ? 'AI Assistant is currently disabled in Studio Settings. Enable it in Settings or continue with Manual / Code Editor.'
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
    <div className="flex-1 overflow-y-auto bg-[#0e1014] p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Optional AI Status Banner when Disabled or Unconfigured */}
        {statusChecked && !aiReady && (
          <div
            data-testid="ai-not-configured-banner"
            className="rounded-lg bg-[#171b24] border border-[#2c3547] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#f8fafc]">
                {!selectedProviderConfigured
                  ? 'AI not configured'
                  : 'Optional AI Assistant is disabled (Local-First Mode)'}
              </div>
              <p className="text-xs text-[#9aa3b5] max-w-2xl">
                {!selectedProviderConfigured
                  ? 'No external AI provider credentials are active on this server. MotionForge Studio remains 100% operational for manual editing, pseudocode scripting, 3D rendering, and video export.'
                  : 'You are running in local-only mode. Enable the optional AI Assistant in Settings whenever you want to generate scene plans from scripts.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSection('settings')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#222a3a] hover:bg-[#2d374c] text-xs font-medium text-white"
              >
                <Settings className="w-3.5 h-3.5" />
                Configure in Settings
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('code_editor')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1a1f29] hover:bg-[#242c3b] border border-[#2b3344] text-xs font-medium text-[#cbd5e1]"
              >
                <Code2 className="w-3.5 h-3.5" />
                Use Code Editor
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('editor')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1a1f29] hover:bg-[#242c3b] border border-[#2b3344] text-xs font-medium text-[#cbd5e1]"
              >
                <Clapperboard className="w-3.5 h-3.5" />
                Use Manual Editor
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Script & Generation Controls */}
          <form onSubmit={handleGenerate} className="lg:col-span-5 space-y-4">
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-[#f8fafc]">Optional AI Assistant</h1>
              <p className="text-xs text-[#8b93a5]">
                Optionally convert a narration script into the same validated scene format used by the Manual Editor and Code Editor.
              </p>
            </div>

            <div className="rounded-lg bg-[#14171d] border border-[#252b38] p-4 space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#cbd5e1]">Script or Video Brief</span>
                <div className="flex gap-1.5">
                  {SAMPLE_PROMPTS.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPrompt(SAMPLE_PROMPTS[idx])}
                      className="text-[11px] text-[#60a5fa] hover:underline"
                    >
                      Example {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={6}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Paste your narration script or describe the educational video..."
                className="w-full bg-[#0e1014] border border-[#2b3242] rounded p-3 text-xs text-[#f1f5f9] leading-relaxed focus:outline-none focus:border-[#3b82f6]"
              />

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#8b93a5]">Visual Style Preset</span>
                  <select
                    value={stylePreset}
                    onChange={(e) => setStylePreset(e.target.value as StylePresetId)}
                    className="w-full bg-[#0e1014] border border-[#2b3242] rounded px-2.5 py-1.5 text-xs"
                  >
                    {VISUAL_STYLE_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-[#8b93a5]">Target Aspect Ratio</span>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value as '9:16' | '16:9' | '1:1')}
                    className="w-full bg-[#0e1014] border border-[#2b3242] rounded px-2.5 py-1.5 text-xs"
                  >
                    <option value="9:16">9:16 Vertical (1080×1920)</option>
                    <option value="16:9">16:9 Landscape (1920×1080)</option>
                    <option value="1:1">1:1 Square (1080×1080)</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-[#8b93a5]">Target Duration (sec)</span>
                  <input
                    type="number"
                    min={10}
                    max={180}
                    value={targetDuration}
                    onChange={(e) => setTargetDuration(Number(e.target.value) || 30)}
                    className="w-full bg-[#0e1014] border border-[#2b3242] rounded px-2.5 py-1.5 font-mono text-xs"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-[#8b93a5]">Server AI Provider</span>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value as 'gemini' | 'openai_compatible')}
                    className="w-full bg-[#0e1014] border border-[#2b3242] rounded px-2.5 py-1.5 text-xs"
                  >
                    <option value="gemini">Gemini (gemini-helium)</option>
                    <option value="openai_compatible">OpenAI-Compatible Server Proxy</option>
                  </select>
                </label>
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded bg-[#2a1519] border border-[#5c232d] text-xs text-[#fca5a5] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !aiReady}
                className="w-full py-2.5 rounded bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-45 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>
                  {loading
                    ? 'Generating Validated Scene Plan...'
                    : !aiReady
                      ? 'AI Not Configured / Disabled'
                      : 'Generate Structured Scene Plan'}
                </span>
              </button>
            </div>
          </form>

        {/* Right Column: Validated Scene Plan Preview & Actions */}
        <div className="lg:col-span-7 space-y-4">
          {!plan ? (
            <div className="rounded-lg bg-[#14171d] border border-[#252b38] p-10 text-center space-y-2.5">
              <Film className="w-8 h-8 text-[#64748b] mx-auto" />
              <h2 className="text-sm font-semibold text-[#e6e9f0]">Production Plan Preview</h2>
              <p className="text-xs text-[#8b93a5] max-w-md mx-auto">
                Generated scenes appear here as validated structured JSON with duration, rendering engine, camera choreography, and narration before touching your project.
              </p>
            </div>
          ) : (
            <div className="rounded-lg bg-[#14171d] border border-[#252b38] p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#252b38] pb-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Validated Schema · {plan.scenes.length} Scenes ·{' '}
                    {plan.scenes.reduce((a, s) => a + s.duration, 0).toFixed(1)}s
                  </div>
                  <h2 className="text-base font-bold text-[#f8fafc] mt-0.5">{plan.title}</h2>
                  <p className="text-xs text-[#8b93a5]">{plan.summary}</p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void applyAsNewProject()}
                    className="px-3 py-1.5 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> New Project
                  </button>
                  {activeProject && (
                    <>
                      <button
                        type="button"
                        onClick={appendToActiveProject}
                        className="px-3 py-1.5 rounded bg-[#1e2533] hover:bg-[#293246] border border-[#2f394e] text-[#e6e9f0] text-xs font-medium"
                      >
                        Append to Current
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReplaceOpen(true)}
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
        </div>
      </div>

      {/* Confirm Overwrite Modal */}
      {confirmReplaceOpen && activeProject && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-lg bg-[#14171d] border border-[#2a3140] p-5 space-y-4">
            <h2 className="text-base font-semibold text-white">Replace Existing Scenes?</h2>
            <p className="text-xs text-[#9aa3b5]">
              This will replace all {activeProject.scenes.length} existing scenes in &ldquo;{activeProject.name}&rdquo; with the newly generated plan. You can undo this action in the Editor.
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
