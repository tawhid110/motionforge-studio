import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCAL_ONLY_AI_STATUS, parseAiStatusResponse } from './api';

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
});
