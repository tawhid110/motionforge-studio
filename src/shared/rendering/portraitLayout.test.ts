import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { CaptionCue, CaptionStyle, EducationalSceneObject, Scene } from '../types/project';
import {
  computeCaptionBoxLayout,
  computeEducationalCardPosition,
  computePortraitCameraAdjustment,
  normalizeCaptionText,
  shouldDrawCalloutPointer,
  wrapTextWithMeasure,
} from './portraitLayout';

function makeBaseScene(objects: Scene['objects']): Scene {
  return {
    id: 'scene_test',
    name: 'Test Scene',
    duration: 5,
    engine: objects.some((o) => o.kind === 'model3d') ? 'mixed' : '2d',
    sceneType: objects.some((o) => o.kind === 'model3d') ? 'mixed_2d_3d' : '2d_motion_graphics',
    backgroundColor: '#0E1512',
    narration: 'The pupil is a literal hole in the center of your iris.',
    objects,
    camera: {
      type: 'perspective',
      position: [0, 0.25, 4.9],
      target: [0, 0, 0],
      fov: 42,
      movement: 'slow_push_in',
      keyframes: [],
    },
    lights: [],
    transitionIn: { type: 'cut', duration: 0 },
    stylePresetId: 'scientific_explainer',
  };
}

function makeCallout(overrides?: Partial<EducationalSceneObject>): EducationalSceneObject {
  return {
    id: 'callout_1',
    name: 'Key Callout',
    kind: 'educational',
    trackId: 'track_2d',
    start: 0,
    duration: 5,
    visible: true,
    locked: false,
    x: 50,
    y: 78,
    z: 0,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    opacity: 1,
    color: '#8FBF9F',
    motionPreset: 'slide',
    keyframes: [],
    educationalKind: 'callout_bubble',
    title: 'THE PUPIL',
    subtitle: 'Controls light entering the retina',
    targetX: 72,
    targetY: 34,
    ...overrides,
  };
}

