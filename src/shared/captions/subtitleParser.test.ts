import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  exportCaptionsToSrt,
  exportCaptionsToVtt,
  formatSrtTimestamp,
  formatVttTimestamp,
  generateCaptionsFromSceneNarrations,
  parseSubtitles,
} from './subtitleParser.ts';
import type { CaptionCue, Scene } from '../types/project.ts';

describe('Subtitle Parser & Caption Timing Generator', () => {
  it('formats SRT and VTT timestamps cleanly', () => {
    assert.equal(formatSrtTimestamp(3661.25), '01:01:01,250');
    assert.equal(formatVttTimestamp(62.5), '00:01:02.500');
  });

  it('round-trips captions through SRT export and parseSubtitles', () => {
    const cues: CaptionCue[] = [
      { id: 'c1', start: 0.5, end: 2.75, text: 'Light enters the cornea.' },
      { id: 'c2', start: 3.0, end: 6.1, text: 'The iris adjusts pupil diameter.' },
    ];
    const srt = exportCaptionsToSrt(cues);
    const parsed = parseSubtitles(srt);
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0].start, 0.5);
    assert.equal(parsed[0].end, 2.75);
    assert.equal(parsed[0].text, 'Light enters the cornea.');
    assert.equal(parsed[1].start, 3);
    assert.equal(parsed[1].end, 6.1);
    assert.equal(parsed[1].text, 'The iris adjusts pupil diameter.');
  });

  it('parses WebVTT subtitles with cue settings and strips inline tags', () => {
    const vtt = `WEBVTT

00:00:01.000 --> 00:00:03.500 align:center
<b>Focus</b> on the retina

00:00:04.000 --> 00:00:06.000
Signals travel down the optic nerve.`;

    const parsed = parseSubtitles(vtt);
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0].text, 'Focus on the retina');
    assert.equal(parsed[1].start, 4);
    assert.equal(parsed[1].end, 6);

    const exported = exportCaptionsToVtt(parsed);
    assert.ok(exported.startsWith('WEBVTT\n\n'));
  });

  it('generates timed captions directly from multi-scene narration scripts', () => {
    const scenes: Scene[] = [
      {
        id: 's1',
        name: 'Intro',
        duration: 6,
        engine: '2d',
        sceneType: '2d_motion_graphics',
        backgroundColor: '#000000',
        narration: 'First sentence arrives. Second sentence follows.',
        objects: [],
        camera: { type: 'perspective', position: [0, 0, 5], target: [0, 0, 0], fov: 45, movement: 'static', keyframes: [] },
        lights: [],
        transitionIn: { type: 'cut', duration: 0 },
      },
      {
        id: 's2',
        name: 'Next',
        duration: 4,
        engine: 'threejs',
        sceneType: '3d_animation',
        backgroundColor: '#000000',
        narration: 'Final scene summary.',
        objects: [],
        camera: { type: 'perspective', position: [0, 0, 5], target: [0, 0, 0], fov: 45, movement: 'static', keyframes: [] },
        lights: [],
        transitionIn: { type: 'fade', duration: 0.5 },
      },
    ];

    const cues = generateCaptionsFromSceneNarrations(scenes);
    assert.equal(cues.length, 3);
    assert.ok(cues[0].start >= 0 && cues[0].end <= 6);
    assert.ok(cues[1].start >= cues[0].start && cues[1].end <= 6);
    assert.ok(cues[2].start >= 6 && cues[2].end <= 10);
    assert.equal(cues[2].text, 'Final scene summary.');
  });
});
