# MotionForge Studio

[![CI](https://github.com/tawhid110/motionforge-studio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tawhid110/motionforge-studio/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Live Demo](https://img.shields.io/badge/demo-live-brightgreen.svg)](https://tawhid110.github.io/motionforge-studio/)

<!-- TODO: Add 15s demo GIF / screenshot here -->

**Create animated explainers in your browser.** MotionForge Studio brings a visual timeline, a small pseudocode DSL, procedural Three.js scenes, and local video export together in a modular, local-first editor. Core editing works without an account, AI key, or network connection.

**[Open the live demo](https://tawhid110.github.io/motionforge-studio/)**

## What you can make

- **Visual timeline:** Build scenes, keyframe objects, arrange layers, edit audio, and add captions.
- **Pseudocode DSL:** Describe scenes in a readable format with line-based diagnostics and round-trip serialization.
- **2D + Three.js:** Combine animated titles and diagrams with procedural 3D models and imported local assets.
- **Offline export:** Render locally to H.264 MP4 with WebCodecs when supported, or choose WebM via MediaRecorder.
- **Shareable projects:** Encode playable project data into a URL with no sharing backend.
- **Optional AI:** AI scene generation is optional; editing, preview, and export remain available in local-only mode.

## Quick start

```bash
npm install
npm run dev
npm test
npm run build
```

Open the local URL printed by the dev server (usually `http://localhost:3000`). No environment variables or AI credentials are required for local editing and export.

## A tiny MotionForge project

```text
PROJECT "Motion Poster"
FORMAT 16:9
FPS 30
SCENE "Opening" DURATION 6
BACKGROUND "#101827"
TEXT "MAKE IT MOVE"
ANIMATE TEXT WORD_REVEAL DURATION 1.5
MODEL "procedural:atom"
CAMERA ZOOM_IN DURATION 2
END
```

## Architecture

```mermaid
flowchart LR
  UI[React studio] --> Features[Editor, code, templates, render queue]
  Features --> Schema[Shared Project / Scene schema]
  Schema --> Store[Zustand state]
  Store --> DB[(IndexedDB, local projects and assets)]
  Features --> Render[Canvas 2D + Three.js]
  Render --> Export[WebCodecs MP4 or MediaRecorder WebM]
  Features -. optional .-> AI[AI API]
```

## How it compares

| | MotionForge Studio | Typical cloud editor |
|---|---|---|
| Editing data | Stored locally in the browser | Often stored in a hosted workspace |
| Offline workflow | Core editing and preview work locally | Commonly requires a network connection |
| Share workflow | Self-contained project URL | Commonly account or service dependent |
| Getting started | Browser plus Node.js for development | May require an account or desktop install |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development checks and pull request workflow. Bug reports and feature ideas are welcome through the [issue tracker](https://github.com/tawhid110/motionforge-studio/issues).

## License

MotionForge Studio is available under the [MIT License](LICENSE).
