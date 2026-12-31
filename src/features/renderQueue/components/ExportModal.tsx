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
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleStartExport}
        data-testid="export-modal"
        className="w-full max-w-lg rounded-xl bg-[#16201B] border border-[#26362E] overflow-hidden my-auto"
      >
        <div className="px-4 py-3.5 border-b border-[#26362E] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#EEF3EF]">Export Video</h2>
            <p className="text-[13px] text-[#9BB0A5] truncate">
              {project.name} · {project.duration.toFixed(1)}s · {project.scenes.length} scenes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-[13px]">
          {exportOptions.length === 0 ? (
            <div className="p-3.5 rounded-xl bg-[#251717] border border-[#D97777]/50 text-[#F4C4C4] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97777]" />
              <span>
                Your browser does not support WebCodecs or MediaRecorder video encoding. Export a JSON project backup from the Projects page or use a Chromium/Firefox browser.
              </span>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <span className="text-[#9BB0A5]">Output Format</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {exportOptions.slice(0, 4).map((opt) => {
                    const selected = chosenOption?.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedOptionId(opt.id)}
                        className={`text-left p-3 rounded-xl border transition active:scale-[0.98] ${
                          selected
                            ? 'bg-[#1E2B24] border-[#8FBF9F] text-[#EEF3EF]'
                            : 'bg-[#0E1512] border-[#26362E] text-[#EEF3EF] hover:border-[#364B40]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[13px]">{opt.shortLabel}</span>
                          <span className="text-[12px] font-mono uppercase text-[#8FBF9F]">.{opt.extension}</span>
                        </div>
                        <div className="text-[13px] text-[#9BB0A5] mt-0.5 line-clamp-1">
                          {opt.engine === 'webcodecs_mp4' ? 'WebCodecs · Frame-exact' : opt.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {!webCodecsSupported && (
                  <p className="text-[13px] text-[#C4B68C]">
                    WebCodecs is unavailable in this browser; using automatic MediaRecorder WebM fallback.
                  </p>
                )}
                {webCodecsSupported && (
                  <p className="text-[13px] text-[#8FBF9F]" role="status">
                    WebCodecs ready. Unsupported H.264 configs automatically fall back to MediaRecorder.
                  </p>
                )}
              </div>

              <label className="block space-y-1.5">
                <span className="text-[#9BB0A5]">Output File Name</span>
                <div className="flex items-center gap-2">
                  <input
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    required
                    className="flex-1 min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF] font-mono focus:outline-none focus:border-[#8FBF9F]"
                  />
                  <span className="text-[#9BB0A5] font-mono">.{chosenOption?.extension}</span>
                </div>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5">
                  <span className="text-[#9BB0A5]">Resolution</span>
                  <select
                    value={presetKey}
                    onChange={(e) => setPresetKey(e.target.value)}
                    className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF]"
                  >
                    {EXPORT_RESOLUTION_PRESETS.map((p) => (
                      <option key={p.id} value={`${p.width}x${p.height}`}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="text-[#9BB0A5]">Frame Rate</span>
                  <select
                    value={fps}
                    onChange={(e) => setFps(Number(e.target.value) as 24 | 30 | 60)}
                    className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] font-mono text-[#EEF3EF]"
                  >
                    <option value={24}>24 FPS</option>
                    <option value={30}>30 FPS</option>
                    <option value={60}>60 FPS</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5">
                  <span className="text-[#9BB0A5]">Bitrate Quality</span>
                  <select
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as 'draft' | 'standard' | 'high')}
                    className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF]"
                  >
                    <option value="draft">Draft (2.5 Mbps)</option>
                    <option value="standard">Standard (6 Mbps)</option>
                    <option value="high">High (12 Mbps)</option>
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="text-[#9BB0A5]">Codec Engine</span>
                  <select
                    value={chosenOption?.id ?? ''}
                    onChange={(e) => setSelectedOptionId(e.target.value)}
                    className="w-full min-h-[44px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF]"
                  >
                    {exportOptions.map((fmt) => (
                      <option key={fmt.id} value={fmt.id}>
                        {fmt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex items-center gap-2.5 text-[13px] text-[#EEF3EF] pt-0.5">
                <input
                  type="checkbox"
                  checked={burnInCaptions}
                  onChange={(e) => setBurnInCaptions(e.target.checked)}
                  className="accent-[#8FBF9F]"
                />
                Burn-in subtitles onto exported video
              </label>

              <div
                data-testid="export-frame-readout"
                className="rounded-xl bg-[#0E1512] border border-[#26362E] px-3.5 py-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-[13px] font-mono text-[#EEF3EF] tabular-nums">
                  <span className="flex items-center gap-2 truncate">
                    <Film className="w-4 h-4 text-[#8FBF9F] shrink-0" />
                    {activeJob
                      ? `Frame ${activeJob.currentFrame ?? 0} / ${activeJob.totalFrames ?? totalFramesEstimate}`
                      : `${totalFramesEstimate} frames @ ${fps} FPS`}
                  </span>
                  <span className="text-[#8FBF9F] shrink-0">
                    {activeJob ? `${activeJob.progress}%` : chosenOption?.shortLabel}
                  </span>
                </div>
                {activeJob && (
                  <div
                    className="h-1.5 w-full bg-[#1E2B24] rounded-full overflow-hidden"
                    role="progressbar"
                    aria-label="Video export progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={activeJob.progress}
                  >
                    <div
                      className="h-full bg-[#8FBF9F] transition-all duration-150"
                      style={{ width: `${activeJob.progress}%` }}
                    />
                  </div>
                )}
                {activeJob && typeof activeJob.estimatedRemainingSec === 'number' && (
                  <p className="text-[13px] text-[#9BB0A5]">Estimated remaining: {activeJob.estimatedRemainingSec}s</p>
                )}
                <p className="text-[13px] text-[#9BB0A5] leading-relaxed">{chosenOption?.description}</p>
              </div>
            </>
          )}
        </div>

        <div className="px-4 py-3.5 border-t border-[#26362E] bg-[#0E1512] flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-[#16201B] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF] transition active:scale-[0.98]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={exportOptions.length === 0}
            className="min-h-[44px] flex items-center gap-2 px-5 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] disabled:opacity-40 text-[13px] font-semibold text-[#0E1512] transition active:scale-[0.98]"
          >
            <Download className="w-4 h-4" />
            Add to Render Queue
          </button>
        </div>
      </form>
    </div>
  );
}
