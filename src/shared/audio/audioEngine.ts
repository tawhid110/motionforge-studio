import { dbGetAssetBlob } from '../storage/indexedDb';
import type { AudioClip } from '../types/project';

/**
 * Decodes an audio Blob via Web Audio API and extracts normalized waveform peaks (0..1) and duration.
 */
export async function analyzeAudioBlob(blob: Blob, peakCount = 96): Promise<{
  duration: number;
  waveformPeaks: number[];
}> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channelData = audioBuffer.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(channelData.length / peakCount));
    const peaks: number[] = [];

    for (let i = 0; i < peakCount; i++) {
      const start = i * blockSize;
      let maxAmp = 0;
      for (let j = 0; j < blockSize && start + j < channelData.length; j++) {
        const val = Math.abs(channelData[start + j]);
        if (val > maxAmp) maxAmp = val;
      }
      peaks.push(Number(Math.min(1, maxAmp).toFixed(3)));
    }

    return {
      duration: Number(audioBuffer.duration.toFixed(2)),
      waveformPeaks: peaks,
    };
  } finally {
    await ctx.close().catch(() => {});
  }
}

/**
 * Real-time multitrack Web Audio playback manager synchronized to the timeline playhead.
 */
export class StudioAudioPlayback {
  private ctx: AudioContext | null = null;
  private decodedCache = new Map<string, AudioBuffer>();
  private activeSources: AudioBufferSourceNode[] = [];

  private ensureContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  async loadClipBuffer(assetId: string): Promise<AudioBuffer | null> {
    if (this.decodedCache.has(assetId)) {
      return this.decodedCache.get(assetId)!;
    }
    const blob = await dbGetAssetBlob(assetId);
    if (!blob) return null;
    try {
      const ctx = this.ensureContext();
      const arr = await blob.arrayBuffer();
      const buffer = await ctx.decodeAudioData(arr.slice(0));
      this.decodedCache.set(assetId, buffer);
      return buffer;
    } catch (error) {
      console.error('[audio:loadClipBuffer] Unable to decode audio asset:', assetId, error);
      return null;
    }
  }

  async startAt(
    clips: AudioClip[],
    startTimeSec: number,
    mutedTrackTypes: Set<string>,
    destinationNode?: AudioNode,
  ): Promise<void> {
    this.stop();
    if (clips.length === 0) return;

    const ctx = this.ensureContext();
    const dest = destinationNode ?? ctx.destination;
    const baseNow = ctx.currentTime;

    for (const clip of clips) {
      if (clip.muted) continue;
      if (clip.trackType === 'narration' && mutedTrackTypes.has('narration')) continue;
      if (clip.trackType !== 'narration' && mutedTrackTypes.has('audio')) continue;

      const clipEnd = clip.start + clip.duration;
      if (clipEnd <= startTimeSec) continue;

      const buffer = await this.loadClipBuffer(clip.assetId);
      if (!buffer) continue;

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const gainNode = ctx.createGain();
      const targetVol = Math.max(0, Math.min(1.5, clip.volume));
      const delaySec = Math.max(0, clip.start - startTimeSec);
      const offsetInClip = Math.max(0, startTimeSec - clip.start);
      const offsetInBuffer = Math.min(buffer.duration, clip.trimStart + offsetInClip);
      const remainingDuration = Math.max(0.05, Math.min(clip.duration - offsetInClip, buffer.duration - offsetInBuffer));

      const startAtCtx = baseNow + delaySec;
      const endAtCtx = startAtCtx + remainingDuration;

      if (clip.fadeIn > 0 && offsetInClip < clip.fadeIn) {
        const remainingFadeIn = Math.min(remainingDuration, clip.fadeIn - offsetInClip);
        const startRatio = offsetInClip / clip.fadeIn;
        gainNode.gain.setValueAtTime(Math.max(0.0001, targetVol * startRatio), startAtCtx);
        gainNode.gain.linearRampToValueAtTime(targetVol, startAtCtx + remainingFadeIn);
      } else {
        gainNode.gain.setValueAtTime(targetVol, startAtCtx);
      }

      if (clip.fadeOut > 0 && remainingDuration > 0.05) {
        const fadeOutStart = Math.max(startAtCtx, endAtCtx - Math.min(clip.fadeOut, remainingDuration));
        gainNode.gain.setValueAtTime(targetVol, fadeOutStart);
        gainNode.gain.linearRampToValueAtTime(0.0001, endAtCtx);
      }

      source.connect(gainNode);
      gainNode.connect(dest);
      source.start(startAtCtx, offsetInBuffer, remainingDuration);
      this.activeSources.push(source);
    }
  }

  stop(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // already stopped
      }
    }
    this.activeSources = [];
  }

  dispose(): void {
    this.stop();
    this.decodedCache.clear();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
  }
}

export const sharedAudioPlayback = new StudioAudioPlayback();
