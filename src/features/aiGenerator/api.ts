export interface AiProviderStatusResponse {
  backendAvailable?: boolean;
  aiOptional?: boolean;
  serverDisabled?: boolean;
  providers: {
    gemini: { configured: boolean; model: string };
    openai_compatible: { configured: boolean; model: string };
  };
}

export const LOCAL_ONLY_AI_STATUS: AiProviderStatusResponse = {
  backendAvailable: false,
  aiOptional: true,
  serverDisabled: true,
  providers: {
    gemini: { configured: false, model: 'gemini-helium' },
    openai_compatible: { configured: false, model: 'gpt-4o-mini' },
  },
};

/**
 * Pure parser for /api/ai/status responses.
 * Safely rejects non-OK HTTP codes, HTML 404 pages from static hosts (e.g. GitHub Pages),
 * or malformed JSON by returning the local-only fallback status without throwing.
 */
export function parseAiStatusResponse(
  ok: boolean,
  contentType: string | null,
  rawBody: string,
): AiProviderStatusResponse {
  if (!ok) return LOCAL_ONLY_AI_STATUS;
  if (!contentType || !contentType.toLowerCase().includes('application/json')) {
    return LOCAL_ONLY_AI_STATUS;
  }
  try {
    const parsed = JSON.parse(rawBody) as Partial<AiProviderStatusResponse> | null;
    if (!parsed || typeof parsed !== 'object' || !parsed.providers) {
      return LOCAL_ONLY_AI_STATUS;
    }
    return {
      backendAvailable: true,
      aiOptional: parsed.aiOptional ?? true,
      serverDisabled: parsed.serverDisabled ?? false,
      providers: {
        gemini: {
          configured: Boolean(parsed.providers.gemini?.configured),
          model: String(parsed.providers.gemini?.model || 'gemini-helium'),
        },
        openai_compatible: {
          configured: Boolean(parsed.providers.openai_compatible?.configured),
          model: String(parsed.providers.openai_compatible?.model || 'gpt-4o-mini'),
        },
      },
    };
  } catch {
    return LOCAL_ONLY_AI_STATUS;
  }
}

let cachedStaticFallback = false;

export function resetAiBackendCacheForTests(): void {
  cachedStaticFallback = false;
}

/**
 * Queries the optional Express backend for AI provider readiness.
 * On static hosting (GitHub Pages) or offline environments, silently falls back to
 * LOCAL_ONLY_AI_STATUS without throwing or logging errors.
 */
export async function fetchAiProviderStatus(): Promise<AiProviderStatusResponse> {
  if (cachedStaticFallback) {
    return LOCAL_ONLY_AI_STATUS;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return LOCAL_ONLY_AI_STATUS;
  }

  try {
    const res = await fetch('./api/ai/status', {
      headers: { Accept: 'application/json' },
    });
    const text = await res.text();
    const parsed = parseAiStatusResponse(res.ok, res.headers.get('content-type'), text);
    if (!parsed.backendAvailable && res.status === 404) {
      cachedStaticFallback = true;
    }
    return parsed;
  } catch {
    return LOCAL_ONLY_AI_STATUS;
  }
}

export async function requestAiScenePlan(payload: {
  prompt: string;
  stylePreset: string;
  aspectRatio: string;
  targetDuration: number;
  provider: 'gemini' | 'openai_compatible';
}): Promise<{ rawText: string; provider: string; model: string }> {
  if (cachedStaticFallback || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    throw new Error('AI Assistant requires an optional backend server and is unavailable in static offline mode.');
  }

  let res: Response;
  try {
    res = await fetch('./api/ai/generate-scenes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('AI backend is unreachable. MotionForge Studio remains fully operational in local mode.');
  }

  if (res.status === 404) {
    cachedStaticFallback = true;
    throw new Error('No AI backend detected (static hosting mode). Use the Manual Editor or Code Editor.');
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new Error('No AI backend detected (static hosting mode). Use the Manual Editor or Code Editor.');
  }

  let data: {
    rawText?: string;
    provider?: string;
    model?: string;
    error?: string;
  };
  try {
    data = (await res.json()) as typeof data;
  } catch {
    throw new Error('AI backend returned an unreadable response.');
  }

  if (!res.ok || !data.rawText) {
    throw new Error(data.error || 'AI provider is not configured on this server.');
  }
  return {
    rawText: data.rawText,
    provider: data.provider || payload.provider,
    model: data.model || 'gemini-helium',
  };
}
