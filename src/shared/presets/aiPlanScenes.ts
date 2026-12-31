import type { AiScenePlan } from '../storage/projectValidation';
import type { Scene, SceneObject, StylePresetId } from '../types/project';
import { getStylePreset } from './stylePresets';
import { createDefaultStudioLights } from './defaultProject';

/**
 * Converts a validated AI Scene Plan into real, fully editable Scene objects.
 */
export function convertAiPlanToScenes(plan: AiScenePlan, stylePresetId: StylePresetId): Scene[] {
  const preset = getStylePreset(stylePresetId);
  return plan.scenes.map((item, idx) => {
    const objects: SceneObject[] = [];
    const uid = `${Date.now()}_${idx}`;

    if (item.engine === 'threejs' || item.engine === 'mixed') {
      const modelKind =
        item.visual_type === 'anatomical_3d'
          ? 'procedural_eyeball'
          : item.visual_type === 'solar_3d'
            ? 'procedural_solar_system'
            : item.visual_type === 'brain_3d'
              ? 'procedural_brain'
              : 'procedural_sculpture';

      objects.push({
        id: `ai_3d_${uid}`,
        name: `${item.name} 3D Subject`,
        kind: 'model3d',
        trackId: 'track_3d',
        start: 0,
        duration: item.duration,
        visible: true,
        locked: false,
        x: 0,
        y: -0.1,
        z: 0,
        rotationX: 4,
        rotationY: idx * 24,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 1,
        color: item.accentColor || preset.accentColor,
        motionPreset: 'none',
        keyframes: [],
        modelKind,
        roughness: 0.28,
        metalness: modelKind === 'procedural_sculpture' ? 0.8 : 0.1,
        autoRotateSpeed: 14,
        customParam: 0.7,
      });
    }

    objects.push({
      id: `ai_title_${uid}`,
      name: `${item.name} Headline`,
      kind: 'text',
      trackId: 'track_text',
      start: 0.15,
      duration: Math.max(1.5, item.duration - 0.3),
      visible: true,
      locked: false,
      x: 50,
      y: item.engine === '2d' ? 36 : 16,
      z: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      opacity: 1,
      color: preset.primaryTextColor,
      secondaryColor: item.accentColor || preset.accentColor,
      motionPreset: 'slide',
      keyframes: [],
      text: item.headline,
      fontFamily: preset.fontFamily,
      fontSize: item.engine === '2d' ? 62 : 48,
      fontWeight: 700,
      textAlign: 'center',
      textAnimation: item.textAnimation || 'word_reveal',
    });

    if (item.subheadline) {
      objects.push({
        id: `ai_sub_${uid}`,
        name: `${item.name} Subheadline`,
        kind: 'text',
        trackId: 'track_text',
        start: 0.45,
        duration: Math.max(1.2, item.duration - 0.6),
        visible: true,
        locked: false,
        x: 50,
        y: item.engine === '2d' ? 52 : 26,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 0.88,
        color: preset.secondaryColor,
        motionPreset: 'fade',
        keyframes: [],
        text: item.subheadline,
        fontFamily: preset.fontFamily,
        fontSize: 30,
        fontWeight: 500,
        textAlign: 'center',
        textAnimation: 'fade_in',
      });
    }

    if (item.labels && item.labels.length > 0) {
      objects.push({
        id: `ai_labels_${uid}`,
        name: `${item.name} Diagram Callouts`,
        kind: 'educational',
        trackId: 'track_2d',
        start: 0.6,
        duration: Math.max(1.5, item.duration - 0.8),
        visible: true,
        locked: false,
        x: 50,
        y: item.engine === '2d' ? 70 : 78,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 1,
        color: item.accentColor || preset.accentColor,
        motionPreset: 'spring',
        keyframes: [],
        educationalKind: item.labels.length >= 3 ? 'timeline_graphic' : 'callout_bubble',
        title: item.labels[0],
        subtitle: item.labels[1] || item.description,
        items: item.labels,
      });
    }

    return {
      id: `scene_ai_${uid}`,
      name: `${idx + 1}. ${item.name}`,
      duration: item.duration,
      engine: item.engine,
      sceneType:
        item.visual_type === 'typography'
          ? 'typography'
          : item.visual_type === 'educational_diagram'
            ? 'educational_diagram'
            : item.engine === 'mixed'
              ? 'mixed_2d_3d'
              : item.engine === 'threejs'
                ? '3d_animation'
                : '2d_motion_graphics',
      backgroundColor: item.backgroundColor || preset.backgroundColor,
      backgroundGradientTo: preset.backgroundGradientTo,
      narration: item.narration,
      objects,
      camera: {
        type: 'perspective',
        position: [0, 0.4, 4.8],
        target: [0, 0, 0],
        fov: 40,
        movement: item.cameraMovement || 'slow_push_in',
        keyframes: [],
      },
      lights: createDefaultStudioLights(),
      transitionIn: {
        type: item.transition || preset.defaultTransition,
        duration: 0.5,
      },
      stylePresetId,
    };
  });
}
