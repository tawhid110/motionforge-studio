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
