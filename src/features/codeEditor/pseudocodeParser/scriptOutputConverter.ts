import { generateCaptionsFromSceneNarrations } from '../../../shared/captions/subtitleParser';
import { createBlankProject, createDefaultStudioLights } from '../../../shared/presets/demoProjects';
import { getStylePreset } from '../../../shared/presets/stylePresets';
import { computeProjectDuration, sanitizeText } from '../../../shared/storage/projectValidation';
import type { AssetItem, Project, Scene, SceneObject, StylePresetId } from '../../../shared/types/project';
import type { ParseDiagnostic, ParsedCodeProjectResult, ScriptProjectOutput } from '../types';
import {
  CAMERA_MAP,
  MOTION_PRESET_MAP,
  SHAPE_MAP,
  TEXT_ANIM_MAP,
  TRANSITION_MAP,
  isHexColor,
  resolveModelSource,
} from './mappings';

/**
 * Converts a sandboxed ScriptProjectOutput into the unified Project schema.
 */
export function convertScriptOutputToProject(
  output: ScriptProjectOutput,
  availableAssets: AssetItem[] = [],
): ParsedCodeProjectResult {
  const diagnostics: ParseDiagnostic[] = [];
  if (!output || typeof output !== 'object' || !Array.isArray(output.scenes) || output.scenes.length === 0) {
    return {
      ok: false,
      project: null,
      diagnostics: [{ line: 1, severity: 'error', message: 'Script must define at least one scene via studio.scene(...).' }],
    };
  }

  const stylePresetId = getStylePreset(output.style as StylePresetId | undefined).id;
  const width = Math.max(320, Math.min(4096, Math.round(Number(output.width) || 1080)));
  const height = Math.max(320, Math.min(4096, Math.round(Number(output.height) || 1920)));
  const rawFps = Number(output.fps);
  const fps: 24 | 30 | 60 = rawFps === 24 || rawFps === 60 ? rawFps : 30;
  const base = createBlankProject({
    name: sanitizeText(output.title, 'Scripted Studio Video', 100),
    width,
    height,
    fps,
    stylePresetId,
  });

  const scenes: Scene[] = output.scenes.slice(0, 20).map((scene, sceneIndex) => {
    const duration = Math.max(1, Math.min(300, Number(scene.duration) || 5));
    const objects: SceneObject[] = [];
    const backgroundColor =
      scene.backgroundColor && isHexColor(scene.backgroundColor) ? scene.backgroundColor : '#0f131b';

    for (const element of scene.elements ?? []) {
      if (element.kind === 'text') {
        const animationKey = String(element.animation || 'fade_in').toUpperCase();
        const animation = TEXT_ANIM_MAP[animationKey] ?? 'fade_in';
        const keyframes =
          animationKey === 'FADE_IN' && element.animateDuration
            ? [
                {
                  id: `kf_sc_${sceneIndex}_${objects.length}_0`,
                  time: 0,
                  property: 'opacity' as const,
                  value: 0,
                  easing: 'linear' as const,
                },
                {
                  id: `kf_sc_${sceneIndex}_${objects.length}_1`,
                  time: Math.min(duration, Math.max(0.2, element.animateDuration)),
                  property: 'opacity' as const,
                  value: 1,
                  easing: 'ease_out' as const,
                },
              ]
            : [];
        objects.push({
          id: `obj_js_txt_${sceneIndex}_${objects.length}`,
          name: sanitizeText(element.text, 'Text', 32),
          kind: 'text',
          trackId: 'track_text',
          start: Math.max(0, Number(element.start) || 0),
          duration: Math.min(duration, Math.max(0.5, Number(element.duration) || duration)),
          visible: true,
          locked: false,
          x: Number.isFinite(element.x) ? Number(element.x) : 50,
          y: Number.isFinite(element.y) ? Number(element.y) : 45,
          z: 0,
          rotationX: 0,
          rotationY: 0,
          rotationZ: 0,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          opacity: 1,
          color: element.color && isHexColor(element.color) ? element.color : '#f8fafc',
          motionPreset: 'none',
          keyframes,
          text: sanitizeText(element.text, 'Untitled', 300),
          fontFamily: getStylePreset(stylePresetId).fontFamily,
          fontSize: Math.max(16, Math.min(180, Number(element.fontSize) || 58)),
          fontWeight: 700,
          textAlign: 'center',
          textAnimation: animation,
        });
      } else if (element.kind === 'model') {
        const resolved = resolveModelSource(element.src, availableAssets, sceneIndex + 1, diagnostics);
        const scale = Math.max(0.2, Math.min(4, Number(element.scale) || 1));
        const rotationProperty: 'rotationX' | 'rotationY' | 'rotationZ' =
          element.rotateAxis === 'X' ? 'rotationX' : element.rotateAxis === 'Z' ? 'rotationZ' : 'rotationY';
        const keyframes =
          element.rotateAxis && Number.isFinite(element.rotateDegrees)
            ? [
                {
                  id: `kf_js_rot_${sceneIndex}_0`,
                  time: 0,
                  property: rotationProperty,
                  value: 0,
                  easing: 'linear' as const,
                },
                {
                  id: `kf_js_rot_${sceneIndex}_1`,
                  time: Math.min(duration, Math.max(0.4, Number(element.rotateDuration) || duration)),
                  property: rotationProperty,
                  value: Number(element.rotateDegrees),
                  easing: 'ease_in_out' as const,
                },
              ]
            : [];
        objects.push({
          id: `obj_js_3d_${sceneIndex}_${objects.length}`,
          name: resolved.displayName,
          kind: 'model3d',
          trackId: 'track_3d',
          start: 0,
          duration,
          visible: true,
          locked: false,
          x: 0,
          y: 0,
          z: 0,
          rotationX: 0,
          rotationY: 0,
          rotationZ: 0,
          scaleX: scale,
          scaleY: scale,
          scaleZ: scale,
          opacity: 1,
          color: element.color && isHexColor(element.color) ? element.color : '#38bdf8',
          motionPreset: MOTION_PRESET_MAP[String(element.motionPreset || 'NONE').toUpperCase()] ?? 'none',
          keyframes,
          modelKind: resolved.modelKind,
          assetId: resolved.assetId,
          autoRotateSpeed: 0,
          roughness: 0.32,
          metalness: 0.12,
        });
      } else if (element.kind === 'shape') {
        const shapeKind = SHAPE_MAP[String(element.shapeKind || 'CIRCLE').toUpperCase()] ?? 'circle';
        objects.push({
          id: `obj_js_shp_${sceneIndex}_${objects.length}`,
          name: element.label || `${shapeKind} Shape`,
          kind: 'shape',
          trackId: 'track_2d',
          start: 0.2,
          duration: Math.max(0.6, duration - 0.3),
          visible: true,
          locked: false,
          x: Number.isFinite(element.x) ? Number(element.x) : 50,
          y: Number.isFinite(element.y) ? Number(element.y) : 55,
          z: 0,
          rotationX: 0,
          rotationY: 0,
          rotationZ: 0,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          opacity: 1,
          color: element.color && isHexColor(element.color) ? element.color : '#38bdf8',
          motionPreset: MOTION_PRESET_MAP[String(element.motionPreset || 'SPRING').toUpperCase()] ?? 'spring',
          keyframes: [],
          shapeKind,
          width: Number(element.width) || 26,
          height: Number(element.height) || 18,
          strokeWidth: 4,
          filled: shapeKind === 'rectangle' || shapeKind === 'diagram_box',
          labelText: element.label,
        });
      } else if (element.kind === 'callout') {
        objects.push({
          id: `obj_js_cal_${sceneIndex}_${objects.length}`,
          name: sanitizeText(element.title, 'Callout', 32),
          kind: 'educational',
          trackId: 'track_2d',
          start: 0.3,
          duration: Math.max(0.6, duration - 0.4),
          visible: true,
          locked: false,
          x: Number.isFinite(element.x) ? Number(element.x) : 50,
          y: Number.isFinite(element.y) ? Number(element.y) : 76,
          z: 0,
          rotationX: 0,
          rotationY: 0,
          rotationZ: 0,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          opacity: 1,
          color: element.color && isHexColor(element.color) ? element.color : '#38bdf8',
          motionPreset: 'slide',
          keyframes: [],
          educationalKind: 'callout_bubble',
          title: sanitizeText(element.title, 'Callout', 80),
          subtitle: element.detail ? sanitizeText(element.detail, '', 140) : undefined,
        });
      }
    }

    const has3d = objects.some((object) => object.kind === 'model3d');
    const has2d = objects.some((object) => object.kind !== 'model3d');
    const engine: Scene['engine'] = has3d && has2d ? 'mixed' : has3d ? 'threejs' : '2d';
    const cameraMovement = CAMERA_MAP[String(scene.camera?.movement || 'STATIC').toUpperCase()] ?? 'static';
    const transitionType =
      TRANSITION_MAP[String(scene.transition?.type || (sceneIndex === 0 ? 'CUT' : 'CROSS_DISSOLVE')).toUpperCase()] ??
      'cross_dissolve';

    return {
      id: `scene_js_${sceneIndex + 1}`,
      name: sanitizeText(scene.name, `Scene ${sceneIndex + 1}`, 80),
      duration,
      engine,
      sceneType: engine === 'mixed' ? 'mixed_2d_3d' : engine === 'threejs' ? '3d_animation' : '2d_motion_graphics',
      backgroundColor,
      backgroundGradientTo:
        scene.backgroundGradientTo && isHexColor(scene.backgroundGradientTo) ? scene.backgroundGradientTo : undefined,
      narration: sanitizeText(scene.narration, '', 1000),
      objects,
      camera: {
        type: 'perspective',
        position: [0, 0.25, 4.9],
        target: [0, 0, 0],
        fov: Math.max(20, Math.min(90, Number(scene.camera?.fov) || 42)),
        movement: cameraMovement,
        keyframes: [],
      },
      lights: createDefaultStudioLights(),
      transitionIn: {
        type: sceneIndex === 0 ? 'cut' : transitionType,
        duration:
          sceneIndex === 0 || transitionType === 'cut' ? 0 : Math.min(3, Number(scene.transition?.duration) || 0.5),
      },
      stylePresetId,
    };
  });

  const project: Project = {
    ...base,
    scenes,
    duration: computeProjectDuration(scenes),
    captions: generateCaptionsFromSceneNarrations(scenes),
  };
  return { ok: true, project, diagnostics };
}
