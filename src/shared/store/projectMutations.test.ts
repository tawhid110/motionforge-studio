import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBlankProject } from '../presets/demoProjects.ts';
import {
  addObjectToScene,
  addSceneToProject,
  deleteObjectFromScene,
  deleteObjectKeyframe,
  deleteSceneFromProject,
  duplicateObjectInScene,
  duplicateSceneInProject,
  reorderScenesInProject,
  reorderTracksInProject,
  updateObjectInScene,
  updateSceneInProject,
  upsertObjectKeyframe,
} from './projectMutations.ts';
import type { Model3DSceneObject } from '../types/project.ts';

describe('Pure Studio Project Mutations', () => {
  it('adds, duplicates, reorders, updates, and deletes scenes while keeping at least one scene', () => {
    const base = createBlankProject({ name: 'Test Video' });
    assert.equal(base.scenes.length, 1);

    const { project: p2, sceneId: s2Id } = addSceneToProject(base, { name: 'Second Scene', duration: 7 });
    assert.equal(p2.scenes.length, 2);
    assert.equal(p2.duration, base.scenes[0].duration + 7);

    const { project: p3, newSceneId: dupId } = duplicateSceneInProject(p2, s2Id);
    assert.equal(p3.scenes.length, 3);
    assert.ok(dupId);
    assert.equal(p3.scenes[2].name, 'Second Scene (Copy)');

    const p4 = reorderScenesInProject(p3, 2, 0);
    assert.equal(p4.scenes[0].id, dupId);

    const p5 = updateSceneInProject(p4, dupId, { duration: 12 });
    assert.equal(p5.scenes[0].duration, 12);

    const p6 = deleteSceneFromProject(p5, dupId);
    assert.equal(p6.scenes.length, 2);

    // Deleting down to 1 scene works, deleting the final scene is prevented
    const p7 = deleteSceneFromProject(p6, p6.scenes[1].id);
    assert.equal(p7.scenes.length, 1);
    const p8 = deleteSceneFromProject(p7, p7.scenes[0].id);
    assert.equal(p8.scenes.length, 1);
  });

  it('upgrades a 2D scene to mixed when a 3D model is added and manages object keyframes', () => {
    const base = createBlankProject({ name: 'Hybrid Test' });
    const sceneId = base.scenes[0].id;
    assert.equal(base.scenes[0].engine, '2d');

    const modelObj: Model3DSceneObject = {
      id: 'm3d_1',
      name: 'Eyeball Rig',
      kind: 'model3d',
      trackId: 'track_3d',
      start: 0,
      duration: 5,
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      z: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      opacity: 1,
      color: '#38bdf8',
      motionPreset: 'none',
      keyframes: [],
      modelKind: 'procedural_eyeball',
      autoRotateSpeed: 0.4,
      roughness: 0.35,
      metalness: 0.1,
    };

    const withModel = addObjectToScene(base, sceneId, modelObj);
    assert.equal(withModel.scenes[0].engine, 'mixed');
    assert.ok(withModel.scenes[0].objects.some((o) => o.id === 'm3d_1'));

    const resized = updateObjectInScene(withModel, sceneId, 'm3d_1', { start: 1, duration: 99 });
    const updatedModel = resized.scenes[0].objects.find((o) => o.id === 'm3d_1')!;
    assert.equal(updatedModel.start, 1);
    // Clamped to remaining scene duration
    assert.equal(updatedModel.duration, resized.scenes[0].duration - 1);

    const withKf = upsertObjectKeyframe(resized, sceneId, 'm3d_1', {
      property: 'rotationY',
      time: 1.5,
      value: 180,
      easing: 'ease_in_out',
    });
    const kfs = withKf.scenes[0].objects.find((o) => o.id === 'm3d_1')!.keyframes;
    assert.equal(kfs.length, 1);

    const removedKf = deleteObjectKeyframe(withKf, sceneId, 'm3d_1', kfs[0].id);
    assert.equal(removedKf.scenes[0].objects.find((o) => o.id === 'm3d_1')!.keyframes.length, 0);

    const { project: duplicated, newObjectId } = duplicateObjectInScene(removedKf, sceneId, 'm3d_1');
    assert.ok(newObjectId);
    const cleaned = deleteObjectFromScene(duplicated, sceneId, newObjectId);
    assert.equal(cleaned.scenes[0].objects.some((o) => o.id === newObjectId), false);
  });

  it('reorders timeline tracks cleanly without dropping tracks', () => {
    const base = createBlankProject({ name: 'Tracks Test' });
    const sortedBefore = [...base.tracks].sort((a, b) => a.order - b.order);
    const secondId = sortedBefore[1].id;
    const moved = reorderTracksInProject(base, secondId, 'up');
    const sortedAfter = [...moved.tracks].sort((a, b) => a.order - b.order);
    assert.equal(sortedAfter[0].id, secondId);
    assert.equal(sortedAfter.length, base.tracks.length);
  });
});
