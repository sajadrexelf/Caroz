import * as THREE from 'three';

export type ShowroomBodyType = 'SEDAN' | 'SUV' | 'SPORTS';

export interface ShowroomPaintFinish {
  id: string;
  label: string;
  hex: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
}

export const SHOWROOM_PAINTS: ShowroomPaintFinish[] = [
  { id: 'obsidian', label: 'مشکی ابسیدین', hex: 0x1a1d24, metalness: 0.78, roughness: 0.22, clearcoat: 1.0 },
  { id: 'graphite', label: 'نوک‌مدادی متالیک', hex: 0x434a54, metalness: 0.85, roughness: 0.18, clearcoat: 1.0 },
  { id: 'silver', label: 'نقره‌ای تیتانیوم', hex: 0xc2c8d0, metalness: 0.9, roughness: 0.16, clearcoat: 1.0 },
  { id: 'pearl', label: 'سفید صدفی', hex: 0xeae8e3, metalness: 0.35, roughness: 0.24, clearcoat: 0.95 },
  { id: 'amber', label: 'نارنجی متالیک کاروز', hex: 0xd96b1f, metalness: 0.8, roughness: 0.2, clearcoat: 1.0 },
];

export interface ShowroomBuildResult {
  group: THREE.Group;
  paintMaterial: THREE.MeshPhysicalMaterial;
  wheels: THREE.Object3D[];
  dispose: () => void;
}

function createBrushedFloorTextures(maxAnisotropy: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;
  cctx.fillStyle = '#1d1f22';
  cctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 22 + Math.floor(Math.random() * 18);
    cctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    cctx.fillRect(x, y, 2, 2);
  }
  cctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  cctx.lineWidth = 2;
  cctx.strokeRect(1, 1, size - 2, size - 2);
  cctx.beginPath();
  cctx.moveTo(size / 2, 0);
  cctx.lineTo(size / 2, size);
  cctx.moveTo(0, size / 2);
  cctx.lineTo(size, size / 2);
  cctx.stroke();

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(6, 6);
  colorMap.anisotropy = maxAnisotropy;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#5a5a5a';
  rctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 4000; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 4 + Math.random() * 18;
    const v = 60 + Math.floor(Math.random() * 55);
    rctx.fillStyle = `rgb(${v},${v},${v})`;
    rctx.fillRect(x, y, w, 2);
  }
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 6);
  roughnessMap.anisotropy = maxAnisotropy;

  return { colorMap, roughnessMap };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.49);
  grad.addColorStop(0, 'rgba(0,0,0,0.88)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createShowroomStage(maxAnisotropy: number) {
  const group = new THREE.Group();
  const { colorMap, roughnessMap } = createBrushedFloorTextures(maxAnisotropy);
  const disposables: Array<{ dispose: () => void }> = [colorMap, roughnessMap];

  const floorGeo = new THREE.PlaneGeometry(46, 46);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: colorMap,
    roughnessMap,
    roughness: 0.4,
    metalness: 0.25,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.14;
  floor.receiveShadow = true;
  group.add(floor);
  disposables.push(floorGeo, floorMat);

  // Elevated turntable plinth (top surface sits strictly at y = 0)
  const plinthGeo = new THREE.CylinderGeometry(3.48, 3.66, 0.14, 72);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x191a1d,
    roughness: 0.26,
    metalness: 0.58,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -0.07;
  plinth.receiveShadow = true;
  group.add(plinth);
  disposables.push(plinthGeo, plinthMat);

  // Glowing warm orange perimeter accent ring
  const ringGeo = new THREE.TorusGeometry(3.55, 0.022, 16, 96);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xff8c32,
    emissive: 0xff8c32,
    emissiveIntensity: 1.45,
    roughness: 0.3,
    metalness: 0.1,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.015;
  group.add(ring);
  disposables.push(ringGeo, ringMat);

  // Curved dark showroom backdrop wall + vertical architectural fins
  const wallGeo = new THREE.CylinderGeometry(14, 14, 7.2, 64, 1, true, Math.PI * 0.42, Math.PI * 1.16);
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x17181b,
    roughness: 0.85,
    metalness: 0.1,
    side: THREE.BackSide,
  });
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.y = 3.4;
  group.add(wall);
  disposables.push(wallGeo, wallMat);

  // Subtle horizontal orange architectural cove light strip visible along rear wall
  const coveGeo = new THREE.TorusGeometry(13.55, 0.045, 8, 64, Math.PI * 0.92);
  const coveMat = new THREE.MeshStandardMaterial({
    color: 0xff8c32,
    emissive: 0xff8c32,
    emissiveIntensity: 1.55,
  });
  const cove = new THREE.Mesh(coveGeo, coveMat);
  cove.rotation.x = Math.PI / 2;
  cove.rotation.z = Math.PI * 0.04;
  cove.position.y = 1.65;
  group.add(cove);

  // Thin lower rear architectural baseboard light
  const baseLightGeo = new THREE.TorusGeometry(13.55, 0.025, 8, 64, Math.PI * 0.92);
  const baseLight = new THREE.Mesh(baseLightGeo, coveMat);
  baseLight.rotation.x = Math.PI / 2;
  baseLight.rotation.z = Math.PI * 0.04;
  baseLight.position.y = 0.05;
  group.add(baseLight);
  disposables.push(coveGeo, coveMat, baseLightGeo);

  // Architectural wall ribs (instanced flush against curved wall)
  const ribGeo = new THREE.BoxGeometry(0.18, 7.0, 0.28);
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x24262b,
    roughness: 0.68,
    metalness: 0.25,
  });
  const ribCount = 24;
  const ribs = new THREE.InstancedMesh(ribGeo, ribMat, ribCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i += 1) {
    const angle = Math.PI * 0.08 + (i / (ribCount - 1)) * Math.PI * 0.84;
    const radius = 13.7;
    dummy.position.set(Math.cos(angle) * radius, 3.35, -Math.sin(angle) * radius);
    dummy.rotation.set(0, -angle + Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ribs.setMatrixAt(i, dummy.matrix);
  }
  ribs.instanceMatrix.needsUpdate = true;
  ribs.computeBoundingSphere();
  group.add(ribs);
  disposables.push(ribGeo, ribMat);

  return {
    group,
    dispose: () => {
      for (const item of disposables) item.dispose();
    },
  };
}

