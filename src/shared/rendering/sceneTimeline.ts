import type { Project, Scene } from '../types/project';

export interface ActiveSceneSlice {
  scene: Scene;
  sceneIndex: number;
  sceneStartGlobal: number;
  localTime: number;
  prevScene: Scene | null;
  transitionProgress: number; // 0..1 during transitionIn, 1 otherwise
}

export function resolveSceneAtTime(project: Project, globalTimeSec: number): ActiveSceneSlice | null {
  if (project.scenes.length === 0) return null;
  const clamped = Math.max(0, globalTimeSec);
  let cursor = 0;

  for (let i = 0; i < project.scenes.length; i++) {
    const scene = project.scenes[i];
    const end = cursor + scene.duration;
    if (clamped < end || i === project.scenes.length - 1) {
      const localTime = Math.max(0, Math.min(scene.duration, clamped - cursor));
      const transDur = Math.max(0, Math.min(scene.transitionIn.duration, scene.duration * 0.45));
      const transitionProgress =
        i === 0 || scene.transitionIn.type === 'cut' || transDur <= 0.01
          ? 1
          : Math.min(1, localTime / transDur);

      return {
        scene,
        sceneIndex: i,
        sceneStartGlobal: cursor,
        localTime,
        prevScene: i > 0 ? project.scenes[i - 1] : null,
        transitionProgress,
      };
    }
    cursor = end;
  }
  return null;
}
