import { Plus } from 'lucide-react';
import { VISUAL_STYLE_PRESETS } from '../../../shared/presets/stylePresets';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { Light3DConfig, Project, Scene, SceneEngine, StylePresetId, TransitionType } from '../../../shared/types/project';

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
            {VISUAL_STYLE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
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
                  updateCamera(scene.id, { movement: e.target.value as typeof scene.camera.movement })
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
                          scene.lights.map((item) =>
                            item.id === light.id ? { ...item, color: e.target.value } : item,
                          ),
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
                          scene.lights.map((item) =>
                            item.id === light.id ? { ...item, enabled: e.target.checked } : item,
                          ),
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
                      scene.lights.map((item) =>
                        item.id === light.id ? { ...item, intensity: Number(e.target.value) } : item,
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
  );
}
