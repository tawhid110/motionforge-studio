import * as THREE from 'three';

/**
 * Multi-lobe composite Procedural Human Brain with hemispheres, cerebellum, brainstem, and neural activity pulses.
 */
export function buildProceduralBrain(accentHex = '#10b981'): THREE.Group {
  const group = new THREE.Group();
  const cortexMat = new THREE.MeshStandardMaterial({
    color: 0xe2b4bd,
    roughness: 0.62,
    metalness: 0.04,
  });

  // Left & Right Hemispheres
  const hemiGeo = new THREE.SphereGeometry(0.88, 28, 22);
  const leftHemi = new THREE.Mesh(hemiGeo, cortexMat);
  leftHemi.scale.set(0.76, 0.92, 1.24);
  leftHemi.position.set(-0.46, 0.22, 0);
  group.add(leftHemi);

  const rightHemi = new THREE.Mesh(hemiGeo, cortexMat);
  rightHemi.scale.set(0.76, 0.92, 1.24);
  rightHemi.position.set(0.46, 0.22, 0);
  group.add(rightHemi);

  // Temporal Lobes
  const lobeGeo = new THREE.SphereGeometry(0.46, 20, 16);
  const leftTemp = new THREE.Mesh(lobeGeo, cortexMat);
  leftTemp.scale.set(0.72, 0.68, 1.35);
  leftTemp.position.set(-0.68, -0.22, 0.14);
  group.add(leftTemp);

  const rightTemp = new THREE.Mesh(lobeGeo, cortexMat);
  rightTemp.scale.set(0.72, 0.68, 1.35);
  rightTemp.position.set(0.68, -0.22, 0.14);
  group.add(rightTemp);

  // Cerebellum
  const cerebMat = new THREE.MeshStandardMaterial({
    color: 0xc993a0,
    roughness: 0.72,
    metalness: 0.04,
  });
  const cerebellum = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 16), cerebMat);
  cerebellum.scale.set(1.25, 0.72, 0.85);
  cerebellum.position.set(0, -0.52, -0.64);
  group.add(cerebellum);

  // Brainstem
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.16, 0.92, 18),
    new THREE.MeshStandardMaterial({ color: 0xd9c2b8, roughness: 0.58 }),
  );
  stem.position.set(0, -0.92, -0.22);
  stem.rotation.x = 0.22;
  group.add(stem);

  // Neural Highlight Rings
  const nodeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const pulseRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 12, 32), nodeMat);
  pulseRing.position.set(-0.55, 0.48, 0.76);
  pulseRing.rotation.y = -0.35;
  group.add(pulseRing);

  group.userData.updateProcedural = (timeSec: number) => {
    const s = 1 + Math.sin(timeSec * 3.0) * 0.16;
    pulseRing.scale.setScalar(s);
  };

  return group;
}