function buildWheelAssembly(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  discMat: THREE.Material,
  caliperMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const wheel = new THREE.Group();

  const halfW = width / 2;
  const innerR = radius * 0.68;
  const pts = [
    new THREE.Vector2(innerR, -halfW * 0.86),
    new THREE.Vector2(radius * 0.94, -halfW),
    new THREE.Vector2(radius, -halfW * 0.72),
    new THREE.Vector2(radius, halfW * 0.72),
    new THREE.Vector2(radius * 0.94, halfW),
    new THREE.Vector2(innerR, halfW * 0.86),
    new THREE.Vector2(innerR, -halfW * 0.86),
  ];
  const tireGeo = new THREE.LatheGeometry(pts, 36);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wheel.add(tire);
  disposables.push(tireGeo);

  // Outer alloy barrel lip (protruding clearly on +X side)
  const barrelGeo = new THREE.TorusGeometry(innerR * 0.98, 0.018, 12, 36);
  barrelGeo.rotateY(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, rimMat);
  barrel.position.x = halfW * 0.86;
  wheel.add(barrel);
  disposables.push(barrelGeo);

  // Inner dark wheel drum so spokes pop with depth
  const drumGeo = new THREE.CylinderGeometry(innerR * 0.96, innerR * 0.96, width * 0.7, 28);
  drumGeo.rotateZ(Math.PI / 2);
  const drumMat = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.75, metalness: 0.35 });
  const drum = new THREE.Mesh(drumGeo, drumMat);
  drum.position.x = -0.02;
  wheel.add(drum);
  disposables.push(drumGeo, drumMat);

  // Center metallic hub cap
  const hubGeo = new THREE.CylinderGeometry(innerR * 0.24, innerR * 0.26, 0.06, 20);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, rimMat);
  hub.position.x = halfW * 0.84;
  wheel.add(hub);
  disposables.push(hubGeo);

  // 10 crisp sculpted alloy spokes (on outer face +X)
  const spokeGeo = new THREE.BoxGeometry(0.028, innerR * 0.92, 0.03);
  for (let i = 0; i < 10; i += 1) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    const angle = (i / 10) * Math.PI * 2;
    spoke.position.set(halfW * 0.78, Math.cos(angle) * innerR * 0.48, Math.sin(angle) * innerR * 0.48);
    spoke.rotation.x = angle;
    wheel.add(spoke);
  }
  disposables.push(spokeGeo);

  // Perforated brake disc + signature caroz orange brake caliper
  const discGeo = new THREE.CylinderGeometry(innerR * 0.7, innerR * 0.7, 0.03, 24);
  discGeo.rotateZ(Math.PI / 2);
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.position.x = halfW * 0.48;
  wheel.add(disc);
  disposables.push(discGeo);

  const caliperGeo = new THREE.BoxGeometry(0.065, innerR * 0.4, innerR * 0.22);
  const caliper = new THREE.Mesh(caliperGeo, caliperMat);
  caliper.position.set(halfW * 0.56, 0.04, innerR * 0.54);
  wheel.add(caliper);
  disposables.push(caliperGeo);

  return wheel;
}

