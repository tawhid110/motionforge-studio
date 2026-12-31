# Development Guide

## Prerequisites

- Node.js 20+
- npm 10+
- Modern Chromium, Firefox, or Safari browser with WebGL2 and `MediaRecorder` support

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Starts `server.ts` (Express + Vite middleware on port 3000) |
| `npm run build` | Builds the production Vite bundle into `dist/` |
| `npm run start` | Runs `server.ts` in production mode serving `dist/` |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |

## Running Unit Tests

Pure studio logic is decoupled from React and tested with Node's built-in test runner via `tsx`:

```bash
npx --yes tsx --test \
  src/shared/animation/interpolation.test.ts \
  src/shared/captions/subtitleParser.test.ts \
  src/shared/storage/projectValidation.test.ts \
  src/shared/store/projectMutations.test.ts
```

## Architecture Conventions

1. **Feature Isolation**: Add new product areas under `src/features/<name>/` and export public symbols only from `src/features/<name>/index.ts`.
2. **Pure Mutations**: Keep project state transformations pure inside `src/shared/store/projectMutations.ts` so they remain unit-testable and Undo/Redo safe.
3. **Deterministic Rendering**: Never use `Date.now()` or `Math.random()` inside frame rendering code (`canvas2DRenderer.ts`, `threeSceneRenderer.ts`, `proceduralModels.ts`). Always derive motion exclusively from `sceneLocalTime` or global `timeSec`.
4. **Server-Side Secrets**: Never expose API keys via `VITE_*` variables or frontend settings forms. Add backend integrations strictly inside `server.ts`.
