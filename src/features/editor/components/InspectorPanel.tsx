import { Copy, KeyRound, Plus, Trash2 } from 'lucide-react';
import { VISUAL_STYLE_PRESETS } from '../../../shared/presets/stylePresets';
import { useStudioStore } from '../../../shared/store/studioStore';
import type {
  EasingType,
  KeyframeProperty,
  Light3DConfig,
  MotionPreset,
  SceneEngine,
  StylePresetId,
  TextAnimationPreset,
  TransitionType,
} from '../../../shared/types/project';

export function InspectorPanel({ mobile = false }: { mobile?: boolean }) {
  const project = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const selectedAudioClipId = useStudioStore((s) => s.selectedAudioClipId);
  const currentTime = useStudioStore((s) => s.currentTime);

  const updateScene = useStudioStore((s) => s.updateScene);
  const updateCamera = useStudioStore((s) => s.updateCamera);
  const updateLights = useStudioStore((s) => s.updateLights);
  const updateObject = useStudioStore((s) => s.updateObject);
  const deleteObject = useStudioStore((s) => s.deleteObject);
  const duplicateObject = useStudioStore((s) => s.duplicateObject);
  const addKeyframe = useStudioStore((s) => s.addKeyframe);
  const removeKeyframe = useStudioStore((s) => s.removeKeyframe);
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

  const applyPresetToScene = (presetId: StylePresetId) => {
    const preset = VISUAL_STYLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    updateScene(scene.id, {
      stylePresetId: presetId,
      backgroundColor: preset.backgroundColor,
      backgroundGradientTo: preset.backgroundGradientTo,
      transitionIn: { ...scene.transitionIn, type: preset.defaultTransition },
    });
  };

  return (
    <aside
      className={`${mobile ? 'w-full' : 'w-[296px]'} bg-[#14171d] border-l border-[#252a36] overflow-y-auto p-3 space-y-4 shrink-0`}
    >
      {/* Audio Clip Inspector */}
      {selectedAudio && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-[#252b38] pb-2">
            <h2 className="text-xs font-semibold text-[#f1f5f9]">Audio Clip Properties</h2>
            <button
              type="button"
              onClick={() => deleteAudioClip(selectedAudio.id)}
              aria-label="Delete audio clip"
              className="p-1 rounded text-[#8b93a5] hover:text-red-400 hover:bg-[#1e2430]"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="text-xs text-[#cbd5e1] truncate">{selectedAudio.name}</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="space-y-1">
              <span className="text-[11px] text-[#8b93a5]">Start (s)</span>
              <input
                type="number"
                step={0.1}
                min={0}
                value={selectedAudio.start}
                onChange={(e) => upsertAudioClip({ ...selectedAudio, start: Math.max(0, Number(e.target.value) || 0) })}
                className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#8b93a5]">Duration (s)</span>
              <input
                type="number"
                step={0.1}
                min={0.5}
                value={selectedAudio.duration}
                onChange={(e) => upsertAudioClip({ ...selectedAudio, duration: Math.max(0.5, Number(e.target.value) || 1) })}
                className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#8b93a5]">Fade In (s)</span>
              <input
                type="number"
                step={0.1}
                min={0}
                value={selectedAudio.fadeIn}
                onChange={(e) => upsertAudioClip({ ...selectedAudio, fadeIn: Math.max(0, Number(e.target.value) || 0) })}
                className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#8b93a5]">Fade Out (s)</span>
              <input
                type="number"
                step={0.1}
                min={0}
                value={selectedAudio.fadeOut}
                onChange={(e) => upsertAudioClip({ ...selectedAudio, fadeOut: Math.max(0, Number(e.target.value) || 0) })}
                className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs">
            <div className="flex justify-between text-[11px] text-[#8b93a5]">
              <span>Volume</span>
              <span className="font-mono">{Math.round(selectedAudio.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.05}
              value={selectedAudio.volume}
              onChange={(e) => upsertAudioClip({ ...selectedAudio, volume: Number(e.target.value) })}
              className="w-full accent-[#3b82f6]"
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-[#cbd5e1]">
            <input
              type="checkbox"
              checked={selectedAudio.muted}
              onChange={(e) => upsertAudioClip({ ...selectedAudio, muted: e.target.checked })}
            />
            Mute Clip
          </label>
        </div>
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

          {/* Text-Specific Controls */}
          {selectedObj.kind === 'text' && (
            <div className="space-y-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-[#8b93a5]">Text Content</span>
                <textarea
                  rows={2}
                  value={selectedObj.text}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { text: e.target.value })}
                  className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 text-xs text-[#f1f5f9] focus:outline-none focus:border-[#3b82f6]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#8b93a5]">Text Animation</span>
                  <select
                    value={selectedObj.textAnimation}
                    onChange={(e) =>
                      updateObject(scene.id, selectedObj.id, {
                        textAnimation: e.target.value as TextAnimationPreset,
                      })
                    }
                    className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-1 text-xs"
                  >
                    <option value="fade_in">Fade In</option>
                    <option value="typewriter">Typewriter</option>
                    <option value="word_reveal">Word Reveal</option>
                    <option value="letter_reveal">Letter Reveal</option>
                    <option value="pop_up">Pop Up</option>
                    <option value="floating">Floating</option>
                    <option value="tracking">Tracking</option>
                    <option value="highlight">Highlight Keywords</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#8b93a5]">Font Size</span>
                  <input
                    type="number"
                    min={16}
                    max={160}
                    value={selectedObj.fontSize}
                    onChange={(e) => updateObject(scene.id, selectedObj.id, { fontSize: Number(e.target.value) || 48 })}
                    className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Educational-Specific Controls */}
          {selectedObj.kind === 'educational' && (
            <div className="space-y-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-[#8b93a5]">Title</span>
                <input
                  value={selectedObj.title}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { title: e.target.value })}
                  className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-[#8b93a5]">Subtitle</span>
                <input
                  value={selectedObj.subtitle ?? ''}
                  onChange={(e) => updateObject(scene.id, selectedObj.id, { subtitle: e.target.value })}
                  className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 text-xs"
                />
              </label>
            </div>
          )}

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

          {/* Active Keyframes List */}
          {selectedObj.keyframes.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-[#222836]">
              <h3 className="text-[11px] font-semibold text-[#fbbf24]">
                Keyframes ({selectedObj.keyframes.length})
              </h3>
              {selectedObj.keyframes.map((kf) => (
                <div
                  key={kf.id}
                  className="flex items-center justify-between text-[11px] bg-[#181c24] px-2 py-1 rounded border border-[#252b38]"
                >
                  <span className="font-mono text-[#e6e9f0]">
                    {kf.property} = {kf.value} @ {kf.time}s
                  </span>
                  <button
                    type="button"
                    onClick={() => removeKeyframe(scene.id, selectedObj.id, kf.id)}
                    aria-label={`Delete keyframe ${kf.property}`}
                    className="text-[#8b93a5] hover:text-red-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Scene Settings, Camera & Lighting */}
      <div className="space-y-3 pt-2 border-t border-[#252b38]">
        <h2 className="text-xs font-semibold text-[#f1f5f9]">Scene Configuration</h2>

        <label className="block space-y-1">
          <span className="text-[11px] text-[#8b93a5]">Scene Name</span>
          <input
            value={scene.name}
            onChange={(e) => updateScene(scene.id, { name: e.target.value })}
            className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 text-xs"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-[#8b93a5]">Duration (s)</span>
            <input
              type="number"
              min={1}
              max={120}
              step={0.5}
              value={scene.duration}
              onChange={(e) => updateScene(scene.id, { duration: Number(e.target.value) || 4 })}
              className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-[#8b93a5]">Render Engine</span>
            <select
              value={scene.engine}
              onChange={(e) => updateScene(scene.id, { engine: e.target.value as SceneEngine })}
              className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-1 text-xs"
            >
              <option value="2d">2D Motion</option>
              <option value="threejs">Three.js 3D</option>
              <option value="mixed">Mixed 2D + 3D</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-[#8b93a5]">Transition In</span>
            <select
              value={scene.transitionIn.type}
              onChange={(e) =>
                updateScene(scene.id, {
                  transitionIn: { ...scene.transitionIn, type: e.target.value as TransitionType },
                })
              }
              className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-1 text-xs"
            >
              <option value="cut">Cut</option>
              <option value="fade">Fade</option>
              <option value="cross_dissolve">Cross Dissolve</option>
              <option value="slide_left">Slide Left</option>
              <option value="slide_right">Slide Right</option>
              <option value="zoom">Zoom</option>
              <option value="wipe">Wipe</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-[#8b93a5]">Visual Preset</span>
            <select
              value={scene.stylePresetId ?? project.settings.stylePresetId}
              onChange={(e) => applyPresetToScene(e.target.value as StylePresetId)}
              className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-1 text-xs"
            >
              {VISUAL_STYLE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] text-[#8b93a5]">Scene Narration Script</span>
          <textarea
            rows={2}
            value={scene.narration ?? ''}
            onChange={(e) => updateScene(scene.id, { narration: e.target.value })}
            placeholder="Optional narration text used for timing captions..."
            className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 text-xs"
          />
        </label>

        {/* 3D Camera & Lighting Panel */}
        {(scene.engine === 'threejs' || scene.engine === 'mixed') && (
          <div className="space-y-2.5 pt-2 border-t border-[#222836]">
            <h3 className="text-[11px] font-semibold text-[#cbd5e1]">3D Camera &amp; Lighting</h3>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[11px] text-[#8b93a5]">Camera Type</span>
                <select
                  value={scene.camera.type}
                  onChange={(e) =>
                    updateCamera(scene.id, { type: e.target.value as 'perspective' | 'orthographic' })
                  }
                  className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-1 text-xs"
                >
                  <option value="perspective">Perspective</option>
                  <option value="orthographic">Orthographic</option>
                </select>
              </label>
              <label className="space-y-0.5">
                <span className="text-[11px] text-[#8b93a5]">Camera Motion</span>
                <select
                  value={scene.camera.movement}
                  onChange={(e) =>
                    updateCamera(scene.id, {
                      movement: e.target.value as typeof scene.camera.movement,
                    })
                  }
                  className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-1 text-xs"
                >
                  <option value="static">Static</option>
                  <option value="slow_push_in">Slow Push-In</option>
                  <option value="orbit_360">Orbit 360°</option>
                  <option value="pan_left_to_right">Pan Left to Right</option>
                  <option value="top_down_tilt">Top-Down Tilt</option>
                </select>
              </label>
            </div>

            <label className="block space-y-0.5">
              <div className="flex justify-between text-[11px] text-[#8b93a5]">
                <span>Field of View (FOV)</span>
                <span className="font-mono">{scene.camera.fov}°</span>
              </div>
              <input
                type="range"
                min={20}
                max={85}
                value={scene.camera.fov}
                onChange={(e) => updateCamera(scene.id, { fov: Number(e.target.value) })}
                className="w-full accent-[#3b82f6]"
              />
            </label>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#8b93a5]">Scene Lights ({scene.lights.length})</span>
                <button
                  type="button"
                  onClick={() => {
                    const nextLight: Light3DConfig = {
                      id: `light_${Date.now()}`,
                      type: 'point',
                      color: '#f8fafc',
                      intensity: 1.2,
                      position: [2, 3, 3],
                      enabled: true,
                    };
                    updateLights(scene.id, [...scene.lights, nextLight]);
                  }}
                  className="flex items-center gap-0.5 text-[11px] text-[#60a5fa] hover:underline"
                >
                  <Plus className="w-3 h-3" /> Add Light
                </button>
              </div>
              {scene.lights.map((light) => (
                <div
                  key={light.id}
                  className="p-2 rounded bg-[#181c24] border border-[#252b38] space-y-1.5 text-[11px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="capitalize font-medium text-[#e6e9f0]">{light.type} Light</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={light.color}
                        onChange={(e) =>
                          updateLights(
                            scene.id,
                            scene.lights.map((l) => (l.id === light.id ? { ...l, color: e.target.value } : l)),
                          )
                        }
                        className="w-5 h-5 bg-transparent border-0 cursor-pointer"
                      />
                      <input
                        type="checkbox"
                        checked={light.enabled}
                        aria-label={`Toggle ${light.type} light`}
                        onChange={(e) =>
                          updateLights(
                            scene.id,
                            scene.lights.map((l) => (l.id === light.id ? { ...l, enabled: e.target.checked } : l)),
                          )
                        }
                      />
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={0.1}
                    value={light.intensity}
                    aria-label={`${light.type} light intensity`}
                    onChange={(e) =>
                      updateLights(
                        scene.id,
                        scene.lights.map((l) =>
                          l.id === light.id ? { ...l, intensity: Number(e.target.value) } : l,
                        ),
                      )
                    }
                    className="w-full accent-[#3b82f6]"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
