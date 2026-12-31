import { CheckCircle2, Database, HardDrive, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { detectSupportedExportFormats } from '../../../shared/rendering/compositor';
import { dbEstimateStorageBytes } from '../../../shared/storage/indexedDb';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { PreviewQuality } from '../../../shared/types/project';
import { fetchAiProviderStatus, type AiProviderStatusResponse } from '../../aiGenerator';

export function SettingsView() {
  const globalSettings = useStudioStore((s) => s.globalSettings);
  const updateGlobalSettings = useStudioStore((s) => s.updateGlobalSettings);
  const projects = useStudioStore((s) => s.projects);
  const assets = useStudioStore((s) => s.assets);
  const pushNotice = useStudioStore((s) => s.pushNotice);

  const [storage, setStorage] = useState<{ usedBytes: number; quotaBytes: number }>({ usedBytes: 0, quotaBytes: 0 });
  const [aiStatus, setAiStatus] = useState<AiProviderStatusResponse | null>(null);
  const supportedFormats = detectSupportedExportFormats();

  const refreshDiagnostics = async () => {
    const [est, ai] = await Promise.all([
      dbEstimateStorageBytes(),
      fetchAiProviderStatus().catch(() => null),
    ]);
    setStorage(est);
    setAiStatus(ai);
  };

  useEffect(() => {
    void refreshDiagnostics();
  }, []);

  const formatMb = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

  return (
    <div className="flex-1 overflow-y-auto bg-[#0E1512] p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="border-b border-[#26362E] pb-4">
          <h1 className="text-xl sm:text-2xl font-bold text-[#EEF3EF]">Settings</h1>
          <p className="text-[13px] sm:text-sm text-[#9BB0A5] mt-1">
            Performance defaults, local persistence, optional AI proxy status, and browser export codecs.
          </p>
        </div>

        <section className="rounded-xl bg-[#16201B] border border-[#26362E] p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#EEF3EF]">Performance &amp; Persistence</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
            <label className="space-y-1.5">
              <span className="text-[#9BB0A5]">Default Preview Quality</span>
              <select
                value={globalSettings.defaultPreviewQuality}
                onChange={(e) => {
                  void updateGlobalSettings({ defaultPreviewQuality: e.target.value as PreviewQuality });
                  pushNotice('success', 'Updated default preview quality.');
                }}
                className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF]"
              >
                <option value="draft">Draft Preview (Lowest CPU/GPU)</option>
                <option value="normal">Normal Preview (Balanced)</option>
                <option value="high">High Preview (Crispest Canvas)</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-[#9BB0A5]">Optional AI Provider Mode</span>
              <select
                value={globalSettings.defaultAiProvider}
                onChange={(e) => {
                  const next = e.target.value as 'none' | 'gemini' | 'openai_compatible';
                  void updateGlobalSettings({
                    defaultAiProvider: next,
                    aiEnabled: next !== 'none',
                  });
                  pushNotice(
                    'success',
                    next === 'none'
                      ? 'Switched to 100% local-only mode (AI Assistant disabled).'
                      : `Enabled optional AI provider (${next}).`,
                  );
                }}
                className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF]"
              >
                <option value="none">Disabled — 100% Local Only</option>
                <option value="gemini">Gemini Server Proxy</option>
                <option value="openai_compatible">OpenAI-Compatible Server Proxy</option>
              </select>
            </label>
          </div>

          <div className="space-y-3 pt-2 text-[13px] text-[#EEF3EF]">
            <label className="flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={globalSettings.autosaveEnabled}
                onChange={(e) => void updateGlobalSettings({ autosaveEnabled: e.target.checked })}
                className="mt-0.5 accent-[#8FBF9F]"
              />
              <span>Automatically save project changes locally to IndexedDB</span>
            </label>
            <label className="flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={globalSettings.resourceConsciousMode}
                onChange={(e) => void updateGlobalSettings({ resourceConsciousMode: e.target.checked })}
                className="mt-0.5 accent-[#8FBF9F]"
              />
              <span>Resource-conscious mode (1-job render queue and on-demand WebGL frames)</span>
            </label>
            <label className="flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={globalSettings.aiEnabled}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  void updateGlobalSettings({
                    aiEnabled: enabled,
                    defaultAiProvider: enabled
                      ? globalSettings.defaultAiProvider === 'none'
                        ? 'gemini'
                        : globalSettings.defaultAiProvider
                      : 'none',
                  });
                }}
                className="mt-0.5 accent-[#8FBF9F]"
              />
              <span>Enable Optional AI Assistant module (never required for editing or export)</span>
            </label>
          </div>
        </section>

        <section className="rounded-xl bg-[#16201B] border border-[#26362E] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#EEF3EF]">Optional Server AI Providers</h2>
            <button
              type="button"
              onClick={() => void refreshDiagnostics()}
              className="min-h-[36px] flex items-center gap-1.5 px-3 rounded-xl bg-[#1E2B24] hover:bg-[#26362E] text-[13px] text-[#8FBF9F] transition"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
          <p className="text-[13px] text-[#9BB0A5]">
            MotionForge works completely offline without AI keys. Server credentials are optional and never stored in the browser.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
            <div className="p-3.5 rounded-xl bg-[#0E1512] border border-[#26362E] space-y-1">
              <div className="font-semibold text-[#EEF3EF]">Gemini API (Optional)</div>
              <div className="text-[#9BB0A5] font-mono">
                Model: {aiStatus?.providers.gemini.model ?? 'gemini-helium'}
              </div>
              <div className={aiStatus?.providers.gemini.configured ? 'text-[#8FBF9F]' : 'text-[#9BB0A5]'}>
                {aiStatus?.providers.gemini.configured
                  ? 'Configured on server'
                  : 'Not configured on server (Manual & Code Editor active)'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0E1512] border border-[#26362E] space-y-1">
              <div className="font-semibold text-[#EEF3EF]">OpenAI-Compatible Proxy</div>
              <div className="text-[#9BB0A5] font-mono">
                Model: {aiStatus?.providers.openai_compatible.model ?? 'Unset'}
              </div>
              <div className={aiStatus?.providers.openai_compatible.configured ? 'text-[#8FBF9F]' : 'text-[#9BB0A5]'}>
                {aiStatus?.providers.openai_compatible.configured
                  ? 'Configured via server environment'
                  : 'Not configured — optional'}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-[#16201B] border border-[#26362E] p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#EEF3EF]">Local Storage &amp; Export Codecs</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
            <div className="p-3.5 rounded-xl bg-[#0E1512] border border-[#26362E] space-y-1">
              <div className="flex items-center gap-2 font-semibold text-[#EEF3EF]">
                <Database className="w-4 h-4 text-[#8FBF9F]" /> IndexedDB Workspace
              </div>
              <div className="text-[#9BB0A5] font-mono tabular-nums">
                {projects.length} projects · {assets.length} local assets
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0E1512] border border-[#26362E] space-y-1">
              <div className="flex items-center gap-2 font-semibold text-[#EEF3EF]">
                <HardDrive className="w-4 h-4 text-[#8FBF9F]" /> Browser Storage Estimate
              </div>
              <div className="text-[#9BB0A5] font-mono tabular-nums">
                Used: {formatMb(storage.usedBytes)}
                {storage.quotaBytes > 0 ? ` / ${formatMb(storage.quotaBytes)}` : ''}
              </div>
            </div>
          </div>

          <div className="space-y-2 text-[13px]">
            <div className="text-[#9BB0A5] font-medium">Supported MediaRecorder Formats:</div>
            {supportedFormats.length === 0 ? (
              <div className="text-[#C4B68C]">No MediaRecorder video codecs detected in this browser.</div>
            ) : (
              <div className="space-y-1.5">
                {supportedFormats.map((fmt) => (
                  <div key={fmt.mimeType} className="flex items-center gap-2 text-[#EEF3EF] font-mono text-[13px]">
                    <CheckCircle2 className="w-4 h-4 text-[#8FBF9F] shrink-0" />
                    <span>{fmt.label}</span>
                    <span className="text-[#9BB0A5]">({fmt.mimeType})</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
