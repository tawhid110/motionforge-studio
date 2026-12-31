import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { GridHelper, Material } from 'three';
import { createStudioBackdrop, createStudioLighting } from './studioEnvironment';

describe('3D studio environment', () => {
  it('provides key, fill, rim, and ambient lighting', () => {
    const lighting = createStudioLighting();
    assert.deepEqual(
      lighting.children.map((light) => light.name),
      ['studio_ambient_fill', 'studio_key_light', 'studio_fill_light', 'studio_rim_light'],
    );
  });

  it('provides a subtle transparent floor grid', () => {
    const backdrop = createStudioBackdrop();
    const grid = backdrop.children[0];
    assert.equal(grid.name, 'studio_floor_grid');
    assert.equal(grid.position.y, -1.72);
    const gridMaterial = (grid as GridHelper).material;
    const materials: Material[] = Array.isArray(gridMaterial) ? gridMaterial : [gridMaterial];
    assert.ok(materials.every((material) => material.transparent && material.opacity === 0.16));
  });
});
