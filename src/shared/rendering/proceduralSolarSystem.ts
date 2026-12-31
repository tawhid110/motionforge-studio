import * as THREE from 'three';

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
