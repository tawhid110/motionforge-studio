# Rendering & Video Export Pipeline

MotionForge Studio uses a single unified compositing pipeline for both live viewport preview and exported video files so that previewed scenes match exported frames deterministically.

## 1. Unified `SceneRenderer` Architecture

- **`ThreeSceneRenderer`** (`src/shared/rendering/threeSceneRenderer.ts`): Renders procedural eye, solar system, brain, sculpture, DNA helix, and atom rigs, plus imported `.glb`/`.gltf`/`.obj` blobs, using ACES filmic tone mapping, `RoomEnvironment`, and a three-point studio rig. Model scenes also receive a subtle floor grid.
- **`Canvas2DRenderer`** (`src/shared/rendering/canvas2DRenderer.ts`): Renders deterministic 2D backgrounds, typography presets, geometric shapes, animated lower-thirds and callout pointers, educational diagrams, image/video layers, and burn-in captions using Remotion-compatible `interpolateRange`, `evaluateSpring`, and cubic easing curves.
- **`ProjectCompositor`** (`src/shared/rendering/compositor.ts`):
  1. Resolves active scene and local timestamp via `resolveSceneAtTime(project, timeSec)`.
  2. Computes active scene transitions (`cut`, `fade`, `cross_dissolve`, `slide_left`, `slide_right`, `zoom`, `wipe`) by rendering outgoing and incoming frames onto staging canvases and compositing them cleanly.
  3. Draws the 3D WebGL buffer first (for `threejs` and `mixed` scenes), then composites 2D motion graphics and burn-in captions on top.

## 2. Deterministic Frame Math (Remotion Compatibility)

Rather than pulling in Remotion's React 18 peer-dependency tree (which conflicts with React 19 + Vite 8), MotionForge Studio implements a native deterministic frame engine in `src/shared/animation/interpolation.ts` (`interpolateRange`, `evaluateSpring`, `applyEasing`, `evaluateKeyframes`) directly targeting Canvas2D and Three.js. Every object transform is a pure function of `(sceneObject, sceneLocalTime)`.

## 3. Software WebGL & Resource-Conscious Guard

In headless or CPU-rendered environments (SwiftShader / llvmpipe), `ThreeSceneRenderer` automatically detects software WebGL via `WEBGL_debug_renderer_info`, clamps `pixelRatio` to `1`, disables expensive multi-pass shadows and antialiasing, renders on-demand when paused, and paces playback frames cleanly without freezing the UI thread.

## 4. Real Browser Video Export (`MediaRecorder`)

1. `detectSupportedExportFormats()` probes `MediaRecorder.isTypeSupported(...)` in the active browser across VP9/VP8 WebM and H.264 MP4 candidates. Only genuinely supported formats are selectable.
2. `exportProjectToVideo()` instantiates a dedicated offscreen `ProjectCompositor` at the chosen export resolution (`1920×1080`, `1080×1920`, `1080×1080`, or `1280×720`) and target FPS (`24`, `30`, or `60`).
3. If audio clips exist, `StudioAudioPlayback` routes decoded Web Audio tracks into a `MediaStreamAudioDestinationNode` combined with `canvas.captureStream(fps)`.
4. Frames step deterministically across the full project duration while reporting real progress percentage, elapsed time, and ETA to the sequential Render Queue (1 active job at a time to protect browser memory).
5. Upon completion, the recorded chunks assemble into a real downloadable `Blob` with immediate in-app `<video>` playback preview and file download.
