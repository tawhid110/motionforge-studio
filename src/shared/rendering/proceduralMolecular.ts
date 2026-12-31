import * as THREE from 'three';

/**
 * Animated DNA double helix with paired nucleotide rungs.
 */
export function buildProceduralDnaHelix(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'procedural_dna_helix_group';
  const helixRig = new THREE.Group();
  helixRig.name = 'dna_helix_rig';
  group.add(helixRig);

  const radius = 0.9;
  const height = 4.4;
  const turns = 2.2;
  const strandMaterials = [
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0369a1',
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.24,
    }),
    new THREE.MeshStandardMaterial({
      color: '#f472b6',
      emissive: '#9d174d',
      emissiveIntensity: 0.48,
      roughness: 0.3,
      metalness: 0.2,
    }),
  ];

  for (let strand = 0; strand < 2; strand++) {
    const phase = strand * Math.PI;
    const points = Array.from({ length: 97 }, (_, index) => {
      const progress = index / 96;
      const angle = progress * turns * Math.PI * 2 + phase;
      return new THREE.Vector3(
        Math.cos(angle) * radius,
        (progress - 0.5) * height,
        Math.sin(angle) * radius,
      );
    });
    const curve = new THREE.CatmullRomCurve3(points);
    helixRig.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 192, 0.075, 10, false), strandMaterials[strand]));
  }

  const rungMaterials = [
    new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#b45309',
      emissiveIntensity: 0.34,
      roughness: 0.38,
      metalness: 0.1,
    }),
    new THREE.MeshStandardMaterial({
      color: '#a3e635',
      emissive: '#4d7c0f',
      emissiveIntensity: 0.32,
      roughness: 0.38,
      metalness: 0.1,
    }),
  ];
  const up = new THREE.Vector3(0, 1, 0);
  for (let index = 0; index < 19; index++) {
    const progress = (index + 0.5) / 19;
    const angle = progress * turns * Math.PI * 2;
    const first = new THREE.Vector3(
      Math.cos(angle) * radius,
      (progress - 0.5) * height,
      Math.sin(angle) * radius,
    );
    const second = new THREE.Vector3(
      Math.cos(angle + Math.PI) * radius,
      first.y,
      Math.sin(angle + Math.PI) * radius,
    );
    const direction = second.clone().sub(first);
    const rung = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, direction.length(), 10),
      rungMaterials[index % rungMaterials.length],
    );
    rung.position.copy(first).add(second).multiplyScalar(0.5);
    rung.quaternion.setFromUnitVectors(up, direction.normalize());
    helixRig.add(rung);
  }

  group.userData.updateProcedural = (timeSec: number) => {
    helixRig.rotation.y = timeSec * 0.32;
    rungMaterials.forEach((material, index) => {
      material.emissiveIntensity = 0.28 + (Math.sin(timeSec * 2.4 + index) + 1) * 0.12;
    });
  };

  return group;
}

/**
 * Animated atom with a clustered nucleus and three electron orbital planes.
 */
export function buildProceduralAtom(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'procedural_atom_group';

  const protons = new THREE.MeshStandardMaterial({
    color: '#fb7185',
    emissive: '#be123c',
    emissiveIntensity: 0.32,
    roughness: 0.35,
  });
  const neutrons = new THREE.MeshStandardMaterial({
    color: '#60a5fa',
    emissive: '#1d4ed8',
    emissiveIntensity: 0.25,
    roughness: 0.38,
  });
  const nucleonGeometry = new THREE.SphereGeometry(0.29, 20, 16);
  const nucleonPositions = [
    [-0.22, 0.12, 0.08],
    [0.18, 0.19, -0.12],
    [-0.12, -0.2, -0.12],
    [0.2, -0.15, 0.15],
    [0.02, 0.02, 0.28],
    [-0.27, -0.04, -0.22],
  ] as const;
  nucleonPositions.forEach((position, index) => {
    const nucleon = new THREE.Mesh(nucleonGeometry, index % 2 === 0 ? protons : neutrons);
    nucleon.position.set(position[0], position[1], position[2]);
    group.add(nucleon);
  });

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 24, 18),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
    }),
  );
  group.add(halo);

  const orbitSpecs = [
    { radius: 1.42, speed: 1.5, phase: 0.2, tilt: [0.25, 0.1, 0] as const, color: '#38bdf8' },
    { radius: 1.58, speed: -1.15, phase: 2.3, tilt: [1.05, 0.32, 0.18] as const, color: '#a78bfa' },
    { radius: 1.74, speed: 0.92, phase: 4.1, tilt: [0.4, 1.1, -0.25] as const, color: '#34d399' },
  ];
  const orbiters = orbitSpecs.map((spec) => {
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.set(spec.tilt[0], spec.tilt[1], spec.tilt[2]);
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(spec.radius, 0.012, 8, 80),
      new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.42 }),
    );
    orbitGroup.add(orbit);

    const electron = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 12),
      new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: spec.color,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      }),
    );
    orbitGroup.add(electron);
    group.add(orbitGroup);
    return { electron, ...spec };
  });

  group.userData.updateProcedural = (timeSec: number) => {
    halo.scale.setScalar(1 + Math.sin(timeSec * 2.2) * 0.045);
    for (const orbiter of orbiters) {
      const angle = orbiter.phase + timeSec * orbiter.speed;
      orbiter.electron.position.set(
        Math.cos(angle) * orbiter.radius,
        Math.sin(angle) * orbiter.radius,
        0,
      );
    }
  };

  return group;
}
