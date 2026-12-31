import * as THREE from 'three';

function createEyeballIrisTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const cx = 256;
  const cy = 256;

  const bg = ctx.createRadialGradient(cx, cy, 48, cx, cy, 248);
  bg.addColorStop(0, '#09111a');
  bg.addColorStop(0.24, '#0c2a42');
  bg.addColorStop(0.42, '#1d6fa3');
  bg.addColorStop(0.68, '#38bdf8');
  bg.addColorStop(0.86, '#154d75');
  bg.addColorStop(1, '#0b1826');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Radial iris stroma fibers
  for (let i = 0; i < 180; i++) {
    const angle = (i / 180) * Math.PI * 2;
    const innerR = 64 + (i % 5) * 6;
    const outerR = 235 - (i % 7) * 5;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(186, 230, 253, 0.35)' : 'rgba(14, 116, 144, 0.38)';
    ctx.lineWidth = i % 4 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
    ctx.lineTo(cx + Math.cos(angle + 0.03) * outerR, cy + Math.sin(angle + 0.03) * outerR);
    ctx.stroke();
  }

  // Collarette golden ring
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 116, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScleraTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e7edf4';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle anatomical micro-capillaries near posterior hemisphere
  for (let i = 0; i < 36; i++) {
    ctx.strokeStyle = 'rgba(217, 94, 94, 0.18)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    const startX = (i * 29) % 512;
    const startY = 20 + ((i * 53) % 210);
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(startX + 18, startY - 12, startX + 34, startY + 14, startX + 54, startY - 4);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 8-part composite procedural anatomical Human Eyeball with animated pupil dilation and converging light rays.
 */
export function buildProceduralEyeball(isSoftwareGl: boolean, accentHex = '#38bdf8'): THREE.Group {
  const group = new THREE.Group();
  group.name = 'procedural_eyeball_group';

  const scleraTex = createScleraTexture();
  const irisTex = createEyeballIrisTexture();

  // 1. Primary Sclera Globe with anatomically open anterior corneal aperture
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: scleraTex,
    roughness: 0.42,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const scleraGeo = new THREE.SphereGeometry(1.18, 36, 28, 0, Math.PI * 2, 0.5, Math.PI - 0.5);
  scleraGeo.rotateX(Math.PI / 2);
  const scleraMesh = new THREE.Mesh(scleraGeo, scleraMat);
  scleraMesh.name = 'sclera';
  group.add(scleraMesh);

  // 2. Iris Disc seated flush inside the anterior aperture
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: irisTex,
    roughness: 0.3,
    metalness: 0.08,
  });
  const irisMesh = new THREE.Mesh(new THREE.CircleGeometry(0.57, 40), irisMat);
  irisMesh.position.set(0, 0, 1.04);
  irisMesh.name = 'iris';
  group.add(irisMesh);

  // 3. Dynamic Pupil Aperture
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x05070c,
    roughness: 0.1,
    metalness: 0.12,
  });
  const pupilMesh = new THREE.Mesh(new THREE.CircleGeometry(0.24, 32), pupilMat);
  pupilMesh.position.set(0, 0, 1.055);
  pupilMesh.name = 'pupil_aperture';
  group.add(pupilMesh);

  // 4. Translucent Corneal Dome
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#dbeafe'),
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.16 : 0.88,
    depthWrite: false,
  });
  const corneaGeo = new THREE.SphereGeometry(0.64, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.46);
  corneaGeo.rotateX(Math.PI / 2);
  const corneaMesh = new THREE.Mesh(corneaGeo, corneaMat);
  corneaMesh.position.set(0, 0, 0.78);
  corneaMesh.renderOrder = 3;
  corneaMesh.name = 'cornea_dome';
  group.add(corneaMesh);

  // 5. Limbal Accent Ring
  const limbalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.25,
    metalness: 0.35,
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.2,
  });
  const limbalRing = new THREE.Mesh(new THREE.TorusGeometry(0.568, 0.028, 14, 48), limbalMat);
  limbalRing.position.set(0, 0, 1.045);
  group.add(limbalRing);

  // 6. Crystalline Lens (interior cutaway ring visible from side/oblique view)
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.14,
    metalness: 0.1,
    transparent: true,
    opacity: 0.65,
  });
  const lensMesh = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 18), lensMat);
  lensMesh.scale.set(1, 1, 0.42);
  lensMesh.position.set(0, 0, 0.62);
  group.add(lensMesh);

  // 7. Posterior Optic Nerve Stalk (curved TubeGeometry)
  const nerveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, -1.1),
    new THREE.Vector3(0.08, -0.1, -1.55),
    new THREE.Vector3(0.24, -0.18, -2.05),
  ]);
  const nerveMat = new THREE.MeshStandardMaterial({
    color: 0xd9a07e,
    roughness: 0.65,
    metalness: 0.04,
  });
  const nerveMesh = new THREE.Mesh(new THREE.TubeGeometry(nerveCurve, 18, 0.22, 16, false), nerveMat);
  nerveMesh.name = 'optic_nerve';
  group.add(nerveMesh);

  // 8. Converging Incident Light Rays (animated via userData)
  const raysGroup = new THREE.Group();
  raysGroup.name = 'light_rays_group';
  const rayMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    transparent: true,
    opacity: 0.78,
  });
  const rayOffsets = [
    [-0.24, 0.14],
    [0.24, 0.14],
    [0, -0.22],
  ];
  for (const [rx, ry] of rayOffsets) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rx * 2.2, ry * 2.2, 2.75),
      new THREE.Vector3(rx * 0.8, ry * 0.8, 1.32),
      new THREE.Vector3(0, 0, 0.75),
    ]);
    const ray = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.018, 8, false), rayMat);
    raysGroup.add(ray);
  }
  group.add(raysGroup);

  group.userData.updateProcedural = (timeSec: number, customParam = 0.5) => {
    const dilation = 0.72 + Math.sin(timeSec * 1.8) * 0.28 * customParam;
    pupilMesh.scale.set(dilation, dilation, 1);
    raysGroup.visible = customParam >= 0.6;
    if (raysGroup.visible) {
      raysGroup.position.z = Math.sin(timeSec * 3.0) * 0.06;
    }
  };

  return group;
}