function getProfileShape(bodyType: ShowroomBodyType) {
  const body = new THREE.Shape();
  const cabin = new THREE.Shape();

  if (bodyType === 'SUV') {
    body.moveTo(-2.18, 0.36);
    body.lineTo(2.16, 0.36);
    body.quadraticCurveTo(2.3, 0.4, 2.28, 0.76);
    body.lineTo(2.14, 1.04);
    body.lineTo(1.16, 1.1);
    body.lineTo(-1.86, 1.1);
    body.quadraticCurveTo(-2.22, 1.06, -2.26, 0.74);
    body.lineTo(-2.18, 0.36);

    cabin.moveTo(-1.96, 1.06);
    cabin.lineTo(1.06, 1.06);
    cabin.lineTo(0.42, 1.66);
    cabin.lineTo(-1.66, 1.64);
    cabin.lineTo(-1.96, 1.06);

    return {
      bodyShape: body,
      cabinShape: cabin,
      bodyWidth: 1.72,
      cabinWidth: 1.54,
      frontZ: 2.34,
      rearZ: -2.32,
      wheelRadius: 0.42,
      wheelBase: 1.42,
      trackHalf: 0.99,
      groundClearance: 0.36,
      grilleY: 0.72,
      grilleZ: 2.31,
      headlightY: 0.86,
      headlightZ: 2.22,
      headlightPitch: -0.22,
      taillightY: 0.96,
      roofY: 1.72,
      roofLen: 2.08,
      roofZ: -0.62,
    };
  }

  if (bodyType === 'SPORTS') {
    body.moveTo(-2.12, 0.22);
    body.lineTo(2.12, 0.2);
    body.quadraticCurveTo(2.32, 0.26, 2.28, 0.5);
    body.quadraticCurveTo(1.95, 0.74, 1.24, 0.8);
    body.lineTo(-1.32, 0.84);
    body.quadraticCurveTo(-2.08, 0.82, -2.22, 0.56);
    body.lineTo(-2.12, 0.22);

    cabin.moveTo(-1.52, 0.78);
    cabin.lineTo(0.88, 0.76);
    cabin.quadraticCurveTo(0.28, 1.24, -0.34, 1.24);
    cabin.quadraticCurveTo(-1.14, 1.2, -1.52, 0.78);

    return {
      bodyShape: body,
      cabinShape: cabin,
      bodyWidth: 1.68,
      cabinWidth: 1.4,
      frontZ: 2.34,
      rearZ: -2.28,
      wheelRadius: 0.36,
      wheelBase: 1.32,
      trackHalf: 0.98,
      groundClearance: 0.22,
      grilleY: 0.36,
      grilleZ: 2.33,
      headlightY: 0.51,
      headlightZ: 2.23,
      headlightPitch: -0.38,
      taillightY: 0.68,
      roofY: 1.28,
      roofLen: 0.96,
      roofZ: -0.28,
    };
  }

  // Executive SEDAN
  body.moveTo(-2.22, 0.26);
  body.lineTo(2.18, 0.24);
  body.quadraticCurveTo(2.34, 0.3, 2.3, 0.6);
  body.lineTo(2.1, 0.86);
  body.lineTo(1.12, 0.92);
  body.lineTo(-1.42, 0.94);
  body.lineTo(-2.14, 0.88);
  body.quadraticCurveTo(-2.32, 0.8, -2.3, 0.52);
  body.lineTo(-2.22, 0.26);

  cabin.moveTo(-1.52, 0.89);
  cabin.lineTo(1.02, 0.88);
  cabin.lineTo(0.34, 1.4);
  cabin.lineTo(-0.84, 1.4);
  cabin.lineTo(-1.52, 0.89);

  return {
    bodyShape: body,
    cabinShape: cabin,
    bodyWidth: 1.68,
    cabinWidth: 1.44,
    frontZ: 2.35,
    rearZ: -2.36,
    wheelRadius: 0.37,
    wheelBase: 1.42,
    trackHalf: 0.98,
    groundClearance: 0.26,
    grilleY: 0.5,
    grilleZ: 2.34,
    headlightY: 0.61,
    headlightZ: 2.27,
    headlightPitch: -0.28,
    taillightY: 0.74,
    roofY: 1.45,
    roofLen: 1.24,
    roofZ: -0.25,
  };
}

