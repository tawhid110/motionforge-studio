import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  fetchAiProviderStatus,
  LOCAL_ONLY_AI_STATUS,
  parseAiStatusResponse,
  requestAiScenePlan,
  resetAiBackendCacheForTests,
} from './api';

describe('Optional AI API Static Hosting Fallback', () => {
  it('falls back cleanly to local-only status on 404 or HTML responses (GitHub Pages)', () => {
    const html404 = parseAiStatusResponse(false, 'text/html; charset=utf-8', '<html>404 Not Found</html>');
    assert.deepEqual(html404, LOCAL_ONLY_AI_STATUS);

    const html200Fallback = parseAiStatusResponse(true, 'text/html', '<!doctype html><html></html>');
    assert.deepEqual(html200Fallback, LOCAL_ONLY_AI_STATUS);
  });

  it('falls back cleanly on malformed JSON payloads', () => {
    const broken = parseAiStatusResponse(true, 'application/json', '{not valid json');
    assert.deepEqual(broken, LOCAL_ONLY_AI_STATUS);
  });

  it('parses valid Express server status responses cleanly', () => {
    const valid = parseAiStatusResponse(
      true,
      'application/json; charset=utf-8',
      JSON.stringify({
        aiOptional: true,
        serverDisabled: false,
        providers: {
          gemini: { configured: true, model: 'gemini-helium' },
          openai_compatible: { configured: false, model: 'gpt-4o-mini' },
        },
      }),
    );
    assert.equal(valid.backendAvailable, true);
    assert.equal(valid.providers.gemini.configured, true);
    assert.equal(valid.providers.openai_compatible.configured, false);
  });

  it('silently falls back to local-only status when static hosting cannot reach the API', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new TypeError('Network unavailable');
    };
    resetAiBackendCacheForTests();

    try {
      assert.deepEqual(await fetchAiProviderStatus(), LOCAL_ONLY_AI_STATUS);
    } finally {
      globalThis.fetch = originalFetch;
      resetAiBackendCacheForTests();
    }
  });

  it('caches a JSON 404 as static hosting and does not retry AI generation', async () => {
    const originalFetch = globalThis.fetch;
    let requestCount = 0;
    globalThis.fetch = async () => {
      requestCount += 1;
      return new Response(JSON.stringify({ error: 'Not Found' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      });
    };
    resetAiBackendCacheForTests();

    const payload = {
      prompt: 'Explain a topic',
      stylePreset: 'scientific_explainer',
      aspectRatio: '16:9',
      targetDuration: 10,
      provider: 'gemini' as const,
    };
    try {
      await assert.rejects(requestAiScenePlan(payload), /No AI backend detected/);
      await assert.rejects(requestAiScenePlan(payload), /static offline mode/);
      assert.equal(requestCount, 1);
    } finally {
      globalThis.fetch = originalFetch;
      resetAiBackendCacheForTests();
    }
  });
});
