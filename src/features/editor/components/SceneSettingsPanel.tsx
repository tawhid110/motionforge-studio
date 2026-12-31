import { Plus } from 'lucide-react';
import { VISUAL_STYLE_PRESETS } from '../../../shared/presets/stylePresets';
import { useStudioStore } from '../../../shared/store/studioStore';
import type {
  Light3DConfig,
  Project,
  Scene,
  SceneEngine,
  StylePresetId,
  TransitionType,
} from '../../../shared/types/project';

export function SceneSettingsPanel({ project, scene }: { project: Project; scene: Scene }) {
  const updateScene = useStudioStore((s) => s.updateScene);
  const updateCamera = useStudioStore((s) => s.updateCamera);
  const updateLights = useStudioStore((s) => s.updateLights);

  const applyPresetToScene = (presetId: StylePresetId) => {
    const preset = VISUAL_STYLE_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    updateScene(scene.id, {
      stylePresetId: presetId,
      backgroundColor: preset.backgroundColor,
      backgroundGradientTo: preset.backgroundGradientTo,
      transitionIn: { ...scene.transitionIn, type: preset.defaultTransition },
    });
  };

  return (
    <div className="space-y-3 pt-3 border-t border-[#26362E]">
      <h2 className="text-[13px] font-semibold text-[#EEF3EF]">Scene Settings</h2>
      <label className="block space-y-1">
        <span className="text-[13px] text-[#9BB0A5]">Scene Name</span>
        <input
          value={scene.name}
          onChange={(e) => updateScene(scene.id, { name: e.target.value })}
          className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
        />
      </label>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="space-y-1">
          <span className="text-[13px] text-[#9BB0A5]">Duration (s)</span>
          <input
            type="number"
            min={1}
            max={120}
            step={0.5}
            value={scene.duration}
            onChange={(e) => updateScene(scene.id, { duration: Number(e.target.value) || 4 })}
            className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 font-mono text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[13px] text-[#9BB0A5]">Engine</span>
          <select
            value={scene.engine}
            onChange={(e) => updateScene(scene.id, { engine: e.target.value as SceneEngine })}
            className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
          >
            <option value="2d">2D Motion</option>
            <option value="threejs">Three.js 3D</option>
            <option value="mixed">Mixed 2D + 3D</option>
          </select>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="space-y-1">
          <span className="text-[13px] text-[#9BB0A5]">Transition</span>
          <select
            value={scene.transitionIn.type}
            onChange={(e) =>
              updateScene(scene.id, {
                transitionIn: { ...scene.transitionIn, type: e.target.value as TransitionType },
              })
            }
            className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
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
          <span className="text-[13px] text-[#9BB0A5]">Preset</span>
          <select
            value={scene.stylePresetId ?? project.settings.stylePresetId}
            onChange={(e) => applyPresetToScene(e.target.value as StylePresetId)}
            className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
          >
            {VISUAL_STYLE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-[13px] text-[#9BB0A5]">Narration Script</span>
        <textarea
          rows={2}
          value={scene.narration ?? ''}
          onChange={(e) => updateScene(scene.id, { narration: e.target.value })}
          placeholder="Optional narration text for timing captions..."
          className="w-full bg-[#0E1512] border border-[#26362E] rounded-xl px-3 py-2 text-[13px] text-[#EEF3EF] placeholder:text-[#9BB0A5]/60 focus:outline-none focus:border-[#8FBF9F]"
        />
      </label>
      {(scene.engine === 'threejs' || scene.engine === 'mixed') && (
        <div className="space-y-3 pt-3 border-t border-[#26362E]">
          <h3 className="text-[13px] font-semibold text-[#EEF3EF]">3D Camera &amp; Lighting</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[13px] text-[#9BB0A5]">Camera</span>
              <select
                value={scene.camera.type}
                onChange={(e) =>
                  updateCamera(scene.id, { type: e.target.value as 'perspective' | 'orthographic' })
                }
                className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2 text-[13px] text-[#EEF3EF]"
              >
                <option value="perspective">Perspective</option>
                <option value="orthographic">Orthographic</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[13px] text-[#9BB0A5]">Motion</span>
              <select
                value={scene.camera.movement}
                onChange={(e) =>
                  updateCamera(scene.id, { movement: e.target.value as typeof scene.camera.movement })
                }
                className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2 text-[13px] text-[#EEF3EF]"
              >
                <option value="static">Static</option>
                <option value="slow_push_in">Slow Push-In</option>
                <option value="orbit_360">Orbit 360°</option>
                <option value="pan_left_to_right">Pan Left to Right</option>
                <option value="top_down_tilt">Top-Down Tilt</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1">
            <div className="flex justify-between text-[13px] text-[#9BB0A5]">
              <span>Field of View</span>
              <span className="font-mono">{scene.camera.fov}°</span>
            </div>
            <input
              type="range"
              min={20}
              max={85}
              value={scene.camera.fov}
              onChange={(e) => updateCamera(scene.id, { fov: Number(e.target.value) })}
              className="w-full accent-[#8FBF9F]"
            />
          </label>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#9BB0A5]">Lights ({scene.lights.length})</span>
              <button
                type="button"
                onClick={() => {
                  const nextLight: Light3DConfig = {
                    id: `light_${Date.now()}`,
                    type: 'point',
                    color: '#EEF3EF',
                    intensity: 1.2,
                    position: [2, 3, 3],
                    enabled: true,
                  };
                  updateLights(scene.id, [...scene.lights, nextLight]);
                }}
                className="flex items-center gap-1 text-[13px] text-[#8FBF9F] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Light
              </button>
            </div>
            {scene.lights.map((light) => (
              <div
                key={light.id}
                className="p-2.5 rounded-xl bg-[#0E1512] border border-[#26362E] space-y-2 text-[13px]"
              >
                <div className="flex items-center justify-between">
                  <span className="capitalize font-medium text-[#EEF3EF]">{light.type} Light</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={light.color}
                      onChange={(e) =>
                        updateLights(
                          scene.id,
                          scene.lights.map((item) =>
                            item.id === light.id ? { ...item, color: e.target.value } : item,
                          ),
                        )
                      }
                      className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                    />
                    <input
                      type="checkbox"
                      checked={light.enabled}
                      aria-label={`Toggle ${light.type} light`}
                      onChange={(e) =>
                        updateLights(
                          scene.id,
                          scene.lights.map((item) =>
                            item.id === light.id ? { ...item, enabled: e.target.checked } : item,
                          ),
                        )
                      }
                      className="accent-[#8FBF9F]"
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
                      scene.lights.map((item) =>
                        item.id === light.id ? { ...item, intensity: Number(e.target.value) } : item,
                      ),
                    )
                  }
                  className="w-full accent-[#8FBF9F]"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
