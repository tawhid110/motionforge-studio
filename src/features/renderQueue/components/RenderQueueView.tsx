import { AlertCircle, CheckCircle2, Download, Film, Play, Trash2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { useStudioStore } from '../../../shared/store/studioStore';

interface RenderQueueViewProps {
  onOpenExportModal: () => void;
}

export function RenderQueueView({ onOpenExportModal }: RenderQueueViewProps) {
  const renderJobs = useStudioStore((s) => s.renderJobs);
  const activeProject = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const cancelRenderJob = useStudioStore((s) => s.cancelRenderJob);
  const removeRenderJob = useStudioStore((s) => s.removeRenderJob);

  const [previewJobId, setPreviewJobId] = useState<string | null>(null);

  const statusTextColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-emerald-400';
      case 'failed':
        return 'text-red-400';
      case 'cancelled':
        return 'text-amber-400';
      default:
        return 'text-[#60a5fa]';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0e1014] p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#222732] pb-5">
          <div>
            <h1 className="text-2xl font-bold text-[#f8fafc]">Render Queue</h1>
            <p className="text-xs text-[#8b93a5] mt-1">
              Jobs run sequentially (1 active job at a time) to conserve browser memory and WebGL resources.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenExportModal}
            disabled={!activeProject}
            className="px-4 py-2 rounded bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-40 text-white text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
          >
            New Export Job
          </button>
        </div>

        {renderJobs.length === 0 ? (
          <div className="rounded-lg border border-[#242a37] bg-[#14171d] p-12 text-center space-y-3">
            <Film className="w-8 h-8 text-[#64748b] mx-auto" />
            <h2 className="text-sm font-semibold text-[#e6e9f0]">Render Queue is Empty</h2>
            <p className="text-xs text-[#8b93a5] max-w-md mx-auto">
              Start an export from the Video Editor toolbar or click &ldquo;New Export Job&rdquo; to render your active project into a downloadable video file.
            </p>
            {activeProject && (
              <button
                type="button"
                onClick={onOpenExportModal}
                className="px-4 py-2 rounded bg-[#222a3a] hover:bg-[#2c364b] text-xs font-semibold text-white"
              >
                Export &ldquo;{activeProject.name}&rdquo;
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {renderJobs.map((job) => {
              const isActive =
                job.status === 'queued' ||
                job.status === 'preparing' ||
                job.status === 'rendering' ||
                job.status === 'encoding';

              return (
                <article
                  key={job.id}
                  data-testid={`render-job-${job.status}`}
                  className="rounded-lg bg-[#14171d] border border-[#252b38] p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-semibold text-[#f8fafc]">{job.projectName}</h2>
                        <span className={`text-xs font-medium capitalize ${statusTextColor(job.status)}`}>
                          {job.status}
                        </span>
                      </div>
                      <div className="text-xs text-[#8b93a5] font-mono tabular-nums flex flex-wrap items-center gap-2">
                        <span>{job.fileName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{job.width}×{job.height}</span>
                        <span aria-hidden="true">·</span>
                        <span>{job.fps} FPS</span>
                        <span aria-hidden="true">·</span>
                        <span>{job.formatLabel}</span>
                        {typeof job.outputSizeBytes === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{(job.outputSizeBytes / 1024).toFixed(1)} KB</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isActive && (
                        <button
                          type="button"
                          onClick={() => cancelRenderJob(job.id)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#2a1d1f] hover:bg-[#3d2529] text-xs text-red-300"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel
                        </button>
                      )}
                      {job.status === 'completed' && job.outputUrl && (
                        <>
                          <button
                            type="button"
                            onClick={() => setPreviewJobId(previewJobId === job.id ? null : job.id)}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#1f2634] hover:bg-[#2a3346] text-xs text-[#e6e9f0]"
                          >
                            <Play className="w-3.5 h-3.5" />
                            {previewJobId === job.id ? 'Hide Preview' : 'Preview'}
                          </button>
                          <a
                            href={job.outputUrl}
                            download={job.fileName}
                            className="flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                          >
                            <Download className="w-3.5 h-3.5" /> Download
                          </a>
                        </>
                      )}
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => removeRenderJob(job.id)}
                          aria-label={`Remove ${job.fileName} from queue`}
                          className="p-1.5 rounded text-[#8b93a5] hover:text-red-400 hover:bg-[#1f2533]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="h-1.5 w-full bg-[#1e232f] rounded overflow-hidden">
                      <div
                        className={`h-full transition-all duration-150 ${
                          job.status === 'completed'
                            ? 'bg-emerald-500'
                            : job.status === 'failed'
                              ? 'bg-red-500'
                              : 'bg-[#3b82f6]'
                        }`}
                        style={{ width: `${job.progress}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] font-mono text-[#8b93a5] tabular-nums">
                      <span>
                        {job.progress}%
                        {typeof job.totalFrames === 'number' && job.totalFrames > 0
                          ? ` · Frame ${job.currentFrame ?? 0} / ${job.totalFrames}`
                          : ''}
                      </span>
                      <span>
                        {job.status === 'rendering' && typeof job.estimatedRemainingSec === 'number'
                          ? `Est. remaining: ${job.estimatedRemainingSec}s`
                          : job.status === 'completed'
                            ? 'Ready for download'
                            : job.status}
                      </span>
                    </div>
                  </div>

                  {job.errorMessage && (
                    <div className="text-xs text-red-300 bg-[#251519] border border-[#52232c] rounded px-3 py-2 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{job.errorMessage}</span>
                    </div>
                  )}

                  {job.status === 'completed' && job.outputUrl && previewJobId === job.id && (
                    <div className="pt-2 border-t border-[#222836]">
                      <div className="flex items-center gap-1.5 text-xs text-emerald-400 mb-2">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified Export Output ({job.outputDurationSec?.toFixed(1)}s)
                      </div>
                      <video
                        src={job.outputUrl}
                        controls
                        className="max-h-72 rounded border border-[#2a3140] bg-black mx-auto"
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
