import { AlertCircle, Download, Film, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useStudioStore } from '../../../shared/store/studioStore';
import {
  buildAvailableExportOptions,
  computeTotalExportFrames,
  EXPORT_RESOLUTION_PRESETS,
  isWebCodecsAvailable,
} from '../exportFormats';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
}

export function ExportModal({ open, onClose }: ExportModalProps) {
  const project = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const activeJob = useStudioStore((s) =>
    s.renderJobs.find(
      (j) => j.status === 'queued' || j.status === 'preparing' || j.status === 'rendering' || j.status === 'encoding',
    ),
  );
  const enqueueRenderJob = useStudioStore((s) => s.enqueueRenderJob);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);

  const exportOptions = useMemo(() => buildAvailableExportOptions(), []);
  const webCodecsSupported = useMemo(() => isWebCodecsAvailable(), []);

  const [presetKey, setPresetKey] = useState<string>('1920x1080');
  const [fps, setFps] = useState<24 | 30 | 60>(30);
  const [quality, setQuality] = useState<'draft' | 'standard' | 'high'>('standard');
  const [selectedOptionId, setSelectedOptionId] = useState<string>(exportOptions[0]?.id ?? '');
  const [burnInCaptions, setBurnInCaptions] = useState<boolean>(true);
  const [fileName, setFileName] = useState<string>('motionforge_video');

  useEffect(() => {
    if (!open || !project) return;
    const matchPreset = EXPORT_RESOLUTION_PRESETS.find(
      (p) => p.width === project.width && p.height === project.height,
    );
    setPresetKey(matchPreset ? `${matchPreset.width}x${matchPreset.height}` : '1920x1080');
    setFps(project.fps);
    setBurnInCaptions(project.settings.burnInCaptions);
    setFileName((project.name || 'motionforge_video').toLowerCase().replace(/[^a-z0-9]+/g, '_'));
  }, [open, project]);

  if (!open || !project) return null;

  const chosenOption = exportOptions.find((f) => f.id === selectedOptionId) ?? exportOptions[0];
  const totalFramesEstimate = computeTotalExportFrames(project.duration, fps);

  const handleStartExport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosenOption) return;
    const [w, h] = presetKey.split('x').map(Number);
    const cleanBase = fileName.trim().replace(/[^a-zA-Z0-9_-]+/g, '_') || 'motionforge_export';

    enqueueRenderJob({
      projectId: project.projectId,
      width: w || project.width,
      height: h || project.height,
      fps,
      quality,
      mimeType: chosenOption.mimeType,
      formatLabel: chosenOption.label,
      encoderEngine: chosenOption.engine,
      fileName: `${cleanBase}.${chosenOption.extension}`,
      burnInCaptions,
    });
    onClose();
    setActiveSection('render_queue');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <form
        onSubmit={handleStartExport}
        data-testid="export-modal"
        className="w-full max-w-lg rounded-lg bg-[#14171d] border border-[#2a3140] overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-[#252b38] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Export Video</h2>
            <p className="text-[11px] text-[#8b93a5]">
              {project.name} · {project.duration.toFixed(1)}s · {project.scenes.length} scenes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 rounded text-[#8b93a5] hover:text-white hover:bg-[#1f2533]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 text-xs">
          {exportOptions.length === 0 ? (
            <div className="p-3 rounded bg-[#2a1519] border border-[#5c232d] text-[#fca5a5] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Your browser does not support WebCodecs or MediaRecorder video encoding. Export a JSON project backup from the Projects page or use a Chromium/Firefox desktop browser.
              </span>
            </div>
          ) : (
            <>
              {/* Format Choice Cards (MP4 H.264 WebCodecs vs WebM VP9/VP8) */}
              <div className="space-y-1.5">
                <span className="text-[#9aa3b5]">Output Format</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {exportOptions.slice(0, 4).map((opt) => {
                    const selected = chosenOption?.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedOptionId(opt.id)}
                        className={`text-left p-2.5 rounded border transition-colors ${
                          selected
                            ? 'bg-[#1a2436] border-[#3b82f6] text-white'
                            : 'bg-[#0e1014] border-[#262d3c] text-[#cbd5e1] hover:border-[#39455c]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-xs">{opt.shortLabel}</span>
                          <span className="text-[10px] font-mono uppercase text-[#60a5fa]">
                            .{opt.extension}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#8b93a5] mt-0.5 line-clamp-1">
                          {opt.engine === 'webcodecs_mp4' ? 'WebCodecs · Frame-exact' : opt.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {!webCodecsSupported && (
                  <p className="text-[11px] text-amber-300/90">
                    WebCodecs VideoEncoder is unavailable in this browser; using automatic MediaRecorder WebM fallback.
                  </p>
                )}
                {webCodecsSupported && (
                  <p className="text-[11px] text-emerald-300/90" role="status">
                    WebCodecs detected. H.264 support is verified for each export; unsupported configurations fall back to MediaRecorder.
                  </p>
                )}
              </div>

              <label className="block space-y-1">
                <span className="text-[#9aa3b5]">Output File Name</span>
                <div className="flex items-center gap-1.5">
                  <input
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    required
                    className="flex-1 bg-[#0e1014] border border-[#2d3546] rounded px-2.5 py-1.5 text-xs text-white font-mono"
                  />
                  <span className="text-[#8b93a5] font-mono">.{chosenOption?.extension}</span>
                </div>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[#9aa3b5]">Resolution Preset</span>
                  <select
                    value={presetKey}
                    onChange={(e) => setPresetKey(e.target.value)}
                    className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-2 py-1.5 text-xs text-white"
                  >
                    {EXPORT_RESOLUTION_PRESETS.map((p) => (
                      <option key={p.id} value={`${p.width}x${p.height}`}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[#9aa3b5]">Frame Rate</span>
                  <select
                    value={fps}
                    onChange={(e) => setFps(Number(e.target.value) as 24 | 30 | 60)}
                    className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-2 py-1.5 text-xs font-mono text-white"
                  >
                    <option value={24}>24 FPS</option>
                    <option value={30}>30 FPS</option>
                    <option value={60}>60 FPS</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[#9aa3b5]">Bitrate Quality</span>
                  <select
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as 'draft' | 'standard' | 'high')}
                    className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-2 py-1.5 text-xs text-white"
                  >
                    <option value="draft">Draft (2.5 Mbps)</option>
                    <option value="standard">Standard (6 Mbps)</option>
                    <option value="high">High (12 Mbps)</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[#9aa3b5]">Codec Engine</span>
                  <select
                    value={chosenOption?.id ?? ''}
                    onChange={(e) => setSelectedOptionId(e.target.value)}
                    className="w-full bg-[#0e1014] border border-[#2d3546] rounded px-2 py-1.5 text-xs text-white"
                  >
                    {exportOptions.map((fmt) => (
                      <option key={fmt.id} value={fmt.id}>
                        {fmt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#cbd5e1] pt-0.5">
                <input
                  type="checkbox"
                  checked={burnInCaptions}
                  onChange={(e) => setBurnInCaptions(e.target.checked)}
                />
                Burn-in subtitles onto exported video
              </label>

              {/* Live Frame Budget / Active Render Progress Readout */}
              <div
                data-testid="export-frame-readout"
                className="rounded bg-[#0f131b] border border-[#242c3d] px-3 py-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-[#cbd5e1] tabular-nums">
                  <span className="flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5 text-[#38bdf8]" />
                    {activeJob
                      ? `Rendering: Frame ${activeJob.currentFrame ?? 0} / ${activeJob.totalFrames ?? totalFramesEstimate}`
                      : `Render Plan: ${totalFramesEstimate} deterministic frames @ ${fps} FPS`}
                  </span>
                  <span className="text-[#60a5fa]">
                    {activeJob ? `${activeJob.progress}%` : chosenOption?.shortLabel}
                  </span>
                </div>
                {activeJob && (
                  <div
                    className="h-1 w-full bg-[#1e2536] rounded overflow-hidden"
                    role="progressbar"
                    aria-label="Video export progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={activeJob.progress}
                  >
                    <div
                      className="h-full bg-[#3b82f6] transition-all duration-150"
                      style={{ width: `${activeJob.progress}%` }}
                    />
                  </div>
                )}
                {activeJob && typeof activeJob.estimatedRemainingSec === 'number' && (
                  <p className="text-[11px] text-[#7c8599]">Estimated time remaining: {activeJob.estimatedRemainingSec}s</p>
                )}
                <p className="text-[11px] text-[#7c8599] leading-relaxed">
                  {chosenOption?.description}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="px-4 py-3 border-t border-[#252b38] bg-[#11141a] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded bg-[#1d222d] hover:bg-[#262d3c] text-xs text-[#cbd5e1]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={exportOptions.length === 0}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-40 text-xs font-semibold text-white"
          >
            <Download className="w-3.5 h-3.5" />
            Add to Render Queue
          </button>
        </div>
      </form>
    </div>
  );
}
