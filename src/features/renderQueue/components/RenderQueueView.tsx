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
        return 'text-[#8FBF9F]';
      case 'failed':
        return 'text-[#D97777]';
      case 'cancelled':
        return 'text-[#C4B68C]';
      default:
        return 'text-[#9BB0A5]';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0E1512] p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#26362E] pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#EEF3EF]">Render Queue</h1>
            <p className="text-[13px] sm:text-sm text-[#9BB0A5] mt-1">
              Jobs run sequentially in the browser to preserve memory and WebGL resources.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenExportModal}
            disabled={!activeProject}
            className="min-h-[44px] px-4 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] disabled:opacity-40 text-[#0E1512] text-[13px] font-semibold whitespace-nowrap self-start sm:self-auto transition active:scale-[0.98]"
          >
            New Export Job
          </button>
        </div>

        {renderJobs.length === 0 ? (
          <div className="rounded-xl border border-[#26362E] bg-[#16201B] p-10 text-center space-y-4">
            <Film className="w-8 h-8 text-[#8FBF9F] mx-auto" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#EEF3EF]">Render Queue is Empty</h2>
              <p className="text-[13px] text-[#9BB0A5] max-w-md mx-auto">
                Tap Export in the header or start a new export job to render your project into a video file.
              </p>
            </div>
            {activeProject && (
              <button
                type="button"
                onClick={onOpenExportModal}
                className="min-h-[44px] px-5 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[13px] font-semibold text-[#0E1512] transition active:scale-[0.98]"
              >
                Export &ldquo;{activeProject.name}&rdquo;
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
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
                  className="rounded-xl bg-[#16201B] border border-[#26362E] p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-semibold text-[#EEF3EF] truncate">{job.projectName}</h2>
                        <span className={`text-[13px] font-medium capitalize ${statusTextColor(job.status)}`}>
                          {job.status}
                        </span>
                      </div>
                      <div className="text-[13px] text-[#9BB0A5] font-mono tabular-nums flex flex-wrap items-center gap-2">
                        <span>{job.fileName}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {job.width}×{job.height}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{job.fps} FPS</span>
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
                          className="min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl bg-[#251717] hover:bg-[#311E1E] border border-[#D97777]/50 text-[13px] text-[#F4C4C4]"
                        >
                          <XCircle className="w-4 h-4 text-[#D97777]" /> Cancel
                        </button>
                      )}
                      {job.status === 'completed' && job.outputUrl && (
                        <>
                          <button
                            type="button"
                            onClick={() => setPreviewJobId(previewJobId === job.id ? null : job.id)}
                            className="min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl bg-[#1E2B24] hover:bg-[#26362E] border border-[#26362E] text-[13px] text-[#EEF3EF]"
                          >
                            <Play className="w-4 h-4" />
                            {previewJobId === job.id ? 'Hide' : 'Preview'}
                          </button>
                          <a
                            href={job.outputUrl}
                            download={job.fileName}
                            className="min-h-[44px] flex items-center gap-1.5 px-4 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[13px] font-semibold text-[#0E1512]"
                          >
                            <Download className="w-4 h-4" /> Download
                          </a>
                        </>
                      )}
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => removeRenderJob(job.id)}
                          aria-label={`Remove ${job.fileName} from queue`}
                          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#D97777] hover:bg-[#251717]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-2 w-full bg-[#0E1512] rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-150 ${
                          job.status === 'failed' ? 'bg-[#D97777]' : 'bg-[#8FBF9F]'
                        }`}
                        style={{ width: `${job.progress}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[13px] font-mono text-[#9BB0A5] tabular-nums">
                      <span>
                        {job.progress}%
                        {typeof job.totalFrames === 'number' && job.totalFrames > 0
                          ? ` · Frame ${job.currentFrame ?? 0} / ${job.totalFrames}`
                          : ''}
                      </span>
                      <span>
                        {job.status === 'rendering' && typeof job.estimatedRemainingSec === 'number'
                          ? `Est. ${job.estimatedRemainingSec}s`
                          : job.status === 'completed'
                            ? 'Ready'
                            : job.status}
                      </span>
                    </div>
                  </div>

                  {job.errorMessage && (
                    <div className="text-[13px] text-[#F4C4C4] bg-[#251717] border border-[#D97777]/50 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-[#D97777]" />
                      <span>{job.errorMessage}</span>
                    </div>
                  )}

                  {job.status === 'completed' && job.outputUrl && previewJobId === job.id && (
                    <div className="pt-3 border-t border-[#26362E]">
                      <div className="flex items-center gap-1.5 text-[13px] text-[#8FBF9F] mb-2">
                        <CheckCircle2 className="w-4 h-4" />
                        Verified Export Output ({job.outputDurationSec?.toFixed(1)}s)
                      </div>
                      <video
                        src={job.outputUrl}
                        controls
                        className="max-h-72 rounded-xl border border-[#26362E] bg-black mx-auto"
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
