import type { AssetItem } from '../../shared/types/project';
import { convertScriptOutputToProject } from './pseudocodeParser';
import { stripBasicTypeScriptSyntax } from './tsStripper';
import type { ParsedCodeProjectResult, ScriptProjectOutput } from './types';

const SANDBOX_TIMEOUT_MS = 1800;

/**
 * Executes user-supplied JavaScript/TypeScript scene instructions strictly inside an
 * opaque-origin sandboxed <iframe> (sandbox="allow-scripts" WITHOUT allow-same-origin)
 * with a strict Content-Security-Policy blocking all network/storage access.
 *
 * The sandboxed code can ONLY build declarative JSON instructions via the `studio` DSL
 * and can never access window.parent, DOM, IndexedDB, localStorage, cookies, or fetch().
 */
export async function executeSandboxedSceneScript(
  rawCode: string,
  availableAssets: AssetItem[] = [],
): Promise<ParsedCodeProjectResult> {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return {
      ok: false,
      project: null,
      diagnostics: [{ line: 1, severity: 'error', message: 'Sandboxed script execution requires a browser runtime.' }],
    };
  }

  const trimmed = rawCode.trim();
  if (!trimmed) {
    return {
      ok: false,
      project: null,
      diagnostics: [{ line: 1, severity: 'error', message: 'Script is empty. Write studio.scene(...) instructions first.' }],
    };
  }

  const executableJs = stripBasicTypeScriptSyntax(trimmed);
  // Prevent closing the script tag inside the opaque-origin srcdoc document
  const safeEmbeddedJs = executableJs
    .replace(/<\/script/gi, '<\\/script')
    .replace(/<!--/g, '<\\!--');
  const runToken = `mf_sb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const iframeHtml = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; connect-src 'none'; img-src 'none'; style-src 'none';" />
</head>
<body>
<script>
"use strict";
(function () {
  const RUN_TOKEN = ${JSON.stringify(runToken)};
  let sent = false;
  const send = function (payload) {
    if (sent) return;
    sent = true;
    window.parent.postMessage(Object.assign({ token: RUN_TOKEN }, payload), '*');
  };

  // Shadow network globals defensively in addition to opaque origin + strict CSP
  try {
    Object.defineProperty(window, 'fetch', { value: function () { throw new Error('Network access is disabled inside the scene sandbox.'); } });
    Object.defineProperty(window, 'XMLHttpRequest', { value: function () { throw new Error('Network access is disabled inside the scene sandbox.'); } });
  } catch (_) {}

  window.onerror = function (msg, _src, lineno) {
    send({
      ok: false,
      line: typeof lineno === 'number' && lineno > 1 ? lineno - 1 : 1,
      error: String(msg || 'Syntax or runtime error inside scene script.')
    });
    return true;
  };

  const output = {
    title: 'Scripted Studio Video',
    width: 1080,
    height: 1920,
    fps: 30,
    style: 'scientific_explainer',
    scenes: []
  };

  const studio = Object.freeze({
    project(config) {
      if (config && typeof config === 'object') {
        if (typeof config.title === 'string') output.title = config.title;
        if (typeof config.fps === 'number') output.fps = config.fps;
        if (typeof config.style === 'string') output.style = config.style;
        if (config.format === '16:9') { output.width = 1920; output.height = 1080; }
        else if (config.format === '9:16') { output.width = 1080; output.height = 1920; }
        else if (config.format === '1:1') { output.width = 1080; output.height = 1080; }
        if (typeof config.width === 'number') output.width = config.width;
        if (typeof config.height === 'number') output.height = config.height;
      }
      return studio;
    },
    scene(name, duration, buildFn) {
      const sc = {
        name: String(name || 'Untitled Scene'),
        duration: Number(duration) || 5,
        backgroundColor: '#0f131b',
        narration: '',
        elements: []
      };
      const api = Object.freeze({
        background(hex, gradientTo) {
          sc.backgroundColor = String(hex);
          if (gradientTo) sc.backgroundGradientTo = String(gradientTo);
          return api;
        },
        narration(text) {
          sc.narration = sc.narration ? sc.narration + ' ' + String(text) : String(text);
          return api;
        },
        transition(type, dur) {
          sc.transition = { type: String(type), duration: Number(dur) || 0.5 };
          return api;
        },
        camera(movement, opts) {
          sc.camera = { movement: String(movement), fov: opts && opts.fov ? Number(opts.fov) : 42 };
          return api;
        },
        text(text, opts) {
          const o = opts || {};
          sc.elements.push({
            kind: 'text',
            text: String(text),
            x: o.x,
            y: o.y,
            fontSize: o.fontSize || o.size,
            color: o.color,
            start: o.start,
            duration: o.duration,
            animation: o.animation || 'fade_in',
            animateDuration: o.animateDuration
          });
          return api;
        },
        shape(shapeKind, opts) {
          const o = opts || {};
          sc.elements.push({
            kind: 'shape',
            shapeKind: String(shapeKind),
            label: o.label,
            color: o.color,
            x: o.x,
            y: o.y,
            width: o.width,
            height: o.height,
            motionPreset: o.motionPreset
          });
          return api;
        },
        callout(title, detail, opts) {
          const o = opts || {};
          sc.elements.push({
            kind: 'callout',
            title: String(title),
            detail: detail ? String(detail) : undefined,
            x: o.x,
            y: o.y,
            color: o.color
          });
          return api;
        },
        model(src, opts) {
          const o = opts || {};
          sc.elements.push({
            kind: 'model',
            src: String(src),
            scale: o.scale,
            color: o.color,
            rotateAxis: o.rotateAxis,
            rotateDegrees: o.rotateDegrees,
            rotateDuration: o.rotateDuration,
            motionPreset: o.motionPreset
          });
          return api;
        }
      });
      if (typeof buildFn === 'function') {
        buildFn(api);
      }
      output.scenes.push(sc);
      return studio;
    }
  });

  window.__MF_SANDBOX_STUDIO__ = studio;
  window.__MF_SANDBOX_FINISH__ = function (err) {
    if (err) {
      send({
        ok: false,
        line: 1,
        error: err && err.message ? String(err.message) : 'Script execution failed inside sandbox.'
      });
      return;
    }
    send({ ok: true, output: output });
  };
})();
</script>
<script>
try { (function (studio, window, document, parent, top, self, globalThis, fetch, XMLHttpRequest, WebSocket, EventSource) { "use strict";
${safeEmbeddedJs}
})(window.__MF_SANDBOX_STUDIO__); window.__MF_SANDBOX_FINISH__(null); } catch (err) { window.__MF_SANDBOX_FINISH__(err); }
</script>
</body>
</html>`;

  return new Promise<ParsedCodeProjectResult>((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.style.display = 'none';
    let settled = false;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      clearTimeout(timer);
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      const payload = event.data as {
        token?: string;
        ok?: boolean;
        line?: number;
        output?: ScriptProjectOutput;
        error?: string;
      };
      if (!payload || payload.token !== runToken) return;

      settled = true;
      cleanup();

      if (!payload.ok || !payload.output) {
        resolve({
          ok: false,
          project: null,
          diagnostics: [
            {
              line: typeof payload.line === 'number' && payload.line >= 1 ? payload.line : 1,
              severity: 'error',
              message: `Sandbox error: ${payload.error || 'Invalid script output.'}`,
            },
          ],
        });
        return;
      }

      resolve(convertScriptOutputToProject(payload.output, availableAssets));
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        ok: false,
        project: null,
        diagnostics: [
          {
            line: 1,
            severity: 'error',
            message: `Script execution timed out after ${SANDBOX_TIMEOUT_MS}ms and was terminated cleanly.`,
          },
        ],
      });
    }, SANDBOX_TIMEOUT_MS);

    window.addEventListener('message', onMessage);
    iframe.srcdoc = iframeHtml;
    document.body.appendChild(iframe);
  });
}
