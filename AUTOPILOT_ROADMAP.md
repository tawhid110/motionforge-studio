# MotionForge Studio v1 Public Launch Roadmap

## Execution Rules

- [ ] Work exclusively on `feat/v1-public-launch`; never push directly to `main`.
- [ ] Complete milestones in order and do not begin the next milestone until the current one is verified and checkpointed.
- [ ] After every milestone, run `npm run lint`, the full unit test suite, and `npm run build`.
- [ ] Fix errors and warnings before moving on.
- [ ] Update this roadmap with completed checkboxes and concise verification results (test count and build status).
- [ ] Commit and push `feat/v1-public-launch` after every milestone.
- [ ] Preserve the unified Project/Scene schema (`src/shared/types/project.ts`), local-first IndexedDB storage, and zero-AI offline guarantees.
- [ ] Never delete existing tests or weaken TypeScript strictness to pass checks.
- [ ] Keep terminal output concise.
- [ ] For any step that fails, make no more than three attempts; then document the blocker and continue with independent work where possible.
- [ ] Keep changes modular, readable, and easy to audit. At each major milestone, update this progress record before continuing.

## Milestone 1: Clean Dependencies, Zero Warnings & Code Splitting

- [x] Fix the Vite / esbuild peer dependency conflict properly in `package.json` / `package-lock.json` (no `--legacy-peer-deps`, no `.npmrc` bypass).
- [x] Verify `rm -rf node_modules && npm install` exits `0`.
- [x] Resolve the Vite config compatibility warning completely.
- [x] Eliminate the large JS bundle warning via Vite 8 / Rolldown code-splitting groups (splitting Three.js modules, `react`/`react-dom`, rendering/editor chunks) plus `React.lazy` + `Suspense` for secondary views (`CodeEditorView`, `AssetLibraryView`, `Templates`, `Settings`, `RenderQueue`).
- [x] Acceptance: `npm run build` completes with **0 errors and 0 warnings**.

### Milestone 1 Verification

- Clean npm install passed without legacy peer-dependency flags; Vite's Node compatibility warning is resolved.
- `npm run lint`: passed.
- Full unit suite: 35 passed, 0 failed.
- `npm run build`: passed with 0 warnings; largest generated JS chunk is 217.54 kB.

## Milestone 2: Static GitHub Pages Mode, Offline PWA & CI/CD

- [x] Update `vite.config.ts` so `base` uses `process.env.VITE_BASE_PATH || './'` in production and `'/'` in dev.
- [x] Audit all `/api/ai/*` calls so static hosting (no Express backend, 404 or network error) degrades silently to local-only mode with zero console errors or unhandled rejections.
- [x] Add a clean `manifest.webmanifest` and production-only Service Worker (`public/sw.js` or Vite PWA precache) so the static app supports cold-boot offline reloads.
- [x] Add `.github/workflows/ci.yml` (runs `npm ci`, `npm run lint`, unit tests, `npm run build` on push/PR to `main`) and `.github/workflows/deploy-pages.yml` (builds with `VITE_BASE_PATH=/motionforge-studio/` and deploys `dist/` via official GitHub Pages actions).

### Milestone 2 Verification

- `npm ci`: passed; npm reported pre-existing deprecation and install-script approval warnings.
- `npm run lint`: passed.
- `npm test`: 37 passed, 0 failed.
- Root and GitHub Pages builds: passed with 0 build warnings.
- GitHub Pages build produced a relative-base bundle and precached all 26 generated JS/CSS assets in the production service worker.

## Milestone 3: Client-Side MP4 (H.264) Export & Aspect-Ratio Presets

