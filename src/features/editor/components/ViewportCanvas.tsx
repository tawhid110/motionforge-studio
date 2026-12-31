import {
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from 'lucide-react';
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
  const orbitDragRef = useRef<{ active: boolean; startX: number; startY: number; yaw: number; pitch: number; zoom: number }>({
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

  // Playback loop (respects software WebGL pacing so CPU never saturates)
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

  // Deterministic frame rendering on demand whenever project, time, or selection changes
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
    <section className="flex-1 bg-[#0b0d11] flex flex-col min-w-0 min-h-0 overflow-hidden">
      {/* Compact Viewport Header */}
      <div className="h-9 px-3 border-b border-[#202531] bg-[#11141a] flex items-center justify-between text-xs shrink-0">
        <div className="flex items-center gap-2 text-[#9aa3b5] truncate">
          <span className="font-medium text-[#e6e9f0] truncate">{currentScene?.name ?? 'Viewport'}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{project.width}×{project.height}</span>
          <span aria-hidden="true">·</span>
          <span>{has3D ? '3D + 2D Hybrid (Drag to orbit)' : '2D Motion Canvas'}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {has3D && (
            <button
              type="button"
              onClick={resetOrbit}
              title="Reset 3D camera orbit"
              className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-[#9aa3b5] hover:text-white hover:bg-[#1e232e] transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Reset View
            </button>
          )}
          <div className="flex items-center bg-[#181c25] rounded p-0.5 border border-[#252b38]">
            <button
              type="button"
              onClick={() => setPreviewMode('full')}
              className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                previewMode === 'full' ? 'bg-[#2a3346] text-white font-medium' : 'text-[#8b93a5] hover:text-white'
              }`}
            >
              Full Video
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewMode('scene');
                setCurrentTime(0);
              }}
              className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                previewMode === 'scene' ? 'bg-[#2a3346] text-white font-medium' : 'text-[#8b93a5] hover:text-white'
              }`}
            >
              Active Scene
            </button>
          </div>
        </div>
      </div>

      {/* Centered Aspect-Preserving Canvas Stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden">
        <div
          className="relative flex items-center justify-center max-w-full max-h-full"
          style={{
            aspectRatio: `${project.width} / ${project.height}`,
            height: project.height >= project.width ? '100%' : 'auto',
            width: project.width > project.height ? '100%' : 'auto',
          }}
        >
          <canvas
            ref={canvasRef}
            data-testid="viewport-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onWheel={handleWheel}
            className={`max-w-full max-h-full w-full h-full object-contain rounded border border-[#272e3d] bg-[#090b10] shadow-lg ${
              has3D ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
            }`}
          />
        </div>
      </div>

      {/* Transport Bar */}
      <div className="h-10 px-4 border-t border-[#202531] bg-[#11141a] flex items-center justify-between gap-4 shrink-0">
        <div className="font-mono text-xs text-[#e6e9f0] tabular-nums w-36">
          {formatTimecode(currentTime, project.fps)}{' '}
          <span className="text-[#64748b]">/ {formatTimecode(totalDuration, project.fps)}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCurrentTime(0)}
            aria-label="Jump to start"
            className="p-1.5 rounded text-[#9aa3b5] hover:text-white hover:bg-[#1e2430] transition-colors"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? 'Pause playback' : 'Play preview'}
            className="px-3 py-1.5 rounded bg-[#3b82f6] hover:bg-[#2563eb] text-white flex items-center gap-1.5 text-xs font-semibold transition-colors"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => setCurrentTime(totalDuration)}
            aria-label="Jump to end"
            className="p-1.5 rounded text-[#9aa3b5] hover:text-white hover:bg-[#1e2430] transition-colors"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <div className="w-36 text-right text-[11px] text-[#8b93a5] font-mono tabular-nums">
          Frame {Math.round(currentTime * project.fps)}
        </div>
      </div>
    </section>
  );
}
