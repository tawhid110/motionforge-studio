export interface SupportedExportFormat {
  mimeType: string;
  extension: 'webm' | 'mp4';
  label: string;
}

/**
 * Queries real browser MediaRecorder codec support. Never advertises unsupported formats.
 */
export function detectSupportedExportFormats(): SupportedExportFormat[] {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return [];
  }
  const candidates: SupportedExportFormat[] = [
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm', label: 'WebM (VP9 + Opus)' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm', label: 'WebM (VP8 + Opus)' },
    { mimeType: 'video/webm', extension: 'webm', label: 'WebM (Browser Default)' },
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4', label: 'MP4 (H.264 + AAC)' },
    { mimeType: 'video/mp4', extension: 'mp4', label: 'MP4 (Browser Native)' },
  ];
  return candidates.filter((c) => {
    try {
      return MediaRecorder.isTypeSupported(c.mimeType);
    } catch {
      return false;
    }
  });
}