- [x] Upgrade `src/features/renderQueue/` to support deterministic offline `.mp4` (H.264) export using browser `WebCodecs` (`VideoEncoder`) + `mp4-muxer` (install `mp4-muxer`), while keeping existing `MediaRecorder` `.webm` as an automatic fallback and selectable format option.
- [x] Upgrade the Export modal with:
  - [x] Format selector: `MP4 (H.264 - WebCodecs)` / `WebM (MediaRecorder fallback)` with clear browser-support indicator.
  - [x] Resolution & format presets: `1920x1080 (YouTube 16:9)`, `1280x720 (Fast HD)`, `1080x1920 (Shorts/Reels 9:16)`, `1080x1080 (Square 1:1)`.
  - [x] FPS selector (`24`, `30`, `60`) and live frame counter + ETA progress bar.

### Milestone 3 Verification

- WebCodecs H.264 + `mp4-muxer` frame-by-frame export and automatic MediaRecorder fallback are implemented; the existing muxer dependency was already installed.
- Export UI exposes all four requested size presets, 24/30/60 FPS, per-browser format selection, live frame counts, and ETA/progress.
- `npm run lint`: passed.
- `npm test`: 37 passed, 0 failed.
- `npm run build`: passed with 0 warnings.

## Milestone 4: Live Split-View Code Editor + Upgraded 3D & 2D Studio Engine

- [x] In `CodeEditorView`, retain the live side-by-side split preview, debounce DSL updates at 250ms, and make diagnostics clickable to jump to their source line.
- [x] Upgrade `src/shared/rendering/proceduralModels.ts` and `threeSceneRenderer.ts`:
  - [x] Add animated `procedural_dna_helix` with paired rungs and `procedural_atom` with a nucleus and glowing orbital electrons.
  - [x] Add three-point studio lighting and a subtle floor grid shown for 3D scenes.
- [x] Upgrade 2D Canvas graphics (`canvas2DRenderer.ts`) with an animated lower-third title card and callout pointer lines.

### Milestone 4 Verification

- `npm run lint`: passed.
- `npm test`: 44 passed, 0 failed, including diagnostic navigation, new rig/environment helpers, and DSL round-tripping.
- `npm run build`: passed with 0 warnings; largest generated JS chunk remains 217.54 kB.

## Milestone 5: "Instant Wow" Showcase Demos & Serverless Share Links

- [x] Upgrade `src/features/templates/` with 4 immediately playable 6–10s showcase projects combining procedural 3D rigs, animated typography, callouts, camera moves, and captions:
  - [x] `3D Human Eye Anatomy Explainer` (16:9, `procedural_eyeball`)
  - [x] `DNA Double Helix — Vertical Short` (9:16, `procedural_dna_helix`)
  - [x] `Solar System Orbital Dynamics` (16:9, `procedural_solar_system`)
  - [x] `Neural Brain Signal Flow` (16:9, `procedural_brain`)
- [x] Extend the Projects Hub **"Try Live Demo"** strip to all four, with one-click playback of the full 3D+2D project.
- [x] Add **"Share Project Link"**: compress project JSON into `#share=...` with `CompressionStream` and base64url fallback; validate and open shared projects locally without a backend.

### Milestone 5 Verification

- All four showcase projects pass `validateProjectPayload`, have the requested aspect ratios, captions, text, callouts, camera motion, and procedural models.
- Share-link tests cover gzip/base64url round trips, fallback encoding, malformed data, and schema rejection.
- `npm run lint`: passed.
- `npm test`: 47 passed, 0 failed.
- `npm run build`: passed with 0 warnings; largest generated JS chunk remains 217.54 kB.

## Milestone 6: Responsive Mobile Studio & Power-User UX

- [x] Add a responsive mobile layout (`< 768px`) for the Editor:
  - [x] Fixed top 2D/3D canvas preview + play/pause + export bar.
  - [x] Bottom switchable drawer tabs (`Timeline`, `Layers`, `Inspector`, `Code`).
  - [x] Switch timeline playhead scrubbing and layer dragging to Pointer Events with pointer capture and `touch-action: none`.
