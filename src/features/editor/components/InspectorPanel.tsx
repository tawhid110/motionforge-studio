import { Copy, KeyRound, Trash2 } from 'lucide-react';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { EasingType, KeyframeProperty, MotionPreset } from '../../../shared/types/project';
import { AudioClipInspector } from './AudioClipInspector';
import { InspectorObjectContent } from './InspectorObjectContent';
import { ObjectKeyframeList } from './ObjectKeyframeList';
import { SceneSettingsPanel } from './SceneSettingsPanel';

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
      className={`${mobile ? 'w-full h-full' : 'w-[304px]'} bg-[#16201B] border-l border-[#26362E] overflow-y-auto p-4 space-y-4 shrink-0`}
    >
      {selectedAudio && (
        <AudioClipInspector audioClip={selectedAudio} onUpdate={upsertAudioClip} onDelete={deleteAudioClip} />
      )}

      {selectedObj && (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#26362E] pb-2.5">
            <h2 className="text-[13px] font-semibold text-[#EEF3EF] truncate pr-2">{selectedObj.name}</h2>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => duplicateObject(scene.id, selectedObj.id)}
                aria-label="Duplicate object"
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24] transition"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => deleteObject(scene.id, selectedObj.id)}
                aria-label="Delete object"
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#9BB0A5] hover:text-[#D97777] hover:bg-[#251717] transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <InspectorObjectContent sceneId={scene.id} object={selectedObj} />

          {/* Transform Controls */}
          <div className="space-y-3 pt-2 border-t border-[#26362E]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#EEF3EF]">
                Transform {selectedObj.kind === 'model3d' ? '(3D)' : '(%)'}
              </span>
              <button
                type="button"
                onClick={() => recordObjectKeyframe('opacity', selectedObj.opacity)}
                title="Add opacity keyframe at current playhead"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1E2B24] hover:bg-[#26362E] border border-[#26362E] text-[13px] text-[#C4B68C] transition"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Keyframe
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['x', 'y', 'z'] as const).map((axis) => (
                <label key={axis} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-[#9BB0A5] uppercase">{axis}</span>
                    <button
                      type="button"
                      onClick={() => recordObjectKeyframe(axis, selectedObj[axis])}
                      title={`Keyframe ${axis.toUpperCase()}`}
                      className="text-[13px] text-[#C4B68C] hover:text-[#EEF3EF]"
                    >
                      ◆
                    </button>
                  </div>
                  <input
                    type="number"
                    step={selectedObj.kind === 'model3d' ? 0.1 : 1}
                    value={selectedObj[axis]}
                    onChange={(e) => updateObject(scene.id, selectedObj.id, { [axis]: Number(e.target.value) || 0 })}
                    className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2 font-mono text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['rotationX', 'Rot X'],
                  ['rotationY', 'Rot Y'],
                  ['rotationZ', 'Rot Z'],
                ] as const
              ).map(([prop, label]) => (
                <label key={prop} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-[#9BB0A5]">{label}</span>
                    <button
                      type="button"
                      onClick={() => recordObjectKeyframe(prop, selectedObj[prop])}
                      title={`Keyframe ${label}`}
                      className="text-[13px] text-[#C4B68C] hover:text-[#EEF3EF]"
                    >
                      ◆
                    </button>
                  </div>
                  <input
                    type="number"
                    step={5}
                    value={selectedObj[prop]}
                    onChange={(e) => updateObject(scene.id, selectedObj.id, { [prop]: Number(e.target.value) || 0 })}
                    className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2 font-mono text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-[#9BB0A5]">Scale</span>
                  <button
                    type="button"
                    onClick={() => recordObjectKeyframe('scale', selectedObj.scaleX)}
                    className="text-[13px] text-[#C4B68C] hover:text-[#EEF3EF]"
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
                  className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 font-mono text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[13px] text-[#9BB0A5]">Color</span>
                <div className="flex items-center gap-2 min-h-[38px]">
                  <input
                    type="color"
                    value={selectedObj.color}
                    onChange={(e) => updateObject(scene.id, selectedObj.id, { color: e.target.value })}
                    className="h-8 w-10 bg-transparent border border-[#26362E] rounded-lg cursor-pointer"
                  />
                  <span className="font-mono text-[13px] text-[#9BB0A5]">{selectedObj.color}</span>
                </div>
              </label>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-[13px] text-[#9BB0A5]">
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
                className="w-full accent-[#8FBF9F]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[13px] text-[#9BB0A5]">Start (s)</span>
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  max={scene.duration}
                  value={selectedObj.start}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { start: Number(e.target.value) || 0 })}
                  className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 font-mono text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[13px] text-[#9BB0A5]">Duration (s)</span>
                <input
                  type="number"
                  step={0.1}
                  min={0.2}
                  max={scene.duration}
                  value={selectedObj.duration}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { duration: Number(e.target.value) || 1 })}
                  className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 font-mono text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[13px] text-[#9BB0A5]">Motion Preset</span>
              <select
                value={selectedObj.motionPreset}
                onChange={(e) => updateObject(scene.id, selectedObj.id, { motionPreset: e.target.value as MotionPreset })}
                className="w-full min-h-[40px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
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

          {selectedObj.kind === 'model3d' && (
            <div className="space-y-2.5 pt-3 border-t border-[#26362E]">
              <h3 className="text-[13px] font-semibold text-[#EEF3EF]">3D Material &amp; Motion</h3>
              <label className="block space-y-1">
                <div className="flex justify-between text-[13px] text-[#9BB0A5]">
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
                  className="w-full accent-[#8FBF9F]"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-[13px] text-[#9BB0A5]">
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
                  className="w-full accent-[#8FBF9F]"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-[13px] text-[#9BB0A5]">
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
                  className="w-full accent-[#8FBF9F]"
                />
              </label>
              <label className="flex items-center gap-2 text-[13px] text-[#EEF3EF]">
                <input
                  type="checkbox"
                  checked={Boolean(selectedObj.wireframe)}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { wireframe: e.target.checked })}
                  className="accent-[#8FBF9F]"
                />
                Wireframe Overlay
              </label>
            </div>
          )}

          <ObjectKeyframeList sceneId={scene.id} objectId={selectedObj.id} keyframes={selectedObj.keyframes} />
        </div>
      )}

      <SceneSettingsPanel project={project} scene={scene} />
    </aside>
  );
}
