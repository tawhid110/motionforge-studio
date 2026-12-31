import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatTimecode } from '../../../shared/animation/interpolation';
import { sharedAudioPlayback } from '../../../shared/audio/audioEngine';
import { ProjectCompositor, resolveSceneAtTime } from '../../../shared/rendering/compositor';
import { useStudioStore } from '../../../shared/store/studioStore';

export function ViewportCanvas() {
  const project = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const currentTime = useStudioStore((s) => s.currentTime);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const previewMode = useStudioStore((s) => s.previewMode);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);

  const setCurrentTime = useStudioStore((s) => s.setCurrentTime);
  const setIsPlaying = useStudioStore((s) => s.setIsPlaying);
  const setPreviewMode = useStudioStore((s) => s.setPreviewMode);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const compositorRef = useRef<ProjectCompositor | null>(null);
  const orbitDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    yaw: number;
    pitch: number;
    zoom: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    yaw: 0,
    pitch: 0,
    zoom: 0,
  });
  const [orbitActive, setOrbitActive] = useState(false);

  useEffect(() => {
    const comp = new ProjectCompositor();
    compositorRef.current = comp;
    return () => {
      sharedAudioPlayback.stop();
      comp.dispose();
      compositorRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isPlaying || !project) {
      sharedAudioPlayback.stop();
      return;
    }

    const mutedTrackTypes = new Set(project.tracks.filter((t) => t.muted).map((t) => t.type));
    if (previewMode === 'full' && project.audioClips.length > 0) {
      void sharedAudioPlayback.startAt(project.audioClips, useStudioStore.getState().currentTime, mutedTrackTypes);
    }

    let rafId = 0;
    let timerId = 0;
    let cancelled = false;
    let lastWall = performance.now();

    const step = () => {
      if (cancelled) return;
      const now = performance.now();
      const dt = Math.min(0.12, (now - lastWall) / 1000);
      lastWall = now;

      const state = useStudioStore.getState();
      const activeProj = state.projects.find((p) => p.projectId === state.activeProjectId);
      if (!activeProj || !state.isPlaying) return;

      const maxDur =
        state.previewMode === 'scene'
          ? (activeProj.scenes.find((s) => s.id === state.selectedSceneId)?.duration ?? activeProj.duration)
          : activeProj.duration;

      const nextT = state.currentTime + dt;
      if (nextT >= maxDur) {
        state.setCurrentTime(0);
        state.setIsPlaying(false);
        sharedAudioPlayback.stop();
        return;
      }
      state.setCurrentTime(nextT);

      const isSw = compositorRef.current?.getThreeRenderer()?.getIsSoftwareGl() ?? false;
      if (isSw) {
        timerId = window.setTimeout(step, 85);
      } else {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      sharedAudioPlayback.stop();
    };
  }, [isPlaying, previewMode, project?.projectId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const comp = compositorRef.current;
    if (!canvas || !comp || !project) return;

    const qualityScale =
      project.settings.previewQuality === 'draft'
        ? 0.4
        : project.settings.previewQuality === 'high'
          ? 0.85
          : 0.6;

    const renderW = Math.max(320, Math.round(project.width * qualityScale));
    const renderH = Math.max(320, Math.round(project.height * qualityScale));
    if (canvas.width !== renderW || canvas.height !== renderH) {
      canvas.width = renderW;
      canvas.height = renderH;
    }

    let cancelled = false;
    void comp
      .renderProjectFrame(canvas, project, currentTime, {
        selectedObjectId,
        showSelectionBox: !isPlaying,
        burnInCaptions: project.captionStyle.enabled,
        singleSceneId: previewMode === 'scene' ? selectedSceneId : null,
      })
      .then(() => {
        if (cancelled) return;
      })
      .catch((err) => {
        console.error('[ViewportCanvas:renderProjectFrame] Frame render error:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [project, currentTime, selectedObjectId, isPlaying, previewMode, selectedSceneId, orbitActive]);

  if (!project) return null;

  const activeSlice = resolveSceneAtTime(project, currentTime);
  const currentScene =
    previewMode === 'scene'
      ? project.scenes.find((s) => s.id === selectedSceneId) ?? project.scenes[0]
      : activeSlice?.scene ?? project.scenes[0];
  const has3D = currentScene?.engine === 'threejs' || currentScene?.engine === 'mixed';
  const totalDuration = previewMode === 'scene' ? currentScene?.duration ?? project.duration : project.duration;

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!has3D) return;
    orbitDragRef.current.active = true;
    orbitDragRef.current.startX = e.clientX;
    orbitDragRef.current.startY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!orbitDragRef.current.active || !has3D) return;
    const dx = e.clientX - orbitDragRef.current.startX;
    const dy = e.clientY - orbitDragRef.current.startY;
    orbitDragRef.current.startX = e.clientX;
    orbitDragRef.current.startY = e.clientY;
    orbitDragRef.current.yaw += dx * 0.008;
    orbitDragRef.current.pitch = Math.max(-0.9, Math.min(0.9, orbitDragRef.current.pitch + dy * 0.006));
    compositorRef.current?.getThreeRenderer()?.setManualOrbitOffset(
      orbitDragRef.current.yaw,
      orbitDragRef.current.pitch,
      orbitDragRef.current.zoom,
    );
    setOrbitActive((v) => !v);
  };

  const handlePointerUp = () => {
    orbitDragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!has3D) return;
    orbitDragRef.current.zoom = Math.max(-2.2, Math.min(3.5, orbitDragRef.current.zoom + e.deltaY * 0.003));
    compositorRef.current?.getThreeRenderer()?.setManualOrbitOffset(
      orbitDragRef.current.yaw,
      orbitDragRef.current.pitch,
      orbitDragRef.current.zoom,
    );
    setOrbitActive((v) => !v);
  };

  const resetOrbit = () => {
    orbitDragRef.current = { active: false, startX: 0, startY: 0, yaw: 0, pitch: 0, zoom: 0 };
    compositorRef.current?.getThreeRenderer()?.resetManualOrbit();
    setOrbitActive((v) => !v);
  };

  return (
    <section className="h-full w-full flex-1 bg-[#0E1512] flex flex-col min-w-0 min-h-0 overflow-hidden">
      {/* Compact Viewport Header */}
      <div className="min-h-[40px] px-3 border-b border-[#26362E] bg-[#16201B] flex items-center justify-between gap-2 text-[13px] shrink-0">
        <div className="flex items-center gap-2 text-[#9BB0A5] truncate">
          <span className="font-semibold text-[#EEF3EF] truncate">{currentScene?.name ?? 'Viewport'}</span>
          <span className="hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline font-mono">
            {project.width}×{project.height}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {has3D && (
            <button
              type="button"
              onClick={resetOrbit}
              title="Reset 3D camera orbit"
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[13px] text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24] transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
          <div className="flex items-center bg-[#0E1512] rounded-xl p-0.5 border border-[#26362E]">
            <button
              type="button"
              onClick={() => setPreviewMode('full')}
              className={`px-2.5 py-1 rounded-lg text-[13px] font-medium transition ${
                previewMode === 'full' ? 'bg-[#8FBF9F] text-[#0E1512]' : 'text-[#9BB0A5] hover:text-[#EEF3EF]'
              }`}
            >
              Full
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewMode('scene');
                setCurrentTime(0);
              }}
              className={`px-2.5 py-1 rounded-lg text-[13px] font-medium transition ${
                previewMode === 'scene' ? 'bg-[#8FBF9F] text-[#0E1512]' : 'text-[#9BB0A5] hover:text-[#EEF3EF]'
              }`}
            >
              Scene
            </button>
          </div>
        </div>
      </div>

      {/* Centered Aspect-Preserving Canvas Stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-2.5 sm:p-4 overflow-hidden">
        <canvas
          ref={canvasRef}
          data-testid="viewport-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onWheel={handleWheel}
          style={{ aspectRatio: `${project.width} / ${project.height}` }}
          className={`max-w-full max-h-full w-auto h-auto object-contain rounded-xl border border-[#26362E] bg-[#090D0B] shadow-lg ${
            has3D ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
          }`}
        />
      </div>

      {/* Transport Bar */}
      <div className="min-h-[48px] px-3 sm:px-4 border-t border-[#26362E] bg-[#16201B] flex items-center justify-between gap-2 shrink-0">
        <div className="font-mono text-[13px] text-[#EEF3EF] tabular-nums">
          {formatTimecode(currentTime, project.fps)}{' '}
          <span className="hidden sm:inline text-[#9BB0A5]">/ {formatTimecode(totalDuration, project.fps)}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCurrentTime(0)}
            aria-label="Jump to start"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24] transition active:scale-[0.98]"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? 'Pause playback' : 'Play preview'}
            className="min-h-[40px] px-4 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[#0E1512] flex items-center gap-1.5 text-[13px] font-semibold transition active:scale-[0.98]"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => setCurrentTime(totalDuration)}
            aria-label="Jump to end"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24] transition active:scale-[0.98]"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <div className="hidden sm:block text-right text-[13px] text-[#9BB0A5] font-mono tabular-nums min-w-[88px]">
          Frame {Math.round(currentTime * project.fps)}
        </div>
      </div>
    </section>
  );
}
