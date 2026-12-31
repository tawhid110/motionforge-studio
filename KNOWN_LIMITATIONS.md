# Known Limitations (v1.0)

This document lists intentional v1.0 boundaries and platform constraints transparently.

1. **Browser-Native Export (`MediaRecorder`)**:
   - Video export runs entirely in the browser using Canvas `captureStream()` + `MediaRecorder` rather than a server-side FFmpeg/Chromium render farm.
   - Available container/codec options depend on the user's browser (Chromium typically supports `video/webm;codecs=vp9,opus`, `video/webm;codecs=vp8,opus`, and often `video/mp4;codecs=avc1.42E01E,mp4a.40.2`; Firefox and Safari expose their own subsets). MotionForge Studio probes actual browser support and never fakes unsupported formats.
   - Because `MediaRecorder` encodes in real-time wall-clock pacing, exporting a 30-second video takes roughly 30 seconds (or slightly longer under CPU/software WebGL).

2. **2D Motion Engine vs. Full Remotion CLI**:
   - MotionForge Studio implements a deterministic Remotion-compatible interpolation and spring math engine directly on Canvas2D so it runs natively on React 19 + Vite 8 with pixel-identical browser preview and export. It does not invoke `@remotion/renderer` headless Chromium server processes.

3. **Caption Generation Scope**:
   - The "Generate from Narration" feature computes timed captions deterministically from scene narration scripts and scene durations. Automatic speech-to-text (ASR) transcription from raw audio waveforms is not included in v1.0; users can import `.srt`/`.vtt` files or edit cues manually.

4. **Local IndexedDB Storage Quota**:
   - Projects and imported media assets (`.glb`, `.obj`, audio, images, video) are stored locally in the browser's IndexedDB. Very large multi-hundred-megabyte video or 3D packs are subject to the browser's per-origin storage quota. Export project JSON backups regularly for archival.

5. **3D Asset Import Details**:
   - `.glb` (self-contained binary glTF) and `.obj` files load reliably from IndexedDB blobs. Multi-file `.gltf` scenes that reference external relative `.bin` or texture files on disk cannot resolve sibling filesystem paths in a single-file browser upload—use self-contained `.glb` files for textured 3D models.

6. **AI Scene Generation Availability**:
   - AI scene generation requires `GEMINI_API_KEY` (or optional `OPENAI_COMPAT_*` variables) configured on the backend server. When unconfigured, the AI Generator clearly displays server status while all manual editing, templates, 3D rendering, and export features remain 100% functional.