export function buildVehicleModel(
  bodyType: ShowroomBodyType,
  paint: ShowroomPaintFinish,
): ShowroomBuildResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const profile = getProfileShape(bodyType);
  const fullBodyW = profile.bodyWidth + 0.16; // includes bevel thickness

  const paintMaterial = new THREE.MeshPhysicalMaterial({
    color: paint.hex,
    metalness: paint.metalness,
    roughness: paint.roughness,
    clearcoat: paint.clearcoat,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.25,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x16171a,
    roughness: 0.64,
    metalness: 0.3,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd4d9df,
    roughness: 0.18,
    metalness: 0.96,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1119,
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.7,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18191b,
    roughness: 0.88,
    metalness: 0.05,
  });

  const discMat = new THREE.MeshStandardMaterial({
    color: 0x767c85,
    roughness: 0.36,
    metalness: 0.85,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xff8c32,
    roughness: 0.28,
    metalness: 0.48,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    emissive: 0xdbeeff,
    emissiveIntensity: 3.0,
    roughness: 0.08,
  });

  const drlAmberMat = new THREE.MeshStandardMaterial({
    color: 0xffb366,
    emissive: 0xff8c32,
    emissiveIntensity: 2.2,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xd81b44,
    emissive: 0xf43f5e,
    emissiveIntensity: 2.4,
    roughness: 0.16,
  });

  disposables.push(
    paintMaterial,
    trimMat,
    chromeMat,
    glassMat,
    tireMat,
    discMat,
    caliperMat,
    headlightMat,
    drlAmberMat,
    taillightMat,
  );

  // 1. Primary sculpted body hull (oriented facing +Z)
  const bodyGeo = new THREE.ExtrudeGeometry(profile.bodyShape, {
    depth: profile.bodyWidth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 5,
    curveSegments: 24,
  });
  bodyGeo.translate(0, 0, -profile.bodyWidth / 2);
  bodyGeo.rotateY(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, paintMaterial);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);
  disposables.push(bodyGeo);

  // 2. Sculpted cabin greenhouse glass
  const cabinGeo = new THREE.ExtrudeGeometry(profile.cabinShape, {
    depth: profile.cabinWidth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 4,
  });
  cabinGeo.translate(0, 0, -profile.cabinWidth / 2);
  cabinGeo.rotateY(-Math.PI / 2);
  const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
  cabinMesh.castShadow = true;
  group.add(cabinMesh);
  disposables.push(cabinGeo);

  // Roof painted panel
  const roofGeo = new THREE.BoxGeometry(profile.cabinWidth * 0.96, 0.05, profile.roofLen);
  const roofMesh = new THREE.Mesh(roofGeo, paintMaterial);
  roofMesh.position.set(0, profile.roofY, profile.roofZ);
  roofMesh.castShadow = true;
  group.add(roofMesh);
  disposables.push(roofGeo);

  // 3. Lower matte splitter, rocker side skirts & rear diffuser (tucked cleanly under hull)
  const skirtGeo = new THREE.BoxGeometry(fullBodyW + 0.02, 0.07, profile.wheelBase * 1.65);
  const skirtMesh = new THREE.Mesh(skirtGeo, trimMat);
  skirtMesh.position.set(0, profile.groundClearance + 0.015, 0);
  skirtMesh.castShadow = true;
  group.add(skirtMesh);
  disposables.push(skirtGeo);

  const frontLipGeo = new THREE.BoxGeometry(fullBodyW - 0.02, 0.055, 0.2);
  const frontLip = new THREE.Mesh(frontLipGeo, trimMat);
  frontLip.position.set(0, profile.groundClearance - 0.005, profile.frontZ - 0.14);
  group.add(frontLip);
  disposables.push(frontLipGeo);

  const rearDiffuserGeo = new THREE.BoxGeometry(fullBodyW - 0.02, 0.095, 0.2);
  const rearDiffuser = new THREE.Mesh(rearDiffuserGeo, trimMat);
  rearDiffuser.position.set(0, profile.groundClearance + 0.025, profile.rearZ + 0.1);
  group.add(rearDiffuser);
  disposables.push(rearDiffuserGeo);

  // Twin chrome exhaust tips
  const exhaustGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.14, 18);
  exhaustGeo.rotateX(Math.PI / 2);
  for (const side of [-0.56, 0.56]) {
    const ex = new THREE.Mesh(exhaustGeo, chromeMat);
    ex.position.set(side, profile.groundClearance + 0.03, profile.rearZ - 0.02);
    group.add(ex);
  }
  disposables.push(exhaustGeo);

  // 4. Exterior Front Grille (flush with nose slope + chrome surround + vertical slats)
  const grilleW = bodyType === 'SPORTS' ? 0.92 : 0.84;
  const grilleH = bodyType === 'SUV' ? 0.3 : 0.19;
  const grilleGroup = new THREE.Group();
  grilleGroup.position.set(0, profile.grilleY, profile.grilleZ);
  grilleGroup.rotation.x = profile.headlightPitch * 0.2;

  const grilleFrameGeo = new THREE.BoxGeometry(grilleW + 0.05, grilleH + 0.045, 0.12);
  const grilleFrame = new THREE.Mesh(grilleFrameGeo, chromeMat);
  grilleGroup.add(grilleFrame);

  const grilleGeo = new THREE.BoxGeometry(grilleW, grilleH, 0.13);
  const grille = new THREE.Mesh(grilleGeo, trimMat);
  grille.position.z = 0.008;
  grilleGroup.add(grille);

  const slatGeo = new THREE.BoxGeometry(0.018, grilleH * 0.86, 0.024);
  for (let i = -4; i <= 4; i += 1) {
    const slat = new THREE.Mesh(slatGeo, chromeMat);
    slat.position.set(i * 0.084, 0, 0.072);
    grilleGroup.add(slat);
  }
  group.add(grilleGroup);
  disposables.push(grilleFrameGeo, grilleGeo, slatGeo);

  // 5. Recessed angled LED Headlights & Amber DRL signature blades (flush inside front fascia)
  const hlHousingGeo = new THREE.BoxGeometry(0.36, 0.088, 0.28);
  const hlBladeGeo = new THREE.BoxGeometry(0.32, 0.036, 0.032);
  const drlGeo = new THREE.BoxGeometry(0.3, 0.016, 0.032);
  for (const side of [-1, 1]) {
    const hlGroup = new THREE.Group();
    hlGroup.position.set(side * 0.57, profile.headlightY, profile.headlightZ);
    hlGroup.rotation.order = 'YXZ';
    hlGroup.rotation.y = side * -0.18;
    hlGroup.rotation.x = profile.headlightPitch;

    const housing = new THREE.Mesh(hlHousingGeo, trimMat);
    housing.position.z = -0.065;
    hlGroup.add(housing);

    const blade = new THREE.Mesh(hlBladeGeo, headlightMat);
    blade.position.set(0, 0.012, 0.072);
    hlGroup.add(blade);

    const drl = new THREE.Mesh(drlGeo, drlAmberMat);
    drl.position.set(0, -0.024, 0.074);
    hlGroup.add(drl);

    group.add(hlGroup);
  }
  disposables.push(hlHousingGeo, hlBladeGeo, drlGeo);

  // 6. Full-width OLED taillight bar on rear face
  const tlGeo = new THREE.BoxGeometry(fullBodyW * 0.88, 0.07, 0.1);
  const taillight = new THREE.Mesh(tlGeo, taillightMat);
  taillight.position.set(0, profile.taillightY, profile.rearZ - 0.02);
  group.add(taillight);
  disposables.push(tlGeo);

  // 7. Side mirrors & metallic door handles
  const mirrorGeo = new THREE.BoxGeometry(0.24, 0.095, 0.18);
  const handleGeo = new THREE.BoxGeometry(0.04, 0.035, 0.18);
  for (const side of [-1, 1]) {
    const mirror = new THREE.Mesh(mirrorGeo, paintMaterial);
    mirror.position.set(side * (fullBodyW * 0.56), profile.groundClearance + (bodyType === 'SUV' ? 0.82 : 0.7), 0.72);
    group.add(mirror);

    const handleF = new THREE.Mesh(handleGeo, chromeMat);
    handleF.position.set(side * (fullBodyW * 0.5 + 0.01), profile.groundClearance + (bodyType === 'SUV' ? 0.58 : 0.5), 0.12);
    group.add(handleF);
  }
  disposables.push(mirrorGeo, handleGeo);

  // 8. Body-specific accent: SUV roof rails or Sports rear GT wing
  if (bodyType === 'SUV') {
    const railGeo = new THREE.BoxGeometry(0.055, 0.048, 1.9);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, chromeMat);
      rail.position.set(side * 0.62, profile.roofY + 0.05, profile.roofZ);
      group.add(rail);
    }
    disposables.push(railGeo);
  } else if (bodyType === 'SPORTS') {
    const wingGeo = new THREE.BoxGeometry(1.66, 0.04, 0.28);
    const wing = new THREE.Mesh(wingGeo, trimMat);
    wing.position.set(0, 1.03, -2.02);
    group.add(wing);
    const strutGeo = new THREE.BoxGeometry(0.045, 0.22, 0.12);
    for (const side of [-0.46, 0.46]) {
      const strut = new THREE.Mesh(strutGeo, trimMat);
      strut.position.set(side, 0.91, -2.02);
      group.add(strut);
    }
    disposables.push(wingGeo, strutGeo);
  }

  // 9. Four detailed lathe wheels seated flush on y = 0, outside body bevel
  const wheels: THREE.Object3D[] = [];
  const wheelCoords: Array<[number, number]> = [
    [-profile.trackHalf, profile.wheelBase],
    [profile.trackHalf, profile.wheelBase],
    [-profile.trackHalf, -profile.wheelBase],
    [profile.trackHalf, -profile.wheelBase],
  ];
  for (const [wx, wz] of wheelCoords) {
    const w = buildWheelAssembly(profile.wheelRadius, 0.3, tireMat, chromeMat, discMat, caliperMat, disposables);
    w.position.set(wx, profile.wheelRadius, wz);
    if (wx < 0) w.rotation.y = Math.PI;
    group.add(w);
    wheels.push(w);
  }

  // 10. Flared wheel arch trim brows
  const archGeo = new THREE.TorusGeometry(profile.wheelRadius + 0.06, 0.032, 8, 20, Math.PI);
  archGeo.rotateY(Math.PI / 2);
  for (const [wx, wz] of wheelCoords) {
    const arch = new THREE.Mesh(archGeo, trimMat);
    arch.position.set(wx + (wx > 0 ? 0.02 : -0.02), profile.wheelRadius, wz);
    group.add(arch);
  }
  disposables.push(archGeo);

  // 11. Soft radial contact shadow plane directly beneath chassis
  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(3.3, 6.0);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  group.add(contactShadow);
  disposables.push(shadowTex, shadowGeo, shadowMat);

  return {
    group,
    paintMaterial,
    wheels,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
