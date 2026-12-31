import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  convertScriptOutputToProject,
  parsePseudocodeToProject,
  serializeProjectToPseudocode,
} from './pseudocodeParser.ts';
import type { AssetItem } from '../../shared/types/project.ts';
import { isPure2DScene } from '../../shared/rendering/compositor.ts';

describe('MotionForge Pseudocode Parser & Serializer', () => {
  it('parses the exact Eye Explainer pseudocode into valid internal scenes with keyframes', () => {
    const code = `PROJECT "Eye Explainer"
FORMAT 9:16
FPS 30

SCENE "Introduction" DURATION 5
BACKGROUND "#FDF8EE"
TEXT "THE HUMAN EYE"
ANIMATE TEXT FADE_IN DURATION 2
END

SCENE "Eyeball" DURATION 8
MODEL "assets/eyeball.glb"
ROTATE Y 360 DURATION 8
CAMERA ZOOM_IN DURATION 5
END`;

    const res = parsePseudocodeToProject(code);
    assert.equal(res.ok, true);
    assert.ok(res.project);
    assert.equal(res.project.name, 'Eye Explainer');
    assert.equal(res.project.width, 1080);
    assert.equal(res.project.height, 1920);
    assert.equal(res.project.fps, 30);
    assert.equal(res.project.duration, 13);
    assert.equal(res.project.scenes.length, 2);

    const intro = res.project.scenes[0];
    assert.equal(intro.name, 'Introduction');
    assert.equal(intro.backgroundColor, '#FDF8EE');
    assert.equal(intro.objects.length, 1);
    assert.equal(intro.objects[0].kind, 'text');
    assert.equal(intro.objects[0].keyframes.length, 2);

    const eyeball = res.project.scenes[1];
    assert.equal(eyeball.name, 'Eyeball');
    assert.equal(eyeball.engine, 'threejs');
    assert.equal(eyeball.camera.movement, 'slow_push_in');
    assert.equal(eyeball.camera.keyframes.length, 2);
    assert.equal(eyeball.objects[0].kind, 'model3d');
    assert.equal(eyeball.objects[0].keyframes.length, 2);
    assert.equal(eyeball.objects[0].keyframes[1].value, 360);
  });

  it('binds MODEL instructions to uploaded local Asset Library GLB/OBJ files when present', () => {
    const assets: AssetItem[] = [
      {
        id: 'asset_eye_1',
        name: 'eyeball.glb',
        category: 'model3d',
        mimeType: 'model/gltf-binary',
        sizeBytes: 42000,
        extension: 'glb',
        createdAt: new Date().toISOString(),
        source: 'local',
      },
    ];
    const code = `PROJECT "Custom GLB"
SCENE "Hero" DURATION 6
MODEL "assets/eyeball.glb"
END`;

    const res = parsePseudocodeToProject(code, assets);
    assert.equal(res.ok, true);
    assert.ok(res.project);
    const model = res.project.scenes[0].objects[0];
    assert.equal(model.kind, 'model3d');
    if (model.kind === 'model3d') {
      assert.equal(model.modelKind, 'imported_glb');
      assert.equal(model.assetId, 'asset_eye_1');
    }
  });

  it('reports line-numbered validation errors for invalid commands, bad hex, and unclosed scenes', () => {
    const broken = `PROJECT "Broken"
FORMAT INVALID_FMT
SCENE "Unclosed" DURATION 5
BACKGROUND "#ZZZZZZ"
FLY_TO_MOON 10`;

    const res = parsePseudocodeToProject(broken);
    assert.equal(res.ok, false);
    assert.equal(res.project, null);
    assert.ok(res.diagnostics.some((d) => d.line === 2 && d.severity === 'error'));
    assert.ok(res.diagnostics.some((d) => d.line === 4 && d.severity === 'error'));
    assert.ok(res.diagnostics.some((d) => d.line === 5 && d.severity === 'error'));
    assert.ok(res.diagnostics.some((d) => d.line === 3 && d.message.includes('Unclosed SCENE')));
  });

  it('round-trips a parsed project through serializeProjectToPseudocode', () => {
    const initial = parsePseudocodeToProject(`PROJECT "Roundtrip"
FORMAT 16:9
FPS 24
SCENE "Opening" DURATION 4
BACKGROUND "#10141E"
TEXT "HELLO STUDIO" AT 50,45 SIZE 60 COLOR "#FFFFFF"
ANIMATE TEXT WORD_REVEAL DURATION 1.5
END`);
    assert.equal(initial.ok, true);
    assert.ok(initial.project);

    const serialized = serializeProjectToPseudocode(initial.project);
    const reparsed = parsePseudocodeToProject(serialized);
    assert.equal(reparsed.ok, true);
    assert.ok(reparsed.project);
    assert.equal(reparsed.project.name, 'Roundtrip');
    assert.equal(reparsed.project.width, 1920);
    assert.equal(reparsed.project.fps, 24);
    assert.equal(reparsed.project.scenes.length, 1);
  });

  it('round-trips DNA, atom, and lower-third instructions', () => {
    const initial = parsePseudocodeToProject(`PROJECT "Science Short"
SCENE "Molecules" DURATION 6
MODEL "procedural:dna_helix"
MODEL "procedural:atom"
LOWER_THIRD "DNA STRUCTURE" "Two strands, paired bases" AT 8,82
END`);
    assert.equal(initial.ok, true);
    assert.ok(initial.project);
    const originalObjects = initial.project.scenes[0].objects;
    assert.deepEqual(
      originalObjects.filter((object) => object.kind === 'model3d').map((object) => object.kind === 'model3d' ? object.modelKind : ''),
      ['procedural_dna_helix', 'procedural_atom'],
    );
    const originalLowerThird = originalObjects.find((object) => object.kind === 'educational');
    assert.ok(originalLowerThird && originalLowerThird.kind === 'educational');
    assert.equal(originalLowerThird.educationalKind, 'lower_third');

    const serialized = serializeProjectToPseudocode(initial.project);
    const reparsed = parsePseudocodeToProject(serialized);
    assert.equal(reparsed.ok, true);
    assert.ok(reparsed.project);
    const roundTrippedLowerThird = reparsed.project.scenes[0].objects.find(
      (object) => object.kind === 'educational',
    );
    assert.ok(roundTrippedLowerThird && roundTrippedLowerThird.kind === 'educational');
    assert.equal(roundTrippedLowerThird.educationalKind, 'lower_third');
    assert.equal(roundTrippedLowerThird.x, 8);
    assert.equal(roundTrippedLowerThird.y, 82);
  });

  it('parses kinetic actors, effects, badges, diagrams, comparisons, and living backgrounds', () => {
    const result = parsePseudocodeToProject(`PROJECT "Kinetic Test"
SCENE "Punchline" DURATION 6
BACKGROUND "#111A16" TO "#1A2921" SPOTLIGHT "#D97777" PARTICLES 12
ACTOR "Doc" POSE panicking FACE panicked AT 50,60 SCALE 1.2 COLOR "#8FBF9F" PROP exposed_brain DELAY 0.4
FX SIGNAL_FLOW AT 50,40 COLOR "#F2C14E" DELAY 0.2
BADGE "TINY TINGLE" AT 50,20 COLOR "#D97777" ANIM slide_up DELAY 0.3
DIAGRAM brain_layers AT 50,44 SCALE 1.1 COLOR "#8FBF9F"
COMPARE "USUAL" "Often temporary" VS "RED FLAGS" "Seek care"
END`);
    assert.equal(result.ok, true);
    assert.ok(result.project);
    const [scene] = result.project.scenes;
    assert.equal(scene.backgroundColor, '#111A16');
    assert.equal(scene.backgroundGradientTo, '#1A2921');
    assert.equal(scene.backgroundSpotlight, '#D97777');
    assert.equal(scene.backgroundParticleCount, 12);
    assert.deepEqual(scene.objects.map((object) => object.kind), ['actor', 'fx', 'badge', 'diagram', 'compare']);
    const actor = scene.objects[0];
    assert.equal(actor.kind, 'actor');
    if (actor.kind === 'actor') {
      assert.equal(actor.actorId, 'Doc');
      assert.equal(actor.pose, 'panicking');
      assert.equal(actor.face, 'panicked');
      assert.equal(actor.prop, 'exposed_brain');
      assert.equal(actor.start, 0.4);
    }
    const serialized = serializeProjectToPseudocode(result.project);
    const reparsed = parsePseudocodeToProject(serialized);
    assert.equal(reparsed.ok, true);
    assert.ok(reparsed.project);
    assert.equal(reparsed.project.scenes[0].backgroundParticleCount, 12);
    assert.deepEqual(
      reparsed.project.scenes[0].objects.map((object) => object.kind),
      ['actor', 'fx', 'badge', 'diagram', 'compare'],
    );
  });

  it('detects pure 2D scenes from layers instead of stale engine labels', () => {
    const result = parsePseudocodeToProject(`SCENE "Canvas" DURATION 2
TEXT "Canvas only"
END`);
    assert.equal(result.ok, true);
    assert.ok(result.project);
    const scene = { ...result.project.scenes[0], engine: 'threejs' as const };
    assert.equal(isPure2DScene(scene), true);

    const withModel = parsePseudocodeToProject(`SCENE "Model" DURATION 2
MODEL "procedural:brain"
END`);
    assert.equal(withModel.ok, true);
    assert.ok(withModel.project);
    assert.equal(isPure2DScene(withModel.project.scenes[0]), false);
  });

  it('converts sandboxed ScriptProjectOutput into unified studio scenes', () => {
    const res = convertScriptOutputToProject({
      title: 'Sandboxed Demo',
      width: 1920,
      height: 1080,
      fps: 30,
      scenes: [
        {
          name: 'Orbit',
          duration: 6,
          backgroundColor: '#0e1118',
          camera: { movement: 'ORBIT_360', fov: 44 },
          elements: [
            { kind: 'model', src: 'procedural:solar_system', rotateAxis: 'Y', rotateDegrees: 180, rotateDuration: 6 },
            { kind: 'text', text: 'SOLAR SYSTEM', animation: 'WORD_REVEAL' },
          ],
        },
      ],
    });
    assert.equal(res.ok, true);
    assert.ok(res.project);
    assert.equal(res.project.scenes[0].engine, 'mixed');
    assert.equal(res.project.scenes[0].objects.length, 2);
  });
});
