import { Copy, KeyRound, Trash2 } from 'lucide-react';
import { AudioClipInspector } from './AudioClipInspector';
import { InspectorObjectContent } from './InspectorObjectContent';
import { ObjectKeyframeList } from './ObjectKeyframeList';
import { SceneSettingsPanel } from './SceneSettingsPanel';
import { useStudioStore } from '../../../shared/store/studioStore';
import type {
  EasingType,
  KeyframeProperty,
  MotionPreset,
} from '../../../shared/types/project';

export function InspectorPanel({ mobile = false }: { mobile?: boolean }) {
  const project = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const selectedAudioClipId = useStudioStore((s) => s.selectedAudioClipId);
  const currentTime = useStudioStore((s) => s.currentTime);

  const updateObject = useStudioStore((s) => s.updateObject);
  const deleteObject = useStudioStore((s) => s.deleteObject);
  const duplicateObject = useStudioStore((s) => s.duplicateObject);
  const addKeyframe = useStudioStore((s) => s.addKeyframe);
  const upsertAudioClip = useStudioStore((s) => s.upsertAudioClip);
  const deleteAudioClip = useStudioStore((s) => s.deleteAudioClip);

  if (!project) return null;

  const scene = project.scenes.find((s) => s.id === selectedSceneId) ?? project.scenes[0];
  if (!scene) return null;

  const selectedObj = scene.objects.find((o) => o.id === selectedObjectId) ?? null;
  const selectedAudio = project.audioClips.find((c) => c.id === selectedAudioClipId) ?? null;

  let sceneStartGlobal = 0;
  for (const s of project.scenes) {
    if (s.id === scene.id) break;
    sceneStartGlobal += s.duration;
  }
  const sceneLocalTime = Math.max(0, Math.min(scene.duration, currentTime - sceneStartGlobal));

  const recordObjectKeyframe = (property: KeyframeProperty, value: number, easing: EasingType = 'ease_in_out') => {
    if (!selectedObj) return;
    const clipTime = Number(Math.max(0, sceneLocalTime - selectedObj.start).toFixed(2));
    addKeyframe(scene.id, selectedObj.id, { time: clipTime, property, value, easing });
  };

  return (
    <aside
      className={`${mobile ? 'w-full' : 'w-[296px]'} bg-[#14171d] border-l border-[#252a36] overflow-y-auto p-3 space-y-4 shrink-0`}
    >
      {/* Audio Clip Inspector */}
      {selectedAudio && (
        <AudioClipInspector audioClip={selectedAudio} onUpdate={upsertAudioClip} onDelete={deleteAudioClip} />
      )}

      {/* Selected Layer / Object Inspector */}
      {selectedObj && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-[#252b38] pb-2">
            <h2 className="text-xs font-semibold text-[#f1f5f9] truncate pr-2">{selectedObj.name}</h2>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => duplicateObject(scene.id, selectedObj.id)}
                aria-label="Duplicate object"
                className="p-1 rounded text-[#8b93a5] hover:text-white hover:bg-[#1e2430]"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteObject(scene.id, selectedObj.id)}
                aria-label="Delete object"
                className="p-1 rounded text-[#8b93a5] hover:text-red-400 hover:bg-[#1e2430]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <InspectorObjectContent sceneId={scene.id} object={selectedObj} />

          {/* Transform Controls (Position, Rotation, Scale, Opacity) */}
          <div className="space-y-2 pt-1 border-t border-[#222836]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#cbd5e1]">
                Transform {selectedObj.kind === 'model3d' ? '(3D World Units)' : '(% Canvas)'}
              </span>
              <button
                type="button"
                onClick={() => recordObjectKeyframe('opacity', selectedObj.opacity)}
                title="Add opacity keyframe at current playhead"
                className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#232a3a] hover:bg-[#2f3950] text-[10px] text-[#fbbf24]"
              >
                <KeyRound className="w-3 h-3" />
                Keyframe
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(['x', 'y', 'z'] as const).map((axis) => (
                <label key={axis} className="space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-[#8b93a5] uppercase">Pos {axis}</span>
                    <button
                      type="button"
                      onClick={() => recordObjectKeyframe(axis, selectedObj[axis])}
                      title={`Keyframe ${axis.toUpperCase()}`}
                      className="text-[10px] text-[#d97706] hover:text-[#fbbf24]"
                    >
                      ◆
                    </button>
                  </div>
                  <input
                    type="number"
                    step={selectedObj.kind === 'model3d' ? 0.1 : 1}
                    value={selectedObj[axis]}
                    onChange={(e) => updateObject(scene.id, selectedObj.id, { [axis]: Number(e.target.value) || 0 })}
                    className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-1 font-mono text-xs"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['rotationX', 'Rot X'],
                  ['rotationY', 'Rot Y'],
                  ['rotationZ', 'Rot Z'],
                ] as const
              ).map(([prop, label]) => (
                <label key={prop} className="space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-[#8b93a5]">{label}</span>
                    <button
                      type="button"
                      onClick={() => recordObjectKeyframe(prop, selectedObj[prop])}
                      title={`Keyframe ${label}`}
                      className="text-[10px] text-[#d97706] hover:text-[#fbbf24]"
                    >
                      ◆
                    </button>
                  </div>
                  <input
                    type="number"
                    step={5}
                    value={selectedObj[prop]}
                    onChange={(e) => updateObject(scene.id, selectedObj.id, { [prop]: Number(e.target.value) || 0 })}
                    className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-1 font-mono text-xs"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#8b93a5]">Scale</span>
                  <button
                    type="button"
                    onClick={() => recordObjectKeyframe('scale', selectedObj.scaleX)}
                    className="text-[10px] text-[#d97706] hover:text-[#fbbf24]"
                  >
                    ◆
                  </button>
                </div>
                <input
                  type="number"
                  step={0.05}
                  min={0.1}
                  max={5}
                  value={selectedObj.scaleX}
                  onChange={(e) => {
                    const s = Math.max(0.1, Number(e.target.value) || 1);
                    updateObject(scene.id, selectedObj.id, { scaleX: s, scaleY: s, scaleZ: s });
                  }}
                  className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
                />
              </label>

              <label className="space-y-0.5">
                <span className="text-[11px] text-[#8b93a5]">Color</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={selectedObj.color}
                    onChange={(e) => updateObject(scene.id, selectedObj.id, { color: e.target.value })}
                    className="h-7 w-9 bg-transparent border border-[#2a3140] rounded cursor-pointer"
                  />
                  <span className="font-mono text-[11px] text-[#9aa3b5]">{selectedObj.color}</span>
                </div>
              </label>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-[#8b93a5]">
                <span>Opacity</span>
                <span className="font-mono">{Math.round(selectedObj.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={selectedObj.opacity}
                onChange={(e) => updateObject(scene.id, selectedObj.id, { opacity: Number(e.target.value) })}
                className="w-full accent-[#3b82f6]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[11px] text-[#8b93a5]">Start (s)</span>
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  max={scene.duration}
                  value={selectedObj.start}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { start: Number(e.target.value) || 0 })}
                  className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] text-[#8b93a5]">Duration (s)</span>
                <input
                  type="number"
                  step={0.1}
                  min={0.2}
                  max={scene.duration}
                  value={selectedObj.duration}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { duration: Number(e.target.value) || 1 })}
                  className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-[#8b93a5]">Motion Animation Preset</span>
              <select
                value={selectedObj.motionPreset}
                onChange={(e) => updateObject(scene.id, selectedObj.id, { motionPreset: e.target.value as MotionPreset })}
                className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 text-xs"
              >
                <option value="none">None</option>
                <option value="fade">Fade In/Out</option>
                <option value="slide">Slide</option>
                <option value="zoom">Zoom</option>
                <option value="scale">Subtle Pulse</option>
                <option value="spring">Spring</option>
                <option value="bounce">Bounce</option>
                <option value="pan">Slow Pan</option>
                <option value="rotate">Continuous Rotate</option>
                <option value="path_animation">Orbital Path</option>
              </select>
            </label>
          </div>

          {/* 3D Material & Auto-Rotate Controls */}
          {selectedObj.kind === 'model3d' && (
            <div className="space-y-2 pt-2 border-t border-[#222836]">
              <h3 className="text-[11px] font-semibold text-[#cbd5e1]">3D Material &amp; Motion</h3>
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] text-[#8b93a5]">
                  <span>Roughness</span>
                  <span className="font-mono">{selectedObj.roughness.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={selectedObj.roughness}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { roughness: Number(e.target.value) })}
                  className="w-full accent-[#3b82f6]"
                />
              </label>
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] text-[#8b93a5]">
                  <span>Metalness</span>
                  <span className="font-mono">{selectedObj.metalness.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={selectedObj.metalness}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { metalness: Number(e.target.value) })}
                  className="w-full accent-[#3b82f6]"
                />
              </label>
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] text-[#8b93a5]">
                  <span>Auto-Rotate (°/sec)</span>
                  <span className="font-mono">{selectedObj.autoRotateSpeed}°</span>
                </div>
                <input
                  type="range"
                  min={-90}
                  max={90}
                  step={2}
                  value={selectedObj.autoRotateSpeed}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { autoRotateSpeed: Number(e.target.value) })}
                  className="w-full accent-[#3b82f6]"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-[#cbd5e1]">
                <input
                  type="checkbox"
                  checked={Boolean(selectedObj.wireframe)}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { wireframe: e.target.checked })}
                />
                Wireframe Overlay
              </label>
            </div>
          )}

          <ObjectKeyframeList
            sceneId={scene.id}
            objectId={selectedObj.id}
            keyframes={selectedObj.keyframes}
          />
        </div>
      )}

      <SceneSettingsPanel project={project} scene={scene} />
    </aside>
  );
}
