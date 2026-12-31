import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildAvailableExportOptions,
  computeExportBitrate,
  computeFrameTimestampUs,
  computeTotalExportFrames,
  ensureEvenDimension,
  EXPORT_RESOLUTION_PRESETS,
  replaceFileExtension,
} from './exportFormats';

describe('Render Queue Export Formats & WebCodecs Helpers', () => {
  it('enforces even dimensions required by H.264 AVC encoders', () => {
    assert.equal(ensureEvenDimension(1920), 1920);
    assert.equal(ensureEvenDimension(1081), 1080);
    assert.equal(ensureEvenDimension(1), 2);
  });

  it('computes deterministic total frames and microsecond timestamps', () => {
    assert.equal(computeTotalExportFrames(7.5, 30), 225);
    assert.equal(computeTotalExportFrames(0.2, 24), 24);
    const frame10 = computeFrameTimestampUs(10, 30);
    assert.equal(frame10.timestamp, 333333);
    assert.equal(frame10.duration, 33333);
  });

  it('exposes 1080p, 720p, and 1080x1920 Shorts resolution presets', () => {
    const ids = EXPORT_RESOLUTION_PRESETS.map((p) => p.id);
    assert.ok(ids.includes('1080p'));
    assert.ok(ids.includes('720p'));
    assert.ok(ids.includes('shorts'));
  });

  it('prioritizes WebCodecs MP4 first and keeps MediaRecorder WebM selectable', () => {
    const options = buildAvailableExportOptions(true, [
      { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm', label: 'WebM (VP9 + Opus)' },
      { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm', label: 'WebM (VP8 + Opus)' },
    ]);
    assert.equal(options[0].engine, 'webcodecs_mp4');
    assert.equal(options[0].extension, 'mp4');
    assert.equal(options[1].engine, 'mediarecorder');
    assert.equal(options[1].extension, 'webm');
  });

  it('automatically falls back to WebM options when WebCodecs is unavailable', () => {
    const options = buildAvailableExportOptions(false, [
      { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm', label: 'WebM (VP9 + Opus)' },
    ]);
    assert.equal(options.length, 1);
    assert.equal(options[0].engine, 'mediarecorder');
    assert.equal(options[0].extension, 'webm');
    assert.equal(computeExportBitrate('high'), 12_000_000);
    assert.equal(replaceFileExtension('clip.mp4', 'webm'), 'clip.webm');
  });
});
