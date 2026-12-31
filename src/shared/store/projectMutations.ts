import { computeProjectDuration } from '../storage/projectValidation';
import type {
  AudioClip,
  Camera3DConfig,
  CaptionCue,
  CaptionStyle,
  Keyframe,
  Light3DConfig,
  Project,
  Scene,
  SceneObject,
  TimelineTrack,
} from '../types/project';
import { createDefaultStudioLights } from '../presets/demoProjects';

export function cloneProject(project: Project): Project {
  return JSON.parse(JSON.stringify(project)) as Project;
}

export function touchProject(project: Project): Project {
  return {
    ...project,
    duration: computeProjectDuration(project.scenes),
    updatedAt: new Date().toISOString(),
  };
}

export function addSceneToProject(project: Project, partial?: Partial<Scene>): { project: Project; sceneId: string } {
  const id = `scene_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const nextIndex = project.scenes.length + 1;
  const newScene: Scene = {
    id,
    name: partial?.name ?? `Scene ${nextIndex}`,
    duration: partial?.duration ?? 5,
    engine: partial?.engine ?? '2d',
    sceneType: partial?.sceneType ?? '2d_motion_graphics',
    backgroundColor: partial?.backgroundColor ?? '#0e1118',
    backgroundGradientTo: partial?.backgroundGradientTo ?? '#161d2b',
    narration: partial?.narration ?? '',
    objects: partial?.objects ?? [
      {
        id: `obj_${Date.now()}_t`,
        name: 'Scene Title',
        kind: 'text',
        trackId: 'track_text',
        start: 0.2,
        duration: 4.5,
        visible: true,
        locked: false,
        x: 50,
        y: 48,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 1,
        color: '#f8fafc',
        motionPreset: 'slide',
        keyframes: [],
        text: `SCENE ${nextIndex}`,
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 60,
        fontWeight: 700,
        textAlign: 'center',
        textAnimation: 'word_reveal',
      },
    ],
    camera: partial?.camera ?? {
      type: 'perspective',
      position: [0, 0.4, 5],
      target: [0, 0, 0],
      fov: 42,
      movement: 'static',
      keyframes: [],
    },
    lights: partial?.lights ?? createDefaultStudioLights(),
    transitionIn: partial?.transitionIn ?? { type: 'cross_dissolve', duration: 0.5 },
    stylePresetId: partial?.stylePresetId ?? project.settings.stylePresetId,
  };

  return {
    project: touchProject({
      ...project,
      scenes: [...project.scenes, newScene],
    }),
    sceneId: id,
  };
}

export function duplicateSceneInProject(project: Project, sceneId: string): { project: Project; newSceneId: string | null } {
  const idx = project.scenes.findIndex((s) => s.id === sceneId);
  if (idx === -1) return { project, newSceneId: null };
  const source = project.scenes[idx];
  const copy = JSON.parse(JSON.stringify(source)) as Scene;
  const newId = `scene_${Date.now()}_dup`;
  copy.id = newId;
  copy.name = `${source.name} (Copy)`;
  copy.objects = copy.objects.map((o, i) => ({ ...o, id: `obj_${Date.now()}_${i}` }));

  const nextScenes = [...project.scenes];
  nextScenes.splice(idx + 1, 0, copy);
  return {
    project: touchProject({ ...project, scenes: nextScenes }),
    newSceneId: newId,
  };
}

export function deleteSceneFromProject(project: Project, sceneId: string): Project {
  if (project.scenes.length <= 1) return project;
  const nextScenes = project.scenes.filter((s) => s.id !== sceneId);
  return touchProject({ ...project, scenes: nextScenes });
}

export function reorderScenesInProject(project: Project, fromIndex: number, toIndex: number): Project {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= project.scenes.length ||
    toIndex >= project.scenes.length ||
    fromIndex === toIndex
  ) {
    return project;
  }
  const nextScenes = [...project.scenes];
  const [moved] = nextScenes.splice(fromIndex, 1);
  nextScenes.splice(toIndex, 0, moved);
  return touchProject({ ...project, scenes: nextScenes });
}

export function updateSceneInProject(project: Project, sceneId: string, patch: Partial<Scene>): Project {
  const nextScenes = project.scenes.map((s) => {
    if (s.id !== sceneId) return s;
    const nextDuration = patch.duration !== undefined ? Math.max(1, Math.min(300, Number(patch.duration) || 1)) : s.duration;
    return { ...s, ...patch, duration: nextDuration };
  });
  return touchProject({ ...project, scenes: nextScenes });
}

export function updateSceneCamera(project: Project, sceneId: string, patch: Partial<Camera3DConfig>): Project {
  return updateSceneInProject(project, sceneId, {
    camera: {
      ...(project.scenes.find((s) => s.id === sceneId)?.camera ?? {
        type: 'perspective',
        position: [0, 0.4, 5],
        target: [0, 0, 0],
        fov: 42,
        movement: 'static',
        keyframes: [],
      }),
      ...patch,
    },
  });
}

export function updateSceneLights(project: Project, sceneId: string, lights: Light3DConfig[]): Project {
  return updateSceneInProject(project, sceneId, { lights });
}

export function addObjectToScene(project: Project, sceneId: string, obj: SceneObject): Project {
  const nextScenes = project.scenes.map((s) => {
    if (s.id !== sceneId) return s;
    const needs3D = obj.kind === 'model3d';
    const nextEngine =
      needs3D && s.engine === '2d' ? 'mixed' : s.engine;
    return {
      ...s,
      engine: nextEngine,
      objects: [...s.objects, obj],
    };
  });
  return touchProject({ ...project, scenes: nextScenes });
}

export function updateObjectInScene(
  project: Project,
  sceneId: string,
  objectId: string,
  patch: Partial<SceneObject>,
): Project {
  const nextScenes = project.scenes.map((s) => {
    if (s.id !== sceneId) return s;
    return {
      ...s,
      objects: s.objects.map((o) => {
        if (o.id !== objectId) return o;
        const start = patch.start !== undefined ? Math.max(0, Math.min(s.duration - 0.2, patch.start)) : o.start;
        const duration =
          patch.duration !== undefined
            ? Math.max(0.2, Math.min(s.duration - start, patch.duration))
            : o.duration;
        return { ...o, ...patch, start, duration } as SceneObject;
      }),
    };
  });
  return touchProject({ ...project, scenes: nextScenes });
}

export function deleteObjectFromScene(project: Project, sceneId: string, objectId: string): Project {
  const nextScenes = project.scenes.map((s) =>
    s.id === sceneId ? { ...s, objects: s.objects.filter((o) => o.id !== objectId) } : s,
  );
  return touchProject({ ...project, scenes: nextScenes });
}

export function duplicateObjectInScene(
  project: Project,
  sceneId: string,
  objectId: string,
): { project: Project; newObjectId: string | null } {
  const scene = project.scenes.find((s) => s.id === sceneId);
  const target = scene?.objects.find((o) => o.id === objectId);
  if (!scene || !target) return { project, newObjectId: null };

  const copy = JSON.parse(JSON.stringify(target)) as SceneObject;
  const newId = `obj_${Date.now()}_dup`;
  copy.id = newId;
  copy.name = `${target.name} Copy`;
  copy.start = Math.min(Math.max(0, scene.duration - 0.5), target.start + 0.35);

  return {
    project: addObjectToScene(project, sceneId, copy),
    newObjectId: newId,
  };
}

export function upsertObjectKeyframe(
  project: Project,
  sceneId: string,
  objectId: string,
  keyframe: Omit<Keyframe, 'id'>,
): Project {
  const nextScenes = project.scenes.map((s) => {
    if (s.id !== sceneId) return s;
    return {
      ...s,
      objects: s.objects.map((o) => {
        if (o.id !== objectId) return o;
        const filtered = o.keyframes.filter(
          (kf) => !(kf.property === keyframe.property && Math.abs(kf.time - keyframe.time) < 0.08),
        );
        return {
          ...o,
          keyframes: [
            ...filtered,
            { ...keyframe, id: `kf_${Date.now()}_${Math.random().toString(36).slice(2, 5)}` },
          ].sort((a, b) => a.time - b.time),
        } as SceneObject;
      }),
    };
  });
  return touchProject({ ...project, scenes: nextScenes });
}

export function deleteObjectKeyframe(
  project: Project,
  sceneId: string,
  objectId: string,
  keyframeId: string,
): Project {
  const nextScenes = project.scenes.map((s) => {
    if (s.id !== sceneId) return s;
    return {
      ...s,
      objects: s.objects.map((o) =>
        o.id === objectId
          ? ({ ...o, keyframes: o.keyframes.filter((kf) => kf.id !== keyframeId) } as SceneObject)
          : o,
      ),
    };
  });
  return touchProject({ ...project, scenes: nextScenes });
}

export function updateTrackInProject(
  project: Project,
  trackId: string,
  patch: Partial<TimelineTrack>,
): Project {
  return touchProject({
    ...project,
    tracks: project.tracks.map((t) => (t.id === trackId ? { ...t, ...patch } : t)),
  });
}

export function reorderTracksInProject(project: Project, trackId: string, direction: 'up' | 'down'): Project {
  const sorted = [...project.tracks].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex((t) => t.id === trackId);
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (idx === -1 || targetIdx < 0 || targetIdx >= sorted.length) return project;
  const [item] = sorted.splice(idx, 1);
  sorted.splice(targetIdx, 0, item);
  return touchProject({
    ...project,
    tracks: sorted.map((t, i) => ({ ...t, order: i })),
  });
}

export function upsertAudioClipInProject(project: Project, clip: AudioClip): Project {
  const exists = project.audioClips.some((c) => c.id === clip.id);
  const audioClips = exists
    ? project.audioClips.map((c) => (c.id === clip.id ? clip : c))
    : [...project.audioClips, clip];
  return touchProject({ ...project, audioClips });
}

export function deleteAudioClipFromProject(project: Project, clipId: string): Project {
  return touchProject({
    ...project,
    audioClips: project.audioClips.filter((c) => c.id !== clipId),
  });
}

export function setProjectCaptions(project: Project, captions: CaptionCue[]): Project {
  return touchProject({ ...project, captions });
}

export function updateProjectCaptionStyle(project: Project, patch: Partial<CaptionStyle>): Project {
  return touchProject({
    ...project,
    captionStyle: { ...project.captionStyle, ...patch },
  });
}
