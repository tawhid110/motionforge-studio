import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateProjectPayload } from '../../shared/storage/projectValidation';
import { INSTANT_SHOWCASE_TEMPLATES } from './showcaseTemplates';

describe('Instant 3D Showcase Starter Templates', () => {
  it('provides 4 valid 6-10 second procedural 3D showcase projects with captions and callouts', () => {
    assert.equal(INSTANT_SHOWCASE_TEMPLATES.length, 4);

    const expectedModels = new Set([
      'procedural_eyeball',
      'procedural_dna_helix',
      'procedural_solar_system',
      'procedural_brain',
    ]);
    assert.deepEqual(
      INSTANT_SHOWCASE_TEMPLATES.map((template) => template.name),
      [
        '3D Human Eye Anatomy Explainer',
        'DNA Double Helix — Vertical Short',
        'Solar System Orbital Dynamics',
        'Neural Brain Signal Flow',
      ],
    );
    const seenModels = new Set<string>();

    for (const tpl of INSTANT_SHOWCASE_TEMPLATES) {
      const project = tpl.buildProject();
      const validation = validateProjectPayload(project);
      assert.equal(validation.ok, true, `Template "${tpl.name}" failed schema validation: ${validation.errors.join(', ')}`);
      assert.ok(project.duration >= 6 && project.duration <= 10, `Expected 6-10s duration, got ${project.duration}`);
      assert.equal(project.width / project.height, tpl.ratioLabel === '9:16' ? 0.5625 : 16 / 9);
      assert.ok(project.captions.length >= 2, `Expected timed captions in "${tpl.name}"`);

      let hasText = false;
      let hasCallout = false;
      let hasCameraMotion = false;

      for (const scene of project.scenes) {
        if (scene.camera.movement !== 'static') hasCameraMotion = true;
        for (const obj of scene.objects) {
          if (obj.kind === 'model3d') seenModels.add(obj.modelKind);
          if (obj.kind === 'text') hasText = true;
          if (obj.kind === 'educational') hasCallout = true;
        }
      }

      assert.equal(hasText, true, `Expected kinetic text in "${tpl.name}"`);
      assert.equal(hasCallout, true, `Expected callouts in "${tpl.name}"`);
      assert.equal(hasCameraMotion, true, `Expected camera motion in "${tpl.name}"`);
    }

    for (const model of expectedModels) {
      assert.ok(seenModels.has(model), `Missing required procedural 3D rig: ${model}`);
    }

    const aspectRatios = Object.fromEntries(
      INSTANT_SHOWCASE_TEMPLATES.map((template) => [template.name, template.ratioLabel]),
    );
    assert.equal(aspectRatios['DNA Double Helix — Vertical Short'], '9:16');
    assert.equal(aspectRatios['3D Human Eye Anatomy Explainer'], '16:9');
    assert.equal(aspectRatios['Solar System Orbital Dynamics'], '16:9');
    assert.equal(aspectRatios['Neural Brain Signal Flow'], '16:9');
  });
});
