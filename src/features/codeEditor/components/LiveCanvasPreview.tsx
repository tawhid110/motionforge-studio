import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatTimecode } from '../../../shared/animation/interpolation';
import { ProjectCompositor } from '../../../shared/rendering/compositor';
import type { Project } from '../../../shared/types/project';

interface LiveCanvasPreviewProps {
  project: Project;
}

export function LiveCanvasPreview({ project }: LiveCanvasPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const compositorRef = useRef<ProjectCompositor | null>(null);
  const renderingRef = useRef(false);

  const [timeSec, setTimeSec] = useState(0.8);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setTimeSec((prev) => Math.min(prev, Math.max(0, project.duration - 0.05)));
  }, [project.duration]);

  useEffect(() => {
    const comp = new ProjectCompositor();
    compositorRef.current = comp;
    return () => {
      comp.dispose();
      compositorRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      setTimeSec((prev) => {
        const next = prev + dt;
        return next >= project.duration ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, project.duration]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const comp = compositorRef.current;
    if (!canvas || !comp) return;

    const maxEdge = 540;
    const scale = Math.min(1, maxEdge / Math.max(project.width, project.height));
    const targetW = Math.max(160, Math.round(project.width * scale));
    const targetH = Math.max(160, Math.round(project.height * scale));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    let cancelled = false;
    const draw = async () => {
      if (renderingRef.current) return;
      renderingRef.current = true;
      try {
        await comp.renderProjectFrame(canvas, project, timeSec, {
          burnInCaptions: project.captionStyle.enabled,
          showSelectionBox: false,
        });
      } catch (err) {
        console.error('[codeEditor:LiveCanvasPreview] Frame render failed:', err);
      } finally {
        renderingRef.current = false;
        if (!cancelled) {
          // Render completed cleanly
        }
      }
    };
    void draw();

    return () => {
      cancelled = true;
    };
  }, [project, timeSec]);

  const jumpToScene = (sceneIdx: number) => {
    let offset = 0;
    for (let i = 0; i < sceneIdx; i++) {
      offset += project.scenes[i]?.duration ?? 0;
    }
    const target = project.scenes[sceneIdx];
    const nudge = target ? Math.min(0.8, target.duration * 0.25) : 0;
    setTimeSec(Number((offset + nudge).toFixed(2)));
  };

  return (
    <div
      data-testid="code-live-preview"
      className="rounded-xl bg-[#16201B] border border-[#26362E] overflow-hidden"
    >
      <div className="px-4 py-2.5 border-b border-[#26362E] flex items-center justify-between text-[13px]">
        <span className="font-semibold text-[#EEF3EF]">Live Preview</span>
        <span className="font-mono text-[13px] text-[#9BB0A5] tabular-nums">
          {formatTimecode(timeSec, project.fps)} / {formatTimecode(project.duration, project.fps)}
        </span>
      </div>

      <div className="bg-[#090D0B] p-3 flex items-center justify-center min-h-[220px] max-h-[300px]">
        <canvas
          ref={canvasRef}
          data-testid="code-live-preview-canvas"
          className="max-h-[270px] max-w-full rounded-xl border border-[#26362E] shadow-md object-contain"
          style={{ aspectRatio: `${project.width} / ${project.height}` }}
        />
      </div>

      <div className="px-4 py-3 border-t border-[#26362E] bg-[#0E1512] space-y-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause live preview' : 'Play live preview'}
            className="min-h-[40px] flex items-center gap-1.5 px-3.5 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[#0E1512] text-[13px] font-semibold shrink-0 transition active:scale-[0.98]"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setTimeSec(0);
            }}
            aria-label="Reset live preview to start"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center bg-[#16201B] hover:bg-[#1E2B24] border border-[#26362E] text-[#9BB0A5] hover:text-[#EEF3EF] shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <input
            type="range"
            min={0}
            max={Math.max(0.1, project.duration)}
            step={0.05}
            value={Math.min(timeSec, project.duration)}
            onChange={(e) => {
              setPlaying(false);
              setTimeSec(Number(e.target.value));
            }}
            aria-label="Scrub live preview timeline"
            className="flex-1 accent-[#8FBF9F]"
          />
        </div>

        {project.scenes.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {project.scenes.map((sc, idx) => (
              <button
                key={sc.id + idx}
                type="button"
                onClick={() => jumpToScene(idx)}
                className="px-2.5 py-1 rounded-lg bg-[#16201B] hover:bg-[#1E2B24] border border-[#26362E] text-[12px] font-mono text-[#EEF3EF] transition"
              >
                {idx + 1}. {sc.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
