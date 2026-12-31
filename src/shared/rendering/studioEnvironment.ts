import * as THREE from 'three';

export function createStudioLighting(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'studio_three_point_lighting';

  const hemisphere = new THREE.HemisphereLight('#dbeafe', '#172033', 0.55);
  hemisphere.name = 'studio_ambient_fill';
  group.add(hemisphere);

  const key = new THREE.DirectionalLight('#fff1d6', 1.7);
  key.name = 'studio_key_light';
  key.position.set(-4.5, 6, 5);
  group.add(key);

  const fill = new THREE.DirectionalLight('#bfdbfe', 0.72);
  fill.name = 'studio_fill_light';
  fill.position.set(5, 2.5, 4);
  group.add(fill);

  const rim = new THREE.DirectionalLight('#e0e7ff', 1.25);
  rim.name = 'studio_rim_light';
  rim.position.set(0, 4, -5);
  group.add(rim);

  return group;
}

export function createStudioBackdrop(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'studio_grid_backdrop';

  const grid = new THREE.GridHelper(28, 28, '#334155', '#1e293b');
  grid.name = 'studio_floor_grid';
  grid.position.y = -1.72;
  const materials = Array.isArray(grid.material) ? grid.material : [grid.material];
  for (const material of materials) {
    material.transparent = true;
    material.opacity = 0.16;
    material.depthWrite = false;
  }
  group.add(grid);

  return group;
}