function createPlanetCanvasTexture(baseHex: string, stripeHex: string, detailHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 128);

  for (let y = 0; y < 128; y += 10) {
    ctx.fillStyle = y % 20 === 0 ? stripeHex : detailHex;
    ctx.globalAlpha = 0.32;
    ctx.fillRect(0, y, 256, 5);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 10-part composite Solar System with Sun, planetary orbits, banded gas giants, Saturn rings, and instanced starfield.
 */
export function buildProceduralSolarSystem(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'procedural_solar_system_group';

  // 1. Sun Core + Glow Shell
  const sunTex = createPlanetCanvasTexture('#f97316', '#facc15', '#fb923c');
  const sunMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sunTex,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.35,
    roughness: 0.35,
  });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.95, 32, 24), sunMat);
  group.add(sun);

  const coronaMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const corona = new THREE.Mesh(new THREE.SphereGeometry(1.18, 24, 18), coronaMat);
  group.add(corona);

  // 2. Planets & Orbit Rings
  interface PlanetEntry {
    pivot: THREE.Group;
    mesh: THREE.Mesh;
    speed: number;
    phase: number;
  }

  const planetSpecs = [
    { name: 'Mercury', r: 1.55, size: 0.13, speed: 1.65, phase: 0.2, colors: ['#9ca3af', '#6b7280', '#d1d5db'], ring: false },
    { name: 'Venus', r: 2.15, size: 0.2, speed: 1.15, phase: 1.6, colors: ['#eab308', '#ca8a04', '#fef08a'], ring: false },
    { name: 'Earth', r: 2.85, size: 0.24, speed: 0.85, phase: 2.8, colors: ['#2563eb', '#16a34a', '#93c5fd'], ring: false },
    { name: 'Mars', r: 3.5, size: 0.18, speed: 0.65, phase: 4.1, colors: ['#dc2626', '#991b1b', '#f97316'], ring: false },
    { name: 'Jupiter', r: 4.55, size: 0.44, speed: 0.42, phase: 5.2, colors: ['#d97706', '#92400e', '#fde68a'], ring: false },
    { name: 'Saturn', r: 5.75, size: 0.36, speed: 0.28, phase: 0.9, colors: ['#ca8a04', '#a16207', '#fef9c3'], ring: true },
  ];

  const entries: PlanetEntry[] = [];
  const orbitMat = new THREE.MeshBasicMaterial({
    color: 0x334155,
    transparent: true,
    opacity: 0.45,
  });

  for (const spec of planetSpecs) {
    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(spec.r, 0.012, 8, 72), orbitMat);
    orbitRing.rotation.x = Math.PI / 2;
    group.add(orbitRing);

    const pivot = new THREE.Group();
    const tex = createPlanetCanvasTexture(spec.colors[0], spec.colors[1], spec.colors[2]);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      roughness: 0.62,
      metalness: 0.05,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(spec.size, 24, 18), mat);
    mesh.position.x = spec.r;
    pivot.add(mesh);

    if (spec.ring) {
      const saturnRing = new THREE.Mesh(
        new THREE.RingGeometry(spec.size * 1.35, spec.size * 2.25, 36),
        new THREE.MeshStandardMaterial({
          color: 0xe5d29f,
          side: THREE.DoubleSide,
          roughness: 0.7,
          transparent: true,
          opacity: 0.82,
        }),
      );
      saturnRing.rotation.x = Math.PI * 0.38;
      mesh.add(saturnRing);
    }

    if (spec.name === 'Earth') {
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.85 }),
      );
      moon.position.set(0.42, 0.06, 0);
      mesh.add(moon);
    }

    group.add(pivot);
    entries.push({ pivot, mesh, speed: spec.speed, phase: spec.phase });
  }

  // 3. Instanced Background Starfield (frustumCulled = false so stars stay visible on camera orbit)
  const starCount = 180;
  const starGeo = new THREE.SphereGeometry(0.035, 6, 6);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
  stars.frustumCulled = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < starCount; i++) {
    const theta = (i * 2.39996) % (Math.PI * 2);
    const phi = Math.acos(1 - (2 * (i + 0.5)) / starCount);
    const dist = 12 + (i % 7) * 1.4;
    dummy.position.set(
      dist * Math.sin(phi) * Math.cos(theta),
      dist * Math.cos(phi),
      dist * Math.sin(phi) * Math.sin(theta),
    );
    const s = 0.65 + (i % 4) * 0.25;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    stars.setMatrixAt(i, dummy.matrix);
  }
  stars.instanceMatrix.needsUpdate = true;
  group.add(stars);

  group.userData.updateProcedural = (timeSec: number, speedMult = 1.0) => {
    sun.rotation.y = timeSec * 0.22;
    corona.scale.setScalar(1 + Math.sin(timeSec * 2.2) * 0.03);
    for (const item of entries) {
      item.pivot.rotation.y = item.phase + timeSec * item.speed * speedMult;
      item.mesh.rotation.y = timeSec * 0.9;
    }
  };

  return group;
}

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
