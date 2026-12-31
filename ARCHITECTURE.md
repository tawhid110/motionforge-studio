# MotionForge Studio Architecture

MotionForge Studio follows a modular, feature-based frontend architecture paired with a lightweight Express server for server-side AI proxy routes and Vite integration.

## Directory Layout

```text
server.ts                           # Express + Vite middleware + /api/ai/* proxy endpoints
src/
  App.tsx                           # Minimal entry point connecting AppShell
  app/
    AppShell.tsx                    # Top-level studio navigation, toast notifications, view router
  features/
    projects/                       # Project dashboard, create/duplicate/delete, JSON import/export
    editor/                         # Manual Studio workspace: top bar, scene sidebar, viewport, inspector, timeline, captions
    codeEditor/                     # Pseudocode DSL parser, isolated iframe JS/TS sandbox runner, structured JSON import/export
    aiGenerator/                    # Strictly optional AI Assistant with non-blocking "AI not configured" state
    assets/                         # Local IndexedDB asset library, drag/drop upload, 3D model preview modal, audio preview
    templates/                      # 8 editable starter templates
    renderQueue/                    # Export settings modal, sequential render queue, video preview & download
    settings/                       # Studio defaults, optional AI toggle/status, IndexedDB storage usage, codec diagnostics
  shared/
    types/project.ts                # Versioned Project, Scene, SceneObject, AudioClip, CaptionCue, RenderJob types
    animation/interpolation.ts      # Deterministic Remotion-compatible easing, spring, and keyframe evaluator
    captions/subtitleParser.ts      # SRT/VTT parser, exporters, and narration-to-caption timing generator
    storage/
      indexedDb.ts                  # IndexedDB persistence (projects, assets_meta, assets_blobs, settings)
      projectValidation.ts          # Runtime schema validation & AI JSON fence stripping / recovery
    presets/
      stylePresets.ts               # 6 visual style presets & 4 aspect ratio export presets
      demoProjects.ts               # 3 pre-seeded demos, 8 templates, AI-plan-to-scene converter
    audio/audioEngine.ts            # Web Audio API waveform analyzer & multitrack playback/export mixer
    rendering/
      types.ts                      # Unified SceneRenderer interface
      proceduralModels.ts           # Composite Three.js models (eyeball, solar system, brain, sculpture)
      threeSceneRenderer.ts         # Deterministic Three.js WebGL renderer with GLTF/OBJ loader & software-GL guard
      canvas2DRenderer.ts           # Deterministic 2D motion graphics, typography, diagram, and caption renderer
      compositor.ts                 # Unified ProjectCompositor & real MediaRecorder video exporter
    store/
      projectMutations.ts           # Pure immutable mutation helpers (unit-tested)
      studioStore.ts                # Zustand store with 40-step Undo/Redo, autosave, sequential render queue
```

## Module Boundaries

- Each feature exposes only its public API through `src/features/<feature>/index.ts`.
- Cross-feature code (data types, store, rendering engines, storage, presets) lives under `src/shared/`.
- Pure business logic (animation math, subtitle parsing, schema validation, project mutations) is decoupled from React components and verified via `node:test`.

## State & Persistence Flow

1. On startup, `studioStore.initializeStudio()` loads saved projects, asset metadata, and studio settings from IndexedDB (`motionforge_studio_v1`).
2. If no projects exist yet, the 3 built-in demonstration projects are seeded and persisted immediately.
3. Edits dispatch through pure functions in `projectMutations.ts`, push the prior snapshot onto the Undo stack (max 40 states), update the active project in Zustand, and schedule a debounced IndexedDB save.
4. Binary uploads (`.glb`, `.gltf`, `.obj`, audio, images, video) store raw `Blob` bytes in IndexedDB's `assets_blobs` object store alongside lightweight metadata in `assets_meta`.

## Security Boundaries

- **Zero Client API Keys**: All AI requests go through `/api/ai/generate-scenes` on `server.ts`. No API key inputs or secrets exist in client code or `localStorage`.
- **SSRF Protection**: Optional OpenAI-compatible proxy URLs require HTTPS and reject loopback, link-local, and RFC 1918 private hosts.
- **Validation**: Imported project JSON files and AI-generated scene plans are strictly validated and sanitized before mutating studio state.
