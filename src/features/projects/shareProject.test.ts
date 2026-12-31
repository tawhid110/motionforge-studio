import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createHumanEyeDemoProject } from '../../shared/presets/demoProjects';
import {
  decodeBytesBase64Url,
  decodeProjectShare,
  encodeBytesBase64Url,
  encodeProjectShare,
} from './shareProject';

describe('Project share links', () => {
  it('round-trips a playable project using the available browser codec', async () => {
    const project = createHumanEyeDemoProject('share_test_eye');
    const hash = await encodeProjectShare(project);
    const restored = await decodeProjectShare(hash);

    assert.match(hash, /^#share=(gz|b64)\./);
    assert.equal(restored.projectId, project.projectId);
    assert.equal(restored.name, project.name);
    assert.deepEqual(restored.scenes, project.scenes);
  });

  it('round-trips base64url fallback data without padding', async () => {
    const project = createHumanEyeDemoProject('share_fallback_eye');
    project.name = 'DNA — Shared Project';
    const encoded = encodeBytesBase64Url(new TextEncoder().encode(JSON.stringify(project)));
    assert.equal(encoded.includes('='), false);
    assert.deepEqual(decodeBytesBase64Url(encoded), new TextEncoder().encode(JSON.stringify(project)));

    const restored = await decodeProjectShare(`#share=b64.${encoded}`);
    assert.equal(restored.projectId, project.projectId);
    assert.equal(restored.name, project.name);
  });

  it('rejects malformed or invalid project hashes with actionable errors', async () => {
    await assert.rejects(() => decodeProjectShare('#other=value'), /does not contain/);
    await assert.rejects(() => decodeProjectShare('#share=unknown.payload'), /unsupported format/);
    await assert.rejects(() => decodeProjectShare('#share=b64.!!!'), /malformed or truncated/);
    await assert.rejects(
      () => decodeProjectShare(`#share=b64.${encodeBytesBase64Url(new TextEncoder().encode('not json'))}`),
      /not valid JSON/,
    );
    const invalidProject = encodeBytesBase64Url(
      new TextEncoder().encode(JSON.stringify({ projectId: 'broken', name: 'Broken', width: 1080, height: 1080, scenes: [null] })),
    );
    await assert.rejects(
      () => decodeProjectShare(`#share=b64.${invalidProject}`),
      /does not match the MotionForge schema/,
    );
  });
});
