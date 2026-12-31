import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyEasing,
  evaluateKeyframes,
  evaluateObjectAtTime,
  evaluateSpring,
  formatTimecode,
  interpolateRange,
} from './interpolation.ts';
import type { Keyframe, TextSceneObject } from '../types/project.ts';

describe('Deterministic Animation & Interpolation Engine', () => {
  it('applies cubic easing curves within [0, 1] bounds', () => {
    assert.equal(applyEasing(-0.5, 'linear'), 0);
    assert.equal(applyEasing(1.5, 'linear'), 1);
    assert.equal(applyEasing(0.5, 'linear'), 0.5);
    assert.equal(applyEasing(0.5, 'ease_in'), 0.125);
    assert.equal(applyEasing(0.5, 'ease_out'), 0.875);
    assert.equal(applyEasing(0.5, 'ease_in_out'), 0.5);
  });

  it('interpolates values deterministically across input and output ranges', () => {
    assert.equal(interpolateRange(2.5, [0, 5], [10, 20], 'linear'), 15);
    assert.equal(interpolateRange(-10, [0, 5], [10, 20], 'linear', true), 10);
    assert.equal(interpolateRange(10, [0, 5], [10, 20], 'linear', true), 20);
    // Degenerate zero-length range returns end value
    assert.equal(interpolateRange(3, [3, 3], [0, 100]), 100);
  });

  it('evaluates deterministic spring motion converging cleanly to 1', () => {
    assert.equal(evaluateSpring(0), 0);
    assert.equal(evaluateSpring(-1), 0);
    const mid = evaluateSpring(0.25, { stiffness: 170, damping: 14 });
    assert.ok(mid > 0.5 && mid < 1.3, `Expected spring mid-value in reasonable overshoot range, got ${mid}`);
    assert.equal(evaluateSpring(3.5), 1);
    // Identical inputs yield identical outputs
    assert.equal(evaluateSpring(0.42, { stiffness: 160, damping: 15 }), evaluateSpring(0.42, { stiffness: 160, damping: 15 }));
  });

  it('evaluates property keyframes with clamping before first and after last keyframe', () => {
    const keyframes: Keyframe[] = [
      { id: 'k2', property: 'x', time: 2, value: 80, easing: 'linear' },
      { id: 'k1', property: 'x', time: 0, value: 20, easing: 'linear' },
      { id: 'k3', property: 'opacity', time: 1, value: 0.5, easing: 'linear' },
    ];
    assert.equal(evaluateKeyframes(keyframes, 'x', -1, 50), 20);
    assert.equal(evaluateKeyframes(keyframes, 'x', 1, 50), 50);
    assert.equal(evaluateKeyframes(keyframes, 'x', 5, 50), 80);
    assert.equal(evaluateKeyframes(keyframes, 'y', 1, 42), 42);
  });

  it('computes deterministic object transforms including motion presets and keyframes', () => {
    const obj: TextSceneObject = {
      id: 'txt_1',
      name: 'Headline',
      kind: 'text',
      trackId: 'track_text',
      start: 1,
      duration: 4,
      visible: true,
      locked: false,
      x: 50,
      y: 50,
      z: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      opacity: 1,
      color: '#ffffff',
      motionPreset: 'fade',
      keyframes: [
        { id: 'kf_x0', property: 'x', time: 0, value: 20, easing: 'linear' },
        { id: 'kf_x2', property: 'x', time: 2, value: 60, easing: 'linear' },
      ],
      text: 'Hello',
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 48,
      fontWeight: 700,
      textAlign: 'center',
      textAnimation: 'fade_in',
    };

    const atStart = evaluateObjectAtTime(obj, 1);
    assert.equal(atStart.x, 20);
    assert.equal(atStart.opacity, 0);

    const atMid = evaluateObjectAtTime(obj, 2);
    assert.equal(atMid.x, 40);
    assert.equal(atMid.opacity, 1);

    const atEnd = evaluateObjectAtTime(obj, 5);
    assert.equal(atEnd.x, 60);
    assert.equal(atEnd.opacity, 0);
  });

  it('formats MM:SS:FF timecodes accurately', () => {
    assert.equal(formatTimecode(0, 30), '00:00:00');
    assert.equal(formatTimecode(65.5, 30), '01:05:15');
    assert.equal(formatTimecode(-4, 24), '00:00:00');
  });
});
