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
    <div className="flex-1 overflow-y-auto bg-[#0e1014] p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="border-b border-[#222732] pb-5">
          <h1 className="text-2xl font-bold text-[#f8fafc]">Studio Settings</h1>
          <p className="text-xs text-[#8b93a5] mt-1">
            Configure performance defaults, autosave behavior, rendering preferences, and review server AI &amp; browser codec capabilities.
          </p>
        </div>

        {/* Performance & Autosave */}
        <section className="rounded-lg bg-[#14171d] border border-[#252b38] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#f1f5f9]">Performance &amp; Persistence</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1.5">
              <span className="text-[#9aa3b5]">Default Preview Quality</span>
              <select
                value={globalSettings.defaultPreviewQuality}
                onChange={(e) => {
                  void updateGlobalSettings({ defaultPreviewQuality: e.target.value as PreviewQuality });
                  pushNotice('success', 'Updated default preview quality.');
                }}
                className="w-full bg-[#0e1014] border border-[#2c3344] rounded px-3 py-2 text-xs text-white"
              >
                <option value="draft">Draft Preview (Lowest CPU/GPU)</option>
                <option value="normal">Normal Preview (Balanced)</option>
                <option value="high">High Preview (Crispest Canvas)</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-[#9aa3b5]">Optional AI Provider Mode</span>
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
                className="w-full bg-[#0e1014] border border-[#2c3344] rounded px-3 py-2 text-xs text-white"
              >
                <option value="none">Disabled — 100% Local Only (No AI)</option>
                <option value="gemini">Gemini Server Proxy (gemini-helium)</option>
                <option value="openai_compatible">OpenAI-Compatible Server Proxy</option>
              </select>
            </label>
          </div>

          <div className="space-y-2.5 pt-2 text-xs text-[#cbd5e1]">
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={globalSettings.autosaveEnabled}
                onChange={(e) => void updateGlobalSettings({ autosaveEnabled: e.target.checked })}
              />
              <span>Automatically save project changes locally to IndexedDB (offline-first)</span>
            </label>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={globalSettings.resourceConsciousMode}
                onChange={(e) => void updateGlobalSettings({ resourceConsciousMode: e.target.checked })}
              />
              <span>Resource-conscious mode (sequential 1-job render queue and on-demand WebGL frames)</span>
            </label>
            <label className="flex items-center gap-2.5">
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
              />
              <span>Enable Optional AI Assistant module (never required for editing, scripting, or exporting)</span>
            </label>
          </div>
        </section>

        {/* Optional Server AI Provider Status (Zero Client API Key UI) */}
        <section className="rounded-lg bg-[#14171d] border border-[#252b38] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#f1f5f9]">Optional Server-Side AI Providers</h2>
            <button
              type="button"
              onClick={() => void refreshDiagnostics()}
              className="flex items-center gap-1 text-xs text-[#60a5fa] hover:underline"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Status
            </button>
          </div>
          <p className="text-xs text-[#8b93a5]">
            MotionForge works completely offline and without AI keys. If you choose to enable AI later, credentials are configured strictly on the backend server via environment variables and never entered or stored in the browser.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded bg-[#181c25] border border-[#262d3b] space-y-1">
              <div className="font-semibold text-[#f1f5f9]">Gemini API (Optional)</div>
              <div className="text-[#9aa3b5] font-mono">
                Model: {aiStatus?.providers.gemini.model ?? 'gemini-helium'}
              </div>
              <div className={aiStatus?.providers.gemini.configured ? 'text-emerald-400' : 'text-[#9aa3b5]'}>
                {aiStatus?.providers.gemini.configured
                  ? 'Configured on server'
                  : 'Not configured on server (optional — Manual & Code Editor active)'}
              </div>
            </div>
            <div className="p-3 rounded bg-[#181c25] border border-[#262d3b] space-y-1">
              <div className="font-semibold text-[#f1f5f9]">OpenAI-Compatible Proxy (Optional)</div>
              <div className="text-[#9aa3b5] font-mono">
                Model: {aiStatus?.providers.openai_compatible.model ?? 'Unset'}
              </div>
              <div className={aiStatus?.providers.openai_compatible.configured ? 'text-emerald-400' : 'text-[#9aa3b5]'}>
                {aiStatus?.providers.openai_compatible.configured
                  ? 'Configured via server environment'
                  : 'Not configured — set OPENAI_COMPAT_* in server environment if desired'}
              </div>
            </div>
          </div>
        </section>

        {/* Browser Codec & Local Storage Diagnostics */}
        <section className="rounded-lg bg-[#14171d] border border-[#252b38] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#f1f5f9]">Local Storage &amp; Browser Export Codecs</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded bg-[#181c25] border border-[#262d3b] space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#e6e9f0]">
                <Database className="w-3.5 h-3.5 text-[#60a5fa]" /> IndexedDB Workspace
              </div>
              <div className="text-[#9aa3b5] font-mono tabular-nums">
                {projects.length} projects · {assets.length} local assets
              </div>
            </div>
            <div className="p-3 rounded bg-[#181c25] border border-[#262d3b] space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#e6e9f0]">
                <HardDrive className="w-3.5 h-3.5 text-[#60a5fa]" /> Browser Storage Estimate
              </div>
              <div className="text-[#9aa3b5] font-mono tabular-nums">
                Used: {formatMb(storage.usedBytes)}
                {storage.quotaBytes > 0 ? ` / ${formatMb(storage.quotaBytes)}` : ''}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="text-[#9aa3b5] font-medium">Supported MediaRecorder Formats in This Browser:</div>
            {supportedFormats.length === 0 ? (
              <div className="text-amber-400">No MediaRecorder video codecs detected in this browser.</div>
            ) : (
              <div className="space-y-1">
                {supportedFormats.map((fmt) => (
                  <div key={fmt.mimeType} className="flex items-center gap-2 text-[#cbd5e1] font-mono text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{fmt.label}</span>
                    <span className="text-[#64748b]">({fmt.mimeType})</span>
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
