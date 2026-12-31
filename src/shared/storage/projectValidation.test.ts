import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeProjectDuration,
  parseAndValidateAiScenePlan,
  validateProjectPayload,
} from './projectValidation.ts';
import { createHumanEyeDemoProject } from '../presets/demoProjects.ts';

describe('Project Schema & AI Scene Plan Validation', () => {
  it('accepts a valid studio project and computes exact duration', () => {
    const demo = createHumanEyeDemoProject();
    const res = validateProjectPayload(demo);
    assert.equal(res.ok, true);
    assert.ok(res.data);
    assert.equal(res.data.projectId, demo.projectId);
    assert.equal(res.data.duration, computeProjectDuration(demo.scenes));
    assert.equal(res.errors.length, 0);
  });

  it('rejects malformed or missing-field project payloads cleanly', () => {
    const bad1 = validateProjectPayload(null);
    assert.equal(bad1.ok, false);
    assert.ok(bad1.errors.length > 0);

    const bad2 = validateProjectPayload({ projectId: 'p1', name: 'Bad', width: 50, height: 1080, scenes: [] });
    assert.equal(bad2.ok, false);
    assert.ok(bad2.errors.some((e) => e.includes('width')));

    const bad3 = validateProjectPayload({ projectId: 'p1', name: 'Missing Scenes' });
    assert.equal(bad3.ok, false);
    assert.ok(bad3.errors.some((e) => e.includes('scenes')));
  });

  it('strips Markdown fences and validates structured AI scene plans with safe field recovery', () => {
    const fenced = `Here is your plan:
\`\`\`json
{
  "title": "Photosynthesis Explainer",
  "summary": "How chloroplasts capture sunlight.",
  "scenes": [
    {
      "scene_id": "scene_001",
      "name": "Sunlight Capture",
      "duration": 6,
      "engine": "mixed",
      "visual_type": "educational_diagram",
      "description": "Photons strike chlorophyll molecules.",
      "narration": "Sunlight powers cellular sugar production.",
      "headline": "Capturing Light",
      "accentColor": "#22c55e",
      "backgroundColor": "not-a-hex",
      "labels": ["Chloroplast", "Thylakoid"]
    }
  ]
}
\`\`\``;

    const result = parseAndValidateAiScenePlan(fenced);
    assert.equal(result.ok, true);
    assert.ok(result.data);
    assert.equal(result.data.title, 'Photosynthesis Explainer');
    assert.equal(result.data.scenes.length, 1);
    assert.equal(result.data.scenes[0].accentColor, '#22c55e');
    // Invalid hex falls back safely to default studio hex
    assert.equal(result.data.scenes[0].backgroundColor, '#0f131b');
    assert.ok(result.warnings.some((w) => w.includes('code fences')));
  });

  it('fails gracefully on invalid JSON or empty scenes from AI', () => {
    const badJson = parseAndValidateAiScenePlan('{ broken json');
    assert.equal(badJson.ok, false);
    assert.ok(badJson.errors[0].includes('invalid JSON'));

    const emptyScenes = parseAndValidateAiScenePlan('{"title":"Empty","scenes":[]}');
    assert.equal(emptyScenes.ok, false);
    assert.ok(emptyScenes.errors[0].includes('at least one scene'));
  });
});