- [x] Add a `?` Keyboard Shortcuts modal (`Space`, `Left/Right` frame step, `Ctrl/Cmd+Z` & `Y`, `Ctrl/Cmd+S`, `Delete`) and a lightweight `Ctrl/Cmd+K` Command Palette for fast actions (add text, add 3D model, switch mode, export, open template).

### Milestone 6 Verification

- Mobile browser smoke check at 390×844 verified the fixed preview, all four drawer tabs, and the command palette actions.
- `npm run lint`: passed.
- `npm test`: 47 passed, 0 failed.
- `npm run build`: passed with 0 warnings; largest generated JS chunk remains 217.54 kB.

## Milestone 7: Codebase Refactor & Expanded Unit Test Suite

- [x] Split source files exceeding ~400 lines (`pseudocodeParser.ts`, `EditorLeftSidebar.tsx`, `CodeEditorView.tsx`, `AssetLibraryView.tsx`, and related large modules) into clean, cohesive sub-modules while keeping public feature boundaries clean.
- [x] Expand unit tests (`node:test` + `tsx`) to cover:
  - [x] All 4 showcase templates passing `validateProjectPayload`.
  - [x] Static/offline AI status fallback behavior.
  - [x] Share-link encode/decode round-trip + malformed hash handling.
  - [x] Export codec/capability selection logic and extracted scene-object factory helpers.
- [x] Ensure all existing 35 tests + all new tests pass 100%.

### Milestone 7 Verification

- `npm run lint`: passed.
- `npm test`: 49 passed, 0 failed.
- `npm run build`: passed with 0 warnings; largest generated JS chunk remains 217.54 kB.
- Refactored source files are now at or under ~400 lines; the largest produced application chunk is 217.54 kB.

## Milestone 8: Star-Ready Open-Source Packaging & Pull Request

- [x] Rewrite `README.md` to be concise, visual, and high-converting:
  - [x] Badges (CI, MIT License, Live Demo) and link to `https://tawhid110.github.io/motionforge-studio/`.
  - [x] Top hero slot: `<!-- TODO: Add 15s demo GIF / screenshot here -->`.
  - [x] Feature highlights (Visual Timeline + Pseudocode DSL + Three.js 3D + Offline MP4/WebM Export + Shareable Links).
  - [x] Compact 10-line Pseudocode DSL example, Mermaid architecture overview, and comparison table vs. cloud/heavy editors.
  - [x] Clean zero-flag quickstart (`npm install`, `npm run dev`, `npm test`, `npm run build`).
- [x] Add `LICENSE` (MIT, 2026 Tawhid Hasan Alif), `CONTRIBUTING.md`, and `.github/ISSUE_TEMPLATE/` (`bug_report.md`, `feature_request.md`).
- [x] Final verification: run fresh `npm ci`, `npm run lint`, all unit tests, `npm run build`, and `VITE_BASE_PATH=/motionforge-studio/ npm run build`.
- [x] Update `AUTOPILOT_ROADMAP.md` with final summary, push `feat/v1-public-launch`, and open a Pull Request against `main` detailing before/after bundle sizes, total test count, and completed milestones.

### Milestone 8 Verification

- Fresh `npm ci`: passed; 0 vulnerabilities reported (npm printed existing deprecation and install-script approval warnings).
- `npm run lint`: passed.
- `npm test`: 49 passed, 0 failed.
- Default and GitHub Pages base-path builds: passed with 0 build warnings; largest JS chunk is 217.54 kB in both.
- README DSL example parsed successfully as a one-scene project.

### Final Summary

- All eight milestones are complete on `feat/v1-public-launch`.
- Pull request: [#1 — Launch MotionForge Studio v1 public release](https://github.com/tawhid110/motionforge-studio/pull/1).
- Final validation: fresh `npm ci`; lint passed; 49 tests passed; default and Pages builds passed with 0 build warnings.
- Largest generated JS chunk: 217.54 kB before → 217.54 kB after.
