import { useEffect, useRef } from 'react';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { SceneObject } from '../../../shared/types/project';
import { TimelineToolbar } from './TimelineToolbar';
import { TimelineTrackHeaders } from './TimelineTrackHeaders';

interface DragOperation {
  kind: 'move_obj' | 'resize_obj' | 'move_audio' | 'resize_audio';
  sceneId?: string;
  clipId: string;
  startX: number;
  initialStart: number;
  initialDuration: number;
  maxSceneDuration: number;
}

interface ActiveDrag extends DragOperation {
  pointerId: number;
}

export function TimelinePanel({ mobile = false }: { mobile?: boolean }) {
  const project = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const currentTime = useStudioStore((s) => s.currentTime);
  const timelineZoom = useStudioStore((s) => s.timelineZoom);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const selectedAudioClipId = useStudioStore((s) => s.selectedAudioClipId);

  const setCurrentTime = useStudioStore((s) => s.setCurrentTime);
  const setTimelineZoom = useStudioStore((s) => s.setTimelineZoom);
  const toggleSnapToGrid = useStudioStore((s) => s.toggleSnapToGrid);
  const selectScene = useStudioStore((s) => s.selectScene);
  const selectObject = useStudioStore((s) => s.selectObject);
  const selectAudioClip = useStudioStore((s) => s.selectAudioClip);
  const updateObject = useStudioStore((s) => s.updateObject);
  const upsertAudioClip = useStudioStore((s) => s.upsertAudioClip);
  const updateTrack = useStudioStore((s) => s.updateTrack);
  const reorderTrack = useStudioStore((s) => s.reorderTrack);

  const rulerRef = useRef<HTMLDivElement | null>(null);
  const rulerPointerIdRef = useRef<number | null>(null);
  const dragRef = useRef<ActiveDrag | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      dragCleanupRef.current?.();
    },
    [],
  );

  if (!project) return null;

  const totalDuration = Math.max(10, project.duration);
  const timelineWidthPx = Math.max(760, Math.ceil((totalDuration + 2) * timelineZoom));
  const sortedTracks = [...project.tracks].sort((a, b) => a.order - b.order);

  // Compute global start offset for each scene
  const sceneOffsets: Array<{ id: string; name: string; start: number; duration: number; engine: string }> = [];
  let cursor = 0;
  for (const s of project.scenes) {
    sceneOffsets.push({ id: s.id, name: s.name, start: cursor, duration: s.duration, engine: s.engine });
    cursor += s.duration;
  }

  const snapTime = (val: number) => {
    if (!project.settings.snapToGrid) return Number(val.toFixed(2));
    const step = project.settings.snapInterval || 0.5;
    return Number((Math.round(val / step) * step).toFixed(2));
  };

  const updateRulerTime = (clientX: number) => {
    const rect = rulerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(0, clientX - rect.left);
    const t = Math.min(project.duration, x / timelineZoom);
    setCurrentTime(t);
  };

  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    rulerPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateRulerTime(e.clientX);
  };

  const handleRulerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (rulerPointerIdRef.current === e.pointerId) updateRulerTime(e.clientX);
  };

  const handleRulerPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (rulerPointerIdRef.current !== e.pointerId) return;
    rulerPointerIdRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const beginDrag = (e: React.PointerEvent<HTMLElement>, op: DragOperation) => {
    e.stopPropagation();
    e.preventDefault();
    dragCleanupRef.current?.();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { ...op, pointerId: e.pointerId };

    const onMove = (moveEvent: PointerEvent) => {
      const active = dragRef.current;
      if (!active || active.pointerId !== moveEvent.pointerId) return;
      const deltaSec = (moveEvent.clientX - active.startX) / timelineZoom;

      if (active.kind === 'move_obj' && active.sceneId) {
        const nextStart = snapTime(Math.max(0, Math.min(active.maxSceneDuration - 0.3, active.initialStart + deltaSec)));
        updateObject(active.sceneId, active.clipId, { start: nextStart });
      } else if (active.kind === 'resize_obj' && active.sceneId) {
        const nextDur = snapTime(
          Math.max(0.3, Math.min(active.maxSceneDuration - active.initialStart, active.initialDuration + deltaSec)),
        );
        updateObject(active.sceneId, active.clipId, { duration: nextDur });
      } else if (active.kind === 'move_audio') {
        const clip = useStudioStore.getState().getActiveProject()?.audioClips.find((c) => c.id === active.clipId);
        if (clip) {
          upsertAudioClip({ ...clip, start: snapTime(Math.max(0, active.initialStart + deltaSec)) });
        }
      } else if (active.kind === 'resize_audio') {
        const clip = useStudioStore.getState().getActiveProject()?.audioClips.find((c) => c.id === active.clipId);
        if (clip) {
          upsertAudioClip({ ...clip, duration: snapTime(Math.max(0.5, active.initialDuration + deltaSec)) });
        }
      }
    };

    const cleanup = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      dragCleanupRef.current = null;
    };
    const onUp = (upEvent: PointerEvent) => {
      if (upEvent.pointerId === e.pointerId) cleanup();
    };
    const onCancel = (cancelEvent: PointerEvent) => {
      if (cancelEvent.pointerId === e.pointerId) cleanup();
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  const trackColorClass = (kind: SceneObject['kind']) => {
    switch (kind) {
      case 'model3d':
        return 'bg-[#1d3557] border-[#3b82f6] text-[#dbeafe]';
      case 'text':
        return 'bg-[#2a2442] border-[#8b5cf6] text-[#ede9fe]';
      case 'educational':
      case 'shape':
        return 'bg-[#16343c] border-[#06b6d4] text-[#cffafe]';
      default:
        return 'bg-[#2c2b1f] border-[#d97706] text-[#fef3c7]';
    }
  };

  const ticks: number[] = [];
  const tickStep = timelineZoom >= 60 ? 1 : timelineZoom >= 30 ? 2 : 5;
  for (let sec = 0; sec <= Math.ceil(totalDuration); sec += tickStep) {
    ticks.push(sec);
  }

  return (
    <div
      className={`${mobile ? 'h-full border-t-0' : 'h-[248px] border-t'} bg-[#12151b] border-[#252a36] flex flex-col shrink-0 select-none`}
    >
      <TimelineToolbar
        project={project}
        timelineZoom={timelineZoom}
        onToggleSnap={toggleSnapToGrid}
        onZoomChange={setTimelineZoom}
      />

      {/* Tracks + Scrollable Ruler/Lanes */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <TimelineTrackHeaders tracks={sortedTracks} onReorder={reorderTrack} onUpdate={updateTrack} />

        {/* Scrollable Time Grid */}
        <div className="flex-1 overflow-auto relative">
          <div style={{ width: `${timelineWidthPx}px` }} className="relative min-h-full">
            {/* Scrubbable Time Ruler */}
            <div
              ref={rulerRef}
              onPointerDown={handleRulerPointerDown}
              onPointerMove={handleRulerPointerMove}
              onPointerUp={handleRulerPointerEnd}
              onPointerCancel={handleRulerPointerEnd}
              className="h-7 border-b border-[#222835] bg-[#14171e] relative cursor-ew-resize touch-none"
            >
              {ticks.map((sec) => (
                <div
                  key={sec}
                  style={{ left: `${sec * timelineZoom}px` }}
                  className="absolute top-0 bottom-0 border-l border-[#2a3142] pl-1 text-[10px] font-mono text-[#7c8599] pt-1"
                >
                  {sec}s
                </div>
              ))}
            </div>

            {/* Scene Sequence Strip */}
            <div className="h-8 border-b border-[#1f2430] relative bg-[#101319]">
              {sceneOffsets.map((sc) => {
                const isSelected = sc.id === selectedSceneId;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => selectScene(sc.id, true)}
                    style={{
                      left: `${sc.start * timelineZoom}px`,
                      width: `${Math.max(24, sc.duration * timelineZoom - 2)}px`,
                    }}
                    className={`absolute top-1 bottom-1 rounded px-2 text-left text-[11px] font-medium truncate border transition-colors ${
                      isSelected
                        ? 'bg-[#22304a] border-[#3b82f6] text-white'
                        : 'bg-[#1a1f2b] border-[#2c3446] text-[#b4bdd0] hover:border-[#414c66]'
                    }`}
                  >
                    {sc.name}
                  </button>
                );
              })}
            </div>

            {/* Individual Track Lanes */}
            {sortedTracks.map((track) => {
              const isAudioTrack = track.type === 'audio' || track.type === 'narration';

              return (
                <div
                  key={track.id}
                  className={`h-9 border-b border-[#1e232e] relative ${
                    track.hidden ? 'opacity-40' : ''
                  }`}
                >
                  {!isAudioTrack &&
                    project.scenes.map((scene) => {
                      const offset = sceneOffsets.find((o) => o.id === scene.id)?.start ?? 0;
                      const objs = scene.objects.filter((o) => o.trackId === track.id);
                      return objs.map((obj) => {
                        const isSelected = selectedObjectId === obj.id;
                        const leftPx = (offset + obj.start) * timelineZoom;
                        const widthPx = Math.max(22, obj.duration * timelineZoom);

                        return (
                          <div
                            key={obj.id}
                            onPointerDown={(e) => {
                              selectScene(scene.id, false);
                              selectObject(obj.id);
                              if (!track.locked && !obj.locked) {
                                beginDrag(e, {
                                  kind: 'move_obj',
                                  sceneId: scene.id,
                                  clipId: obj.id,
                                  startX: e.clientX,
                                  initialStart: obj.start,
                                  initialDuration: obj.duration,
                                  maxSceneDuration: scene.duration,
                                });
                              }
                            }}
                            style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
                            className={`absolute top-1 bottom-1 rounded border px-1.5 flex items-center justify-between overflow-hidden cursor-grab active:cursor-grabbing touch-none ${trackColorClass(
                              obj.kind,
                            )} ${isSelected ? 'ring-1 ring-white' : ''}`}
                          >
                            <span className="text-[10px] font-medium truncate">{obj.name}</span>

                            {/* Keyframe diamonds rendered at real local timestamps */}
                            {obj.keyframes.map((kf) => (
                              <span
                                key={kf.id}
                                title={`${kf.property} = ${kf.value} @ ${kf.time}s`}
                                style={{ left: `${Math.min(widthPx - 8, Math.max(4, kf.time * timelineZoom))}px` }}
                                className="absolute bottom-0.5 text-[9px] text-[#fbbf24] pointer-events-none"
                              >
                                ◆
                              </span>
                            ))}

                            {/* Resize right handle */}
                            {!track.locked && !obj.locked && (
                              <div
                                onPointerDown={(e) =>
                                  beginDrag(e, {
                                    kind: 'resize_obj',
                                    sceneId: scene.id,
                                    clipId: obj.id,
                                    startX: e.clientX,
                                    initialStart: obj.start,
                                    initialDuration: obj.duration,
                                    maxSceneDuration: scene.duration,
                                  })
                                }
                                title="Drag to resize clip duration"
                                className="w-2 h-full cursor-ew-resize hover:bg-white/30 shrink-0 -mr-1 touch-none"
                              />
                            )}
                          </div>
                        );
                      });
                    })}

                  {isAudioTrack &&
                    project.audioClips
                      .filter((c) =>
                        track.type === 'narration' ? c.trackType === 'narration' : c.trackType !== 'narration',
                      )
                      .map((clip) => {
                        const isSelected = selectedAudioClipId === clip.id;
                        const leftPx = clip.start * timelineZoom;
                        const widthPx = Math.max(30, clip.duration * timelineZoom);

                        return (
                          <div
                            key={clip.id}
                            onPointerDown={(e) => {
                              selectAudioClip(clip.id);
                              if (!track.locked) {
                                beginDrag(e, {
                                  kind: 'move_audio',
                                  clipId: clip.id,
                                  startX: e.clientX,
                                  initialStart: clip.start,
                                  initialDuration: clip.duration,
                                  maxSceneDuration: totalDuration,
                                });
                              }
                            }}
                            style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
                            className={`absolute top-1 bottom-1 rounded border px-1.5 flex items-center justify-between overflow-hidden cursor-grab touch-none bg-[#153129] border-[#10b981] text-[#d1fae5] ${
                              isSelected ? 'ring-1 ring-white' : ''
                            }`}
                          >
                            {/* Real Audio Waveform Bars */}
                            <div className="absolute inset-0 flex items-center gap-[1px] px-1 opacity-45 pointer-events-none">
                              {clip.waveformPeaks.slice(0, 64).map((peak, idx) => (
                                <div
                                  key={idx}
                                  style={{ height: `${Math.max(12, Math.round(peak * 90))}%` }}
                                  className="flex-1 bg-[#34d399] rounded-xs"
                                />
                              ))}
                            </div>
                            <span className="relative z-10 text-[10px] font-medium truncate drop-shadow">
                              {clip.name}
                            </span>
                            {!track.locked && (
                              <div
                                onPointerDown={(e) =>
                                  beginDrag(e, {
                                    kind: 'resize_audio',
                                    clipId: clip.id,
                                    startX: e.clientX,
                                    initialStart: clip.start,
                                    initialDuration: clip.duration,
                                    maxSceneDuration: totalDuration,
                                  })
                                }
                                className="relative z-10 w-2 h-full cursor-ew-resize hover:bg-white/30 shrink-0 -mr-1 touch-none"
                              />
                            )}
                          </div>
                        );
                      })}
                </div>
              );
            })}

            {/* Playhead Line */}
            <div
              style={{ left: `${currentTime * timelineZoom}px` }}
              className="absolute top-0 bottom-0 w-px bg-[#ef4444] pointer-events-none z-20"
            >
              <div className="w-2.5 h-2.5 -ml-[4.5px] bg-[#ef4444] rotate-45 -mt-1" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
