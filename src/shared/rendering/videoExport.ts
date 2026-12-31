import { StudioAudioPlayback } from '../audio/audioEngine';
import type { Project } from '../types/project';
import { ProjectCompositor } from './compositor';

export interface ExportVideoParams {
  project: Project;
  width: number;
  height: number;
  fps: 24 | 30 | 60;
  quality: 'draft' | 'standard' | 'high';
  mimeType: string;
  burnInCaptions: boolean;
  signal: AbortSignal;
  onStatus: (
    status: 'preparing' | 'rendering' | 'encoding',
    progress: number,
    etaSec?: number,
    frameInfo?: { currentFrame: number; totalFrames: number },
  ) => void;
}

export interface ExportVideoResult {
  blob: Blob;
  url: string;
  sizeBytes: number;
  durationSec: number;
}

/**
 * Executes a real browser-native video export using offscreen ProjectCompositor + MediaRecorder
 * with synchronized Web Audio mixing. Produces a real playable, downloadable video file.
 */
export async function exportProjectToVideo(params: ExportVideoParams): Promise<ExportVideoResult> {
  const { project, width, height, fps, quality, mimeType, burnInCaptions, signal, onStatus } = params;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Your browser does not support MediaRecorder video export.');
  }
  if (!MediaRecorder.isTypeSupported(mimeType)) {
    throw new Error(`Your browser does not support the selected export format (${mimeType}).`);
  }

  onStatus('preparing', 2);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const compositor = new ProjectCompositor();
  const audioPlayback = new StudioAudioPlayback();
  let audioCtxForMix: AudioContext | null = null;

  try {
    const videoStream = canvas.captureStream(fps);
    const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

    // Mix project audio tracks if present
    const activeAudioClips = project.audioClips.filter((c) => !c.muted);
    const mutedTrackTypes = new Set(project.tracks.filter((t) => t.muted).map((t) => t.type));
    let audioDest: MediaStreamAudioDestinationNode | null = null;

    if (activeAudioClips.length > 0) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxForMix = new AudioCtx();
        audioDest = audioCtxForMix.createMediaStreamDestination();
        tracks.push(...audioDest.stream.getAudioTracks());
      } catch (err) {
        console.warn('[compositor:exportProjectToVideo] Audio mix skipped:', err);
      }
    }

    const combinedStream = new MediaStream(tracks);
    const bitrateMap = {
      draft: 2_500_000,
      standard: 6_000_000,
      high: 12_000_000,
    };

    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: bitrateMap[quality],
    });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    const stopPromise = new Promise<void>((resolve, reject) => {
      recorder.onstop = () => resolve();
      recorder.onerror = () => reject(new Error('MediaRecorder encountered an encoding error.'));
    });

    const totalDuration = Math.max(1, project.duration);
    const frameIntervalMs = 1000 / fps;
    const totalFrames = Math.max(1, Math.ceil(totalDuration * fps));

    // Pre-render frame 0 before starting recorder so stream starts cleanly
    await compositor.renderProjectFrame(canvas, project, 0, { burnInCaptions });
    recorder.start(250);

    if (audioDest && activeAudioClips.length > 0) {
      await audioPlayback.startAt(activeAudioClips, 0, mutedTrackTypes, audioDest);
    }

    const startedWall = performance.now();
    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      if (signal.aborted) {
        recorder.stop();
        throw new Error('Export cancelled by user.');
      }
      const timeSec = Math.min(totalDuration, frameIdx / fps);
      await compositor.renderProjectFrame(canvas, project, timeSec, { burnInCaptions });

      const elapsedWall = (performance.now() - startedWall) / 1000;
      const pct = Math.min(95, Math.round(((frameIdx + 1) / totalFrames) * 93) + 2);
      const rate = (frameIdx + 1) / Math.max(0.1, elapsedWall);
      const eta = Math.max(0, Math.round((totalFrames - frameIdx - 1) / Math.max(0.1, rate)));
      onStatus('rendering', pct, eta, { currentFrame: frameIdx + 1, totalFrames });

      // Pace frames accurately to real-time for MediaRecorder timestamp integrity
      const targetWall = startedWall + (frameIdx + 1) * frameIntervalMs;
      const waitMs = Math.max(1, targetWall - performance.now());
      await new Promise((r) => setTimeout(r, Math.min(waitMs, frameIntervalMs)));
    }

    onStatus('encoding', 97, 1);
    audioPlayback.stop();
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    await stopPromise;

    const blob = new Blob(chunks, { type: mimeType });
    if (blob.size === 0) {
      throw new Error('Export produced an empty video file. Try switching output format or quality.');
    }

    const url = URL.createObjectURL(blob);
    return {
      blob,
      url,
      sizeBytes: blob.size,
      durationSec: totalDuration,
    };
  } finally {
    audioPlayback.dispose();
    if (audioCtxForMix && audioCtxForMix.state !== 'closed') {
      void audioCtxForMix.close();
    }
    compositor.dispose();
  }
}
