import type { StateCreator } from 'zustand';
import type { RenderJob } from '../types/project';
import type { StudioState } from './studioStoreTypes';
import { cloneProject } from './projectMutations';

type RenderQueueSlice = Pick<StudioState, 'enqueueRenderJob' | 'cancelRenderJob' | 'removeRenderJob' | 'processNextRenderJob'>;

export const createRenderQueueSlice: StateCreator<StudioState, [], [], RenderQueueSlice> = (set, get) => ({
  enqueueRenderJob: (config) => {
    const proj = get().projects.find((p) => p.projectId === config.projectId);
    if (!proj) return;
    const totalFrames = Math.max(1, Math.ceil(Math.max(1, proj.duration) * config.fps));
    const job: RenderJob = {
      id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      projectId: proj.projectId,
      projectName: proj.name,
      status: 'queued',
      progress: 0,
      width: config.width,
      height: config.height,
      fps: config.fps,
      quality: config.quality,
      mimeType: config.mimeType,
      formatLabel: config.formatLabel,
      encoderEngine: config.encoderEngine,
      fileName: config.fileName,
      burnInCaptions: config.burnInCaptions,
      currentFrame: 0,
      totalFrames,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ renderJobs: [job, ...state.renderJobs] }));
    void get().processNextRenderJob();
  },

  cancelRenderJob: (jobId) => {
    const target = get().renderJobs.find((j) => j.id === jobId);
    if (!target) return;
    if (target.status === 'preparing' || target.status === 'rendering' || target.status === 'encoding') {
      get().activeRenderAbort?.abort();
    }
    set((state) => ({
      renderJobs: state.renderJobs.map((j) =>
        j.id === jobId ? { ...j, status: 'cancelled', errorMessage: 'Cancelled by user.' } : j,
      ),
    }));
  },

  removeRenderJob: (jobId) => {
    const target = get().renderJobs.find((j) => j.id === jobId);
    if (target?.outputUrl) {
      URL.revokeObjectURL(target.outputUrl);
    }
    set((state) => ({ renderJobs: state.renderJobs.filter((j) => j.id !== jobId) }));
  },

  processNextRenderJob: async () => {
    const state = get();
    const alreadyRunning = state.renderJobs.some(
      (j) => j.status === 'preparing' || j.status === 'rendering' || j.status === 'encoding',
    );
    if (alreadyRunning) return;

    const nextJob = [...state.renderJobs].reverse().find((j) => j.status === 'queued');
    if (!nextJob) return;

    const project = state.projects.find((p) => p.projectId === nextJob.projectId);
    if (!project) {
      set((s) => ({
        renderJobs: s.renderJobs.map((j) =>
          j.id === nextJob.id ? { ...j, status: 'failed', errorMessage: 'Source project no longer exists.' } : j,
        ),
      }));
      return;
    }

    const abortController = new AbortController();
    set({ activeRenderAbort: abortController });

    try {
      const { runUnifiedVideoExport, replaceFileExtension } = await import('../../features/renderQueue');
      const result = await runUnifiedVideoExport({
        project: cloneProject(project),
        width: nextJob.width,
        height: nextJob.height,
        fps: nextJob.fps,
        quality: nextJob.quality,
        mimeType: nextJob.mimeType,
        encoderEngine: nextJob.encoderEngine,
        burnInCaptions: nextJob.burnInCaptions,
        signal: abortController.signal,
        onStatus: (status, progress, etaSec, frameInfo) => {
          set((s) => ({
            renderJobs: s.renderJobs.map((j) =>
              j.id === nextJob.id
                ? {
                    ...j,
                    status,
                    progress,
                    estimatedRemainingSec: etaSec,
                    currentFrame: frameInfo?.currentFrame ?? j.currentFrame,
                    totalFrames: frameInfo?.totalFrames ?? j.totalFrames,
                  }
                : j,
            ),
          }));
        },
      });

      const finalFileName = result.fellBackFromMp4
        ? replaceFileExtension(nextJob.fileName, result.actualExtension)
        : nextJob.fileName;

      set((s) => ({
        activeRenderAbort: null,
        renderJobs: s.renderJobs.map((j) =>
          j.id === nextJob.id
            ? {
                ...j,
                status: 'completed',
                progress: 100,
                currentFrame: j.totalFrames,
                estimatedRemainingSec: 0,
                mimeType: result.actualMimeType,
                formatLabel: result.actualFormatLabel ?? j.formatLabel,
                encoderEngine: result.usedEngine,
                fileName: finalFileName,
                outputUrl: result.url,
                outputSizeBytes: result.sizeBytes,
                outputDurationSec: result.durationSec,
              }
            : j,
        ),
      }));
      get().pushNotice(
        'success',
        result.fellBackFromMp4
          ? `Export completed via WebM fallback: ${finalFileName}`
          : `Export completed: ${finalFileName}`,
      );
    } catch (error) {
      const wasCancelled = abortController.signal.aborted;
      const msg = error instanceof Error ? error.message : 'Export failed due to an encoding error.';
      set((s) => ({
        activeRenderAbort: null,
        renderJobs: s.renderJobs.map((j) =>
          j.id === nextJob.id
            ? {
                ...j,
                status: wasCancelled ? 'cancelled' : 'failed',
                errorMessage: msg,
              }
            : j,
        ),
      }));
      if (!wasCancelled) {
        get().pushNotice('error', msg);
      }
    }

    // Sequentially start next queued job if any
    void get().processNextRenderJob();
  },
});
