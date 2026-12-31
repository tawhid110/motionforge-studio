# MotionForge Studio (v1.0)

MotionForge Studio is a standalone, offline-first browser-based hybrid video production studio that works **without any AI API keys**. It combines deterministic 2D motion graphics, Three.js 3D scenes, multitrack timeline editing, Web Audio API synchronization, SRT/VTT captions, local IndexedDB persistence, a dedicated Code / Pseudocode / Sandboxed JS-TS Editor, optional server-side AI scene generation, and real browser video export.

## Three Independent Creation Modes (Shared Unified Scene Format)

1. **Manual Video Editor (100% Local & Offline)**: Create scenes, add text/shapes/educational graphics, import images and `.glb`/`.gltf`/`.obj` 3D models, animate with keyframes & camera movements, edit timelines, mix audio, add transitions/captions, preview, and export real videos.
2. **Code / Pseudocode / Sandboxed JS-TS / JSON Editor (100% Local & Offline)**:
   - Write structured MotionForge Pseudocode (`PROJECT`, `FORMAT`, `FPS`, `SCENE ... END`, `BACKGROUND`, `TEXT`, `ANIMATE`, `MODEL`, `ROTATE`, `CAMERA`, `CALLOUT`, `TRANSITION`, `NARRATION`) with line-numbered validation diagnostics and round-trip serialization.
   - Author JavaScript/TypeScript scene scripts executed strictly inside an isolated opaque-origin sandboxed `<iframe>` (`sandbox="allow-scripts"`, CSP blocking network/DOM/storage, 1.8s hard timeout).
   - Import and export structured JSON projects directly into the shared studio format.
3. **Optional AI Assistant**: Strictly decoupled and disabled by default in local-first mode. If no AI credentials are configured, the studio displays a clear "AI not configured" status while every editing, scripting, 3D rendering, and video export capability remains 100% operational.

## Core Capabilities

- **Project Management**: Local IndexedDB persistence with automatic saves, manual save, duplicate, delete with confirmation, and full JSON backup export/import.
- **Multi-Scene Hybrid Workspace**: Combine 2D motion graphics, Three.js 3D scenes, and mixed 2D+3D composited scenes with configurable durations, 7 transitions, and 6 visual style presets.
- **Deterministic 2D Motion Graphics**: Frame-accurate Remotion-compatible interpolation (`interpolateRange`, `evaluateSpring`, cubic easing) powering 8 typography animations, 8 geometric shapes, and 7 educational diagram elements.
- **Three.js 3D Viewport**: Procedural composite 3D models (anatomical Human Eye, orbiting Solar System, Neural Brain, Kinetic Sculpture), local `.glb`/`.gltf`/`.obj` model import, perspective/orthographic camera rigs, 5 light types, and keyframed 3D transforms.
- **Multitrack Timeline**: Six-track timeline (Video, 3D Scenes, 2D Graphics, Text, Narration, Audio) with drag-move, drag-resize, snap-to-grid, zoom, playhead scrubbing, audio waveforms, track visibility/mute/lock/reorder, and 40-step Undo/Redo.
- **Audio & Captions**: Local MP3/WAV/AAC audio import with waveform visualization, volume/fade-in/fade-out controls, manual caption editor, SRT/VTT import/export, narration-to-timed-caption generation, and video burn-in styling.
- **Real Browser Video Export**: Sequential render queue using Canvas `captureStream()` + Web Audio mix + `MediaRecorder` producing real, downloadable WebM or MP4 video files directly in the browser.

## Pre-Seeded Demonstration Projects

1. **Human Eye Explainer** (`1080×1920`, 9:16, 30 FPS, ~30s, 5 scenes) — Hybrid 3D anatomical eyeball + 2D callout diagrams + synchronized narration captions.
2. **Solar System Explorer** (`1920×1080`, 16:9, 30 FPS, 25s, 4 scenes) — Three.js orbiting planets + 2D educational telemetry cards.
3. **Typography Motion Graphics** (`1080×1920`, 9:16, 30 FPS, 15s, 3 scenes) — Deterministic 2D kinetic typography showcase.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. All editing, 3D rendering, timeline manipulation, IndexedDB persistence, and browser video export work locally without requiring an external database or AI key.

## Configuring Server-Side AI (Optional)

Set environment variables on the server (see `.env.example`):

```bash
GEMINI_API_KEY="your-gemini-api-key"
```

Optional OpenAI-compatible server proxy:

```bash
OPENAI_COMPAT_BASE_URL="https://your-provider.example/v1"
OPENAI_COMPAT_API_KEY="your-provider-key"
OPENAI_COMPAT_MODEL="gpt-4o-mini"
```

Credentials are read strictly server-side in `server.ts` and are never exposed or requested in the browser UI.

## Further Documentation

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Modular feature-based structure and data flow
- [`FEATURES.md`](./FEATURES.md) — Verified feature matrix and completion status
- [`RENDERING.md`](./RENDERING.md) — Unified 2D/3D compositor and `MediaRecorder` export pipeline
- [`DEVELOPMENT.md`](./DEVELOPMENT.md) — Development workflow, unit tests, and scripts
- [`KNOWN_LIMITATIONS.md`](./KNOWN_LIMITATIONS.md) — Explicit v1.0 constraints and browser codec notes
