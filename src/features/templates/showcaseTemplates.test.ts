import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateProjectPayload } from '../../shared/storage/projectValidation';
import { INSTANT_SHOWCASE_TEMPLATES } from './showcaseTemplates';

describe('Instant 3D Showcase Starter Templates', () => {
  it('provides 3 valid 6-8 second procedural 3D showcase projects with captions and callouts', () => {
    assert.equal(INSTANT_SHOWCASE_TEMPLATES.length, 3);

    const expectedModels = new Set([
      'procedural_eyeball',
      'procedural_solar_system',
      'procedural_brain',
    ]);
    const seenModels = new Set<string>();

    for (const tpl of INSTANT_SHOWCASE_TEMPLATES) {
      const project = tpl.buildProject();
      const validation = validateProjectPayload(project);
      assert.equal(validation.ok, true, `Template "${tpl.name}" failed schema validation: ${validation.errors.join(', ')}`);
      assert.ok(project.duration >= 6 && project.duration <= 8, `Expected 6-8s duration, got ${project.duration}`);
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
  });
});
