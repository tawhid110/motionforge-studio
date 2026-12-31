# MotionForge Studio

<div align="center">

**Build stunning 2D + 3D animated explainers — without leaving your browser.**

[![Live Demo](https://img.shields.io/badge/OPEN_LIVE_DEMO-9ff0c8?style=for-the-badge&logo=googlechrome&logoColor=101827)](https://tawhid110.github.io/motionforge-studio/)
[![CI](https://github.com/tawhid110/motionforge-studio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tawhid110/motionforge-studio/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<br/>

<img src="public/screenshots/projects.png" alt="MotionForge Studio projects and live demo gallery" width="100%">

</div>

> A local-first motion graphics studio for visual timelines, procedural 3D, pseudocode, and offline video export.

## Why MotionForge

| Create | Animate | Export |
|:---:|:---:|:---:|
| Start with a project or production template | Keyframe 2D graphics and procedural Three.js models | Render MP4 or WebM locally in your browser |
| Open your saved work instantly | Script scenes with readable pseudocode | Share projects as self-contained URLs |

## One workspace. Every creative control.

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>Visual video editor</strong><br/>
      <sub>Canvas preview, scene layers, inspector controls, and a precision timeline.</sub>
      <img src="public/screenshots/editor.png" alt="MotionForge visual editor" width="100%">
    </td>
    <td width="50%" valign="top">
      <strong>Production templates</strong><br/>
      <sub>Jump into human eye, DNA, solar system, and neural brain projects.</sub>
      <img src="public/screenshots/templates.png" alt="MotionForge production templates" width="100%">
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>Code-driven scenes</strong><br/>
      <sub>Write pseudocode or structured JSON, validate, preview, and build.</sub>
      <img src="public/screenshots/code-editor.png" alt="MotionForge pseudocode editor" width="100%">
    </td>
    <td width="50%" valign="top">
      <strong>Local render queue</strong><br/>
      <sub>Queue exports and render to H.264 MP4 or WebM without uploading your work.</sub>
      <img src="public/screenshots/export.png" alt="MotionForge render queue" width="100%">
    </td>
  </tr>
</table>

## Built for the full workflow

- **Visual timeline** — Build scenes, arrange layers, keyframe objects, edit audio, and add captions.
- **Pseudocode DSL** — Describe scenes in a readable format with diagnostics and round-trip serialization.
- **Hybrid 2D + 3D** — Combine animated titles and diagrams with procedural Three.js models and local assets.
- **Offline export** — Render H.264 MP4 with WebCodecs when supported, or choose WebM via MediaRecorder.
- **Shareable projects** — Encode playable project data into a URL with no sharing backend.
- **Optional AI** — Generate scenes when you choose; editing, preview, and export stay available locally.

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

## Phone-first kinetic 2D

Scenes without 3D model layers render on Canvas2D without initializing the Three.js renderer. The DSL adds procedural `ACTOR`, `FX`, `BADGE`, `DIAGRAM`, and `COMPARE` layers, plus animated `SPOTLIGHT` and `PARTICLES` backgrounds:

```text
SCENE "The Warning Twinge" DURATION 4
BACKGROUND "#111A16" TO "#1A2921" SPOTLIGHT "#D97777" PARTICLES 12
ACTOR "Doc" POSE panicking FACE panicked AT 50,60 PROP exposed_brain
FX STARBURST AT 50,38 COLOR "#F2C14E"
DIAGRAM brain_layers AT 50,42 COLOR "#D97777"
BADGE "TINY TINGLE. BIG DRAMA." AT 50,18 ANIM pop_spring
COMPARE "USUAL" "Often temporary" VS "RED FLAGS" "Seek care"
END
```

The Projects Hub includes a three-scene **Brain Pain Comedy (2D)** demo. Actor breathing, blinking, entrances, ambient backgrounds, and kinetic effects use scene time for deterministic preview/export frames.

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
