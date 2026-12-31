import * as THREE from 'three';

/**
 * Multi-part studio kinetic sculpture with brushed metallic core, orbit rings, and grounded obsidian plinth.
 */
export function buildProceduralSculpture(accentHex = '#60a5fa'): THREE.Group {
  const group = new THREE.Group();

  // 1. Brushed Metallic Torus Knot Centerpiece
  const knotMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.18,
    metalness: 0.88,
    clearcoat: 0.8,
  });
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.68, 0.2, 96, 18), knotMat);
  knot.position.y = 0.35;
  group.add(knot);

  // 2. Outer Gyro Ring
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.92,
  });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.035, 14, 64), ringMat);
  outerRing.position.y = 0.35;
  group.add(outerRing);

  // 3. Secondary Accent Ring
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.06, 0.022, 12, 48),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.25,
      metalness: 0.85,
    }),
  );
  innerRing.position.y = 0.35;
  innerRing.rotation.x = Math.PI / 3;
  group.add(innerRing);

  // 4. Grounded Matte Obsidian Plinth
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.32, 0.24, 36),
    new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.78, metalness: 0.15 }),
  );
  plinth.position.y = -1.05;
  group.add(plinth);

  group.userData.updateProcedural = (timeSec: number) => {
    knot.rotation.y = timeSec * 0.45;
    knot.rotation.x = Math.sin(timeSec * 0.7) * 0.2;
    outerRing.rotation.z = timeSec * 0.35;
    outerRing.rotation.x = 0.55 + Math.sin(timeSec * 0.5) * 0.15;
    innerRing.rotation.y = -timeSec * 0.6;
  };

  return group;
}