describe('9:16 Portrait Rendering & Safe Layout Helpers', () => {
  it('pulls camera distance back on portrait canvases so SCALE 1.0 models stay framed during CAMERA ZOOM_IN', () => {
    const landscape = computePortraitCameraAdjustment([0, 0.25, 3.0], [0, 0, 0], 1920, 1080);
    assert.equal(landscape.distanceScale, 1);
    assert.deepEqual(landscape.position, [0, 0.25, 3.0]);

    // Worst-case ZOOM_IN camera Z ~ 2.95 on 9:16 (1080x1920)
    const portrait = computePortraitCameraAdjustment([0, 0.25, 2.95], [0, 0, 0], 1080, 1920);
    assert.ok(portrait.distanceScale > 2.0, `Expected portrait pullback > 2.0, got ${portrait.distanceScale}`);
    assert.ok(portrait.position[2] > 6.0, `Expected pulled-back Z > 6.0, got ${portrait.position[2]}`);

    // Verify visible horizontal half-width at z=0 accommodates standard eyeball radius (1.18) with margin
    const aspect = 1080 / 1920;
    const halfFovRad = ((42 / 2) * Math.PI) / 180;
    const visibleHalfWidth = portrait.position[2] * Math.tan(halfFovRad) * aspect;
    assert.ok(
      visibleHalfWidth > 1.35,
      `Expected horizontal half-width > 1.35 to fit SCALE 1.0 model, got ${visibleHalfWidth.toFixed(3)}`,
    );
  });

  it('reserves a bottom caption safe zone and shifts CALLOUT cards upward above subtitles', () => {
    const cues: CaptionCue[] = [
      { id: 'c1', start: 0, end: 5, text: 'The pupil is a literal hole that lets light enter your eye.' },
    ];
    const style: CaptionStyle = {
      enabled: true,
      fontFamily: 'DM Sans',
      fontSize: 42,
      color: '#ffffff',
      backgroundColor: '#000000',
      backgroundOpacity: 0.72,
      outlineColor: '#000000',
      outlineWidth: 2,
      position: 'bottom',
      textAlign: 'center',
    };

    const layout = computeCaptionBoxLayout(cues, style, 2.0, 1080, 1920, (text, fontSize) => text.length * fontSize * 0.56);
    assert.ok(layout, 'Expected active caption layout');
    assert.ok(typeof layout.safeBottomY === 'number');
    assert.ok(layout.safeBottomY < layout.boxY, 'Safe ceiling must sit above the caption box top');

    // Place a CALLOUT card near y = 84% (which would otherwise overlap the caption box)
    const placed = computeEducationalCardPosition({
      educationalKind: 'callout_bubble',
      px: 540,
      py: 1920 * 0.84,
      scaleX: 1,
      scaleY: 1,
      canvasW: 1080,
      canvasH: 1920,
      scaleRef: 1,
      captionSafeBottomY: layout.safeBottomY,
    });
    const calloutBottom = placed.py + 64;
    assert.ok(
      calloutBottom <= layout.safeBottomY!,
      `Expected callout bottom (${calloutBottom}) <= safeBottomY (${layout.safeBottomY})`,
    );
  });

  it('preserves spaces between words during caption normalization and wrapping', () => {
    const sample = 'The pupil is a literal  hole\tin the center of your iris.';
    const normalized = normalizeCaptionText(sample);
    assert.ok(normalized.includes('literal hole'), `Expected "literal hole" in "${normalized}"`);
    assert.ok(!normalized.includes('literalhole'), 'Must never drop space between words');

    const lines = wrapTextWithMeasure(sample, 190, (candidate) => candidate.length * 14);
    assert.ok(lines.length >= 2, 'Should wrap onto multiple lines for narrow width');
    const rejoined = lines.join(' ');
    assert.equal(rejoined, 'The pupil is a literal hole in the center of your iris.');
    assert.ok(rejoined.includes('literal hole'));
    assert.ok(!lines.some((line) => line.includes('literalhole')));
  });

  it('suppresses callout pointer leader lines on text-only scenes and enables them when a 3D model is active', () => {
    const callout = makeCallout({ targetX: 72, targetY: 34 });
    const textOnlyScene = makeBaseScene([
      {
        id: 'txt_1',
        name: 'Headline',
        kind: 'text',
        trackId: 'track_text',
        start: 0,
        duration: 5,
        visible: true,
        locked: false,
        x: 50,
        y: 35,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 1,
        color: '#EEF3EF',
        motionPreset: 'none',
        keyframes: [],
        text: 'THE HUMAN EYE',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 60,
        fontWeight: 700,
        textAlign: 'center',
        textAnimation: 'fade_in',
      },
      callout,
    ]);

    assert.equal(
      shouldDrawCalloutPointer(textOnlyScene, callout, 1.5, new Set()),
      false,
      'Text-only scenes must not draw a stray callout pointer line',
    );

    const sceneWith3D = makeBaseScene([
      {
        id: 'model_1',
        name: 'Eyeball',
        kind: 'model3d',
        trackId: 'track_3d',
        start: 0,
        duration: 5,
        visible: true,
        locked: false,
        x: 0,
        y: 0,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 1,
        color: '#8FBF9F',
        motionPreset: 'none',
        keyframes: [],
        modelKind: 'procedural_eyeball',
        roughness: 0.3,
        metalness: 0.1,
        autoRotateSpeed: 10,
      },
      callout,
    ]);

    assert.equal(
      shouldDrawCalloutPointer(sceneWith3D, callout, 1.5, new Set()),
      true,
      'Scenes with an active 3D model should draw the callout pointer line',
    );
    assert.equal(
      shouldDrawCalloutPointer(sceneWith3D, callout, 1.5, new Set(['track_3d'])),
      false,
      'Hidden 3D track should suppress the callout pointer line',
    );
  });
});
