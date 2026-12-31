import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import {
  exportProjectToVideo,
  ProjectCompositor,
  type ExportVideoResult,
} from '../../shared/rendering/compositor';
import type { Project } from '../../shared/types/project';
import {
  computeExportBitrate,
  computeFrameTimestampUs,
  computeTotalExportFrames,
  ensureEvenDimension,
  H264_CODEC_CANDIDATES,
  isWebCodecsAvailable,
  resolveFallbackWebmMime,
  type ExportEncoderEngine,
} from './exportFormats';

export interface UnifiedExportParams {
  project: Project;
  width: number;
  height: number;
  fps: 24 | 30 | 60;
  quality: 'draft' | 'standard' | 'high';
  mimeType: string;
  encoderEngine?: ExportEncoderEngine;
  burnInCaptions: boolean;
  signal: AbortSignal;
  onStatus: (
    status: 'preparing' | 'rendering' | 'encoding',
    progress: number,
    etaSec?: number,
    frameInfo?: { currentFrame: number; totalFrames: number },
  ) => void;
}

export interface UnifiedExportResult extends ExportVideoResult {
  usedEngine: ExportEncoderEngine;
  actualMimeType: string;
  actualExtension: 'mp4' | 'webm';
  actualFormatLabel?: string;
  fellBackFromMp4?: boolean;
}

async function resolveSupportedH264Config(
  width: number,
  height: number,
  fps: number,
  bitrate: number,
): Promise<VideoEncoderConfig | null> {
  if (!isWebCodecsAvailable()) return null;

  for (const codec of H264_CODEC_CANDIDATES) {
    const config: VideoEncoderConfig = {
      codec,
      width,
      height,
      bitrate,
      framerate: fps,
      avc: { format: 'avc' },
    };
    try {
      const support = await VideoEncoder.isConfigSupported(config);
      if (support.supported) {
        return support.config ?? config;
      }
    } catch {
      // Try next H.264 profile candidate
    }
  }
  return null;
}

/**
 * Deterministic frame-by-frame offline H.264 MP4 exporter powered by WebCodecs + mp4-muxer.
 * Produces smooth, non-stuttering video independent of real-time CPU load.
 */
async function exportProjectToMp4WebCodecs(
  params: UnifiedExportParams,
  encoderConfig: VideoEncoderConfig,
): Promise<UnifiedExportResult> {
  const { project, fps, burnInCaptions, signal, onStatus } = params;
  const width = ensureEvenDimension(params.width);
  const height = ensureEvenDimension(params.height);
  const totalDuration = Math.max(1, project.duration);
  const totalFrames = computeTotalExportFrames(totalDuration, fps);

  onStatus('preparing', 2, undefined, { currentFrame: 0, totalFrames });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const compositor = new ProjectCompositor();
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
      frameRate: fps,
    },
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      try {
        muxer.addVideoChunk(chunk, meta);
      } catch (err) {
        encodeError = err instanceof Error ? err : new Error('MP4 muxer failed while writing video chunk.');
      }
    },
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error('WebCodecs VideoEncoder encountered an encoding error.');
    },
  });

  try {
    encoder.configure(encoderConfig);

    const startedWall = performance.now();
    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      if (signal.aborted) {
        throw new Error('Export cancelled by user.');
      }
      if (encodeError) {
        throw encodeError;
      }

      const timeSec = Math.min(totalDuration, frameIdx / fps);
      await compositor.renderProjectFrame(canvas, project, timeSec, { burnInCaptions });

      const { timestamp, duration } = computeFrameTimestampUs(frameIdx, fps);
      const videoFrame = new VideoFrame(canvas, { timestamp, duration });
      try {
        encoder.encode(videoFrame, { keyFrame: frameIdx % fps === 0 });
      } finally {
        videoFrame.close();
      }

      // Backpressure guard so memory remains bounded on high-res timelines
      if (encoder.encodeQueueSize > 8) {
        await encoder.flush();
      }

      const elapsedWall = (performance.now() - startedWall) / 1000;
      const pct = Math.min(95, Math.round(((frameIdx + 1) / totalFrames) * 93) + 2);
      const rate = (frameIdx + 1) / Math.max(0.05, elapsedWall);
      const eta = Math.max(0, Math.round((totalFrames - frameIdx - 1) / Math.max(0.1, rate)));
      onStatus('rendering', pct, eta, { currentFrame: frameIdx + 1, totalFrames });

      // Yield briefly every 4 frames so React progress UI remains responsive
      if ((frameIdx + 1) % 4 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    onStatus('encoding', 97, 1, { currentFrame: totalFrames, totalFrames });
    await encoder.flush();
    if (encodeError) {
      throw encodeError;
    }

    muxer.finalize();
    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    if (blob.size === 0) {
      throw new Error('WebCodecs MP4 export produced an empty file.');
    }

    const url = URL.createObjectURL(blob);
    return {
      blob,
      url,
      sizeBytes: blob.size,
      durationSec: totalDuration,
      usedEngine: 'webcodecs_mp4',
      actualMimeType: 'video/mp4',
      actualExtension: 'mp4',
      actualFormatLabel: 'MP4 (H.264 · WebCodecs)',
    };
  } finally {
    try {
      if (encoder.state !== 'closed') {
        encoder.close();
      }
    } catch {
      // Ignore encoder teardown errors
    }
    compositor.dispose();
  }
}

/**
 * Unified export dispatcher:
 * - Runs deterministic WebCodecs MP4 (H.264 + mp4-muxer) when selected and supported.
 * - Automatically falls back to MediaRecorder WebM when WebCodecs H.264 is unavailable.
 * - Runs MediaRecorder directly when WebM is explicitly chosen.
 */
export async function runUnifiedVideoExport(params: UnifiedExportParams): Promise<UnifiedExportResult> {
  const wantsWebCodecsMp4 = params.encoderEngine === 'webcodecs_mp4' || params.mimeType === 'video/mp4';

  if (wantsWebCodecsMp4) {
    const evenWidth = ensureEvenDimension(params.width);
    const evenHeight = ensureEvenDimension(params.height);
    const bitrate = computeExportBitrate(params.quality);
    const config = await resolveSupportedH264Config(evenWidth, evenHeight, params.fps, bitrate);

    if (config) {
      try {
        return await exportProjectToMp4WebCodecs(params, config);
      } catch (err) {
        if (params.signal.aborted) throw err;
        console.warn('[renderQueue:runUnifiedVideoExport] WebCodecs MP4 failed, falling back to MediaRecorder WebM:', err);
      }
    }

    // Automatic fallback to MediaRecorder WebM when browser lacks H.264 WebCodecs support
    const fallback = resolveFallbackWebmMime();
    if (!fallback) {
      throw new Error('This browser supports neither WebCodecs H.264 nor MediaRecorder video export.');
    }
    const mrResult = await exportProjectToVideo({
      ...params,
      mimeType: fallback.mimeType,
    });
    return {
      ...mrResult,
      usedEngine: 'mediarecorder',
      actualMimeType: fallback.mimeType,
      actualExtension: fallback.mimeType.includes('mp4') ? 'mp4' : 'webm',
      actualFormatLabel: `${fallback.label} (Auto Fallback)`,
      fellBackFromMp4: true,
    };
  }

  const mrResult = await exportProjectToVideo(params);
  return {
    ...mrResult,
    usedEngine: 'mediarecorder',
    actualMimeType: params.mimeType,
    actualExtension: params.mimeType.includes('mp4') ? 'mp4' : 'webm',
  };
}
