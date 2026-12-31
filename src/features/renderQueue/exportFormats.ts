import { detectSupportedExportFormats } from '../../shared/rendering/compositor';

export type ExportEncoderEngine = 'webcodecs_mp4' | 'mediarecorder';

export interface ExportFormatOption {
  id: string;
  engine: ExportEncoderEngine;
  mimeType: string;
  extension: 'mp4' | 'webm';
  label: string;
  shortLabel: string;
  description: string;
}

export interface ExportResolutionPreset {
  id: string;
  label: string;
  width: number;
  height: number;
  ratioLabel: string;
}

export const EXPORT_RESOLUTION_PRESETS: ExportResolutionPreset[] = [
  { id: '1080p', label: '1920×1080 (YouTube 16:9)', width: 1920, height: 1080, ratioLabel: '16:9' },
  { id: '720p', label: '1280×720 (Fast HD)', width: 1280, height: 720, ratioLabel: '16:9' },
  { id: 'shorts', label: '1080×1920 (Shorts / Reels 9:16)', width: 1080, height: 1920, ratioLabel: '9:16' },
  { id: 'square', label: '1080×1080 (Square 1:1)', width: 1080, height: 1080, ratioLabel: '1:1' },
];

export const H264_CODEC_CANDIDATES = [
  'avc1.640028', // High Profile Level 4.0
  'avc1.4d002a', // Main Profile Level 4.2
  'avc1.42001f', // Baseline Level 3.1
  'avc1.42E01E', // Constrained Baseline Level 3.0
] as const;

export function ensureEvenDimension(px: number): number {
  const safe = Math.max(2, Math.round(Number.isFinite(px) ? px : 1280));
  return safe % 2 === 0 ? safe : safe - 1;
}

export function computeExportBitrate(quality: 'draft' | 'standard' | 'high'): number {
  switch (quality) {
    case 'draft':
      return 2_500_000;
    case 'high':
      return 12_000_000;
    case 'standard':
    default:
      return 6_000_000;
  }
}

export function computeTotalExportFrames(durationSec: number, fps: 24 | 30 | 60): number {
  const safeDuration = Math.max(1, Number.isFinite(durationSec) ? durationSec : 1);
  return Math.max(1, Math.ceil(safeDuration * fps));
}

export function computeFrameTimestampUs(frameIndex: number, fps: number): { timestamp: number; duration: number } {
  const duration = Math.round(1_000_000 / Math.max(1, fps));
  const timestamp = Math.round((frameIndex * 1_000_000) / Math.max(1, fps));
  return { timestamp, duration };
}

export function isWebCodecsAvailable(): boolean {
  return (
    typeof globalThis !== 'undefined' &&
    typeof (globalThis as { VideoEncoder?: unknown }).VideoEncoder === 'function' &&
    typeof (globalThis as { VideoFrame?: unknown }).VideoFrame === 'function'
  );
}

/**
 * Resolves the complete list of export options supported by this browser.
 * Advertises deterministic WebCodecs MP4 (H.264) first when VideoEncoder is present,
 * followed by browser-verified MediaRecorder WebM (VP9/VP8) fallback options.
 */
export function buildAvailableExportOptions(
  hasWebCodecs = isWebCodecsAvailable(),
  mediaRecorderFormats = detectSupportedExportFormats(),
): ExportFormatOption[] {
  const options: ExportFormatOption[] = [];

  if (hasWebCodecs) {
    options.push({
      id: 'webcodecs_mp4',
      engine: 'webcodecs_mp4',
      mimeType: 'video/mp4',
      extension: 'mp4',
      label: 'MP4 (H.264 · WebCodecs)',
      shortLabel: 'MP4 (H.264)',
      description: 'Deterministic frame-by-frame offline H.264 encoding via WebCodecs + mp4-muxer (auto-falls back to WebM if unavailable).',
    });
  }

  // Prefer WebM VP9/VP8 from MediaRecorder for reliable browser fallback & selectable option
  const webmOptions = mediaRecorderFormats.filter((f) => f.extension === 'webm');
  for (const fmt of webmOptions) {
    options.push({
      id: `mr_${fmt.mimeType}`,
      engine: 'mediarecorder',
      mimeType: fmt.mimeType,
      extension: 'webm',
      label: `${fmt.label} · MediaRecorder`,
      shortLabel: fmt.mimeType.includes('vp9') ? 'WebM (VP9)' : fmt.mimeType.includes('vp8') ? 'WebM (VP8)' : 'WebM',
      description: 'Browser-native MediaRecorder WebM stream with live audio track mixing.',
    });
  }

  // If browser only supports native MP4 MediaRecorder (e.g. Safari without WebM)
  if (webmOptions.length === 0) {
    const mp4Mr = mediaRecorderFormats.filter((f) => f.extension === 'mp4');
    for (const fmt of mp4Mr) {
      options.push({
        id: `mr_${fmt.mimeType}`,
        engine: 'mediarecorder',
        mimeType: fmt.mimeType,
        extension: 'mp4',
        label: fmt.label,
        shortLabel: 'MP4 (Native)',
        description: 'Browser-native MediaRecorder MP4 stream.',
      });
    }
  }

  return options;
}

export function resolveFallbackWebmMime(mediaRecorderFormats = detectSupportedExportFormats()): {
  mimeType: string;
  label: string;
} | null {
  const webm = mediaRecorderFormats.find((f) => f.extension === 'webm');
  if (webm) return { mimeType: webm.mimeType, label: webm.label };
  const first = mediaRecorderFormats[0];
  return first ? { mimeType: first.mimeType, label: first.label } : null;
}

export function replaceFileExtension(fileName: string, nextExt: 'mp4' | 'webm'): string {
  const stripped = fileName.replace(/\.(mp4|webm)$/i, '');
  return `${stripped || 'motionforge_export'}.${nextExt}`;
}
