import * as THREE from 'three';
import { ShowroomExperience } from '../data/showroomData';

function createConcreteFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c1118';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete grain
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 14 + Math.floor(Math.random() * 16);
    ctx.fillStyle = `rgb(${v}, ${v + 5}, ${v + 12})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Architectural slab seams
  ctx.strokeStyle = 'rgba(20, 120, 220, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 510);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWeaveTexture(
  baseHex: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const step = 16;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const odd = ((x / step) + (y / step)) % 2 === 0;
      ctx.fillStyle = odd ? 'rgba(255,255,255,0.08)' : accentHex;
      ctx.globalAlpha = odd ? 0.28 : 0.2;
      ctx.fillRect(x + 2, y + 4, step - 4, step - 8);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addContactShadow(
  parent: THREE.Object3D,
  shadowTex: THREE.Texture,
  x: number,
  z: number,
  radius: number
) {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.75,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.015, z);
  parent.add(mesh);
}

function buildPedestal(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  ringColor = 0x1478dc
): THREE.Group {
  const group = new THREE.Group();

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x161f2c,
    roughness: 0.45,
    metalness: 0.35,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: ringColor,
    emissive: ringColor,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.5,
  });
  const topCapMat = new THREE.MeshStandardMaterial({
    color: 0x202b3c,
    roughness: 0.22,
    metalness: 0.65,
  });

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 40),
    baseMat
  );
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(radiusTop + 0.03, 0.024, 12, 48),
    trimMat
  );
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = height - 0.04;
  group.add(glowRing);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop * 0.96, radiusTop * 0.98, 0.05, 40),
    topCapMat
  );
  cap.position.y = height + 0.025;
  cap.receiveShadow = true;
  group.add(cap);

  return group;
}

function buildSportswearPavilion(
  scene: THREE.Scene,
  weaveTex: THREE.Texture,
  shadowTex: THREE.Texture,
  animatedTargets: THREE.Object3D[]
) {
  // Architectural ceiling & glowing structural ribs
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x1a2434,
    roughness: 0.5,
    metalness: 0.7,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x1478dc,
    emissive: 0x1478dc,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });

  for (let i = -2; i <= 2; i++) {
    const zPos = i * 5.2 - 2.0;
    const leftCol = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 0.45), ribMat);
    leftCol.position.set(-12.5, 3.6, zPos);
    leftCol.castShadow = true;
    scene.add(leftCol);

    const rightCol = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 0.45), ribMat);
    rightCol.position.set(12.5, 3.6, zPos);
    rightCol.castShadow = true;
    scene.add(rightCol);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.35, 0.35), ribMat);
    beam.position.set(0, 7.1, zPos);
    scene.add(beam);

    const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(18, 0.06, 0.08), ledMat);
    lightStrip.position.set(0, 6.88, zPos);
    scene.add(lightStrip);
  }

  // Central PAIHO Showroom floor medallion
  const centerDisc = new THREE.Mesh(
    new THREE.RingGeometry(1.8, 2.05, 64),
    new THREE.MeshBasicMaterial({ color: 0x1478dc, side: THREE.DoubleSide })
  );
  centerDisc.rotation.x = -Math.PI / 2;
  centerDisc.position.set(0, 0.025, 2.2);
  scene.add(centerDisc);

  // Back architectural feature wall
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(25, 7.2, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x0e1522, roughness: 0.75, metalness: 0.2 })
  );
  backWall.position.set(0, 3.6, -13.2);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Wall light frame
  const wallAccent = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.1, 0.1), ledMat);
  wallAccent.position.set(0, 4.6, -12.95);
  scene.add(wallAccent);

  const knitMat = new THREE.MeshStandardMaterial({
    map: weaveTex,
    roughness: 0.65,
    metalness: 0.1,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xd0dae6,
    roughness: 0.18,
    metalness: 0.92,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x1478dc,
    roughness: 0.3,
    metalness: 0.45,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.38,
    metalness: 0.08,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.55,
    metalness: 0.25,
  });

  // 1. 足球 Football Zone (-6.8, 0, -1.7)
  const footballZone = new THREE.Group();
  footballZone.position.set(-6.8, 0, -1.7);
  footballZone.add(buildPedestal(1.55, 1.75, 0.95));
  addContactShadow(scene, shadowTex, -6.8, -1.7, 2.4);

  const ballGroup = new THREE.Group();
  ballGroup.position.set(0, 1.72, 0);
  const ballCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 2), whiteMat);
  ballCore.castShadow = true;
  ballGroup.add(ballCore);
  const ballGrid = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.568, 1),
    new THREE.MeshStandardMaterial({
      color: 0x1478dc,
      wireframe: true,
      roughness: 0.3,
    })
  );
  ballGroup.add(ballGrid);
  // Stylized football cleat silhouette beside ball
  const cleatSole = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.34), darkMat);
  cleatSole.position.set(0.62, -0.68, 0.35);
  cleatSole.rotation.y = -0.35;
  ballGroup.add(cleatSole);
  const cleatUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.44, 6, 12), knitMat);
  cleatUpper.rotation.z = Math.PI / 2;
  cleatUpper.rotation.y = -0.35;
  cleatUpper.position.set(0.62, -0.52, 0.35);
  ballGroup.add(cleatUpper);

  animatedTargets.push(ballCore);
  footballZone.add(ballGroup);
  scene.add(footballZone);

  // 2. 登山 Mountaineering Zone (6.8, 0, -1.7)
  const hikingZone = new THREE.Group();
  hikingZone.position.set(6.8, 0, -1.7);
  hikingZone.add(buildPedestal(1.55, 1.75, 0.95, 0x38a0ff));
  addContactShadow(scene, shadowTex, 6.8, -1.7, 2.4);

  const hikingExhibit = new THREE.Group();
  hikingExhibit.position.set(0, 1.0, 0);
  // Rugged boot composite (sole + shaft + webbing collar + eyelets)
  const bootSole = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 0.46), darkMat);
  bootSole.position.set(-0.2, 0.12, 0.1);
  bootSole.castShadow = true;
  hikingExhibit.add(bootSole);

  const bootBody = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.42, 0.4), knitMat);
  bootBody.position.set(-0.18, 0.38, 0.1);
  bootBody.castShadow = true;
  hikingExhibit.add(bootBody);

  const bootCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.45, 18), accentMat);
  bootCollar.position.set(0.12, 0.68, 0.1);
  bootCollar.castShadow = true;
  hikingExhibit.add(bootCollar);

  // Carabiner & climbing webbing arch
  const carabiner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 12, 32), metalMat);
  carabiner.position.set(0.45, 0.85, -0.25);
  carabiner.rotation.y = Math.PI / 4;
  animatedTargets.push(carabiner);
  hikingExhibit.add(carabiner);

  hikingZone.add(hikingExhibit);
  scene.add(hikingZone);

  // 3. 瑜珈 Yoga Zone (-6.6, 0, -7.1)
  const yogaZone = new THREE.Group();
  yogaZone.position.set(-6.6, 0, -7.1);
  yogaZone.add(buildPedestal(1.55, 1.75, 0.85, 0x7fc4ff));
  addContactShadow(scene, shadowTex, -6.6, -7.1, 2.4);

  const yogaGroup = new THREE.Group();
  yogaGroup.position.set(0, 0.9, 0);
  // Rolled mat + elastic binding strap + infinity stretch ribbon
  const matRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.35, 28), knitMat);
  matRoll.rotation.z = Math.PI / 2;
  matRoll.position.set(0, 0.24, 0.35);
  matRoll.castShadow = true;
  yogaGroup.add(matRoll);

  const matStrap = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 10, 32), accentMat);
  matStrap.rotation.y = Math.PI / 2;
  matStrap.position.set(-0.32, 0.24, 0.35);
  yogaGroup.add(matStrap);

  const yogaSculpture = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.42, 0.08, 90, 16, 2, 3),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.65 })
  );
  yogaSculpture.position.set(0, 0.98, -0.15);
  yogaSculpture.castShadow = true;
  animatedTargets.push(yogaSculpture);
  yogaGroup.add(yogaSculpture);

  yogaZone.add(yogaGroup);
  scene.add(yogaZone);

  // 4. 越野 Trail Running Zone (6.6, 0, -7.1)
  const trailZone = new THREE.Group();
  trailZone.position.set(6.6, 0, -7.1);
  trailZone.add(buildPedestal(1.65, 1.85, 0.9, 0x1478dc));
  addContactShadow(scene, shadowTex, 6.6, -7.1, 2.5);

  const trailGroup = new THREE.Group();
  trailGroup.position.set(0, 0.95, 0);
  // Trail sneaker composite: lugged midsole + breathable mesh upper + gaiter strap + reflective heel loop
  const trailMidsole = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.2, 0.48), whiteMat);
  trailMidsole.position.set(0, 0.14, 0);
  trailMidsole.castShadow = true;
  trailGroup.add(trailMidsole);

  const trailUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.62, 8, 16), knitMat);
  trailUpper.rotation.z = Math.PI / 2;
  trailUpper.position.set(-0.04, 0.38, 0);
  trailUpper.castShadow = true;
  trailGroup.add(trailUpper);

  const gaiterStrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.035, 10, 28),
    accentMat
  );
  gaiterStrap.rotation.y = Math.PI / 2;
  gaiterStrap.position.set(0.18, 0.44, 0);
  trailGroup.add(gaiterStrap);

  const heelTab = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 10, 20), metalMat);
  heelTab.position.set(0.55, 0.52, 0);
  trailGroup.add(heelTab);

  trailZone.add(trailGroup);
  scene.add(trailZone);
}

function buildStoryExhibit(
  scene: THREE.Scene,
  weaveTex: THREE.Texture,
  shadowTex: THREE.Texture,
  animatedTargets: THREE.Object3D[]
) {
  scene.add(buildPedestal(2.6, 3.0, 0.55));
  addContactShadow(scene, shadowTex, 0, 0, 3.8);

  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0x38a0ff,
    roughness: 0.15,
    metalness: 0.25,
    clearcoat: 1.0,
    emissive: 0x0b5fb8,
    emissiveIntensity: 0.35,
  });
  const loomRingMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.2,
    metalness: 0.9,
  });
  const strandMat = new THREE.MeshStandardMaterial({
    map: weaveTex,
    roughness: 0.45,
    metalness: 0.25,
  });

  // Helical woven textile sculpture
  const sculpture = new THREE.Group();
  sculpture.position.set(0, 2.2, 0);

  const coreSphere = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 2), coreMat);
  coreSphere.castShadow = true;
  sculpture.add(coreSphere);

  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.45 + i * 0.35, 0.055, 16, 72),
      i === 1 ? strandMat : loomRingMat
    );
    ring.rotation.x = Math.PI / 3 + i * 0.45;
    ring.rotation.y = i * 0.8;
    ring.castShadow = true;
    animatedTargets.push(ring);
    sculpture.add(ring);
  }

  // Flanking heritage weaving pillars
  [-2.3, 2.3].forEach((px, idx) => {
    const pillar = buildPedestal(0.55, 0.65, 1.35, 0x1478dc);
    pillar.position.set(px, 0, idx === 0 ? 0.4 : 0.8);
    scene.add(pillar);

    const spool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.85, 24),
      strandMat
    );
    spool.position.set(px, 1.85, idx === 0 ? 0.4 : 0.8);
    spool.castShadow = true;
    animatedTargets.push(spool);
    scene.add(spool);
  });

  scene.add(sculpture);
}

function buildDomainExhibit(
  scene: THREE.Scene,
  sceneType: ShowroomExperience['sceneType'],
  weaveTex: THREE.Texture,
  shadowTex: THREE.Texture,
  animatedTargets: THREE.Object3D[]
) {
  scene.add(buildPedestal(2.3, 2.6, 0.65));
  addContactShadow(scene, shadowTex, 0, 0, 3.6);

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.92,
  });
  const knitMat = new THREE.MeshStandardMaterial({
    map: weaveTex,
    roughness: 0.55,
    metalness: 0.15,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x1478dc,
    emissive: 0x0b5fb8,
    emissiveIntensity: 0.4,
    roughness: 0.28,
    metalness: 0.5,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.45,
    metalness: 0.4,
  });

  const rig = new THREE.Group();
  rig.position.set(0, 0.72, 0);

  if (sceneType === 'everywhere') {
    const globe = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.35, 2),
      new THREE.MeshStandardMaterial({
        color: 0x1478dc,
        wireframe: true,
        emissive: 0x1478dc,
        emissiveIntensity: 0.55,
      })
    );
    globe.position.y = 1.65;
    animatedTargets.push(globe);
    rig.add(globe);

    const innerCore = new THREE.Mesh(new THREE.SphereGeometry(0.92, 32, 32), knitMat);
    innerCore.position.y = 1.65;
    rig.add(innerCore);

    const orbitBand = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.07, 16, 72), metalMat);
    orbitBand.position.y = 1.65;
    orbitBand.rotation.x = Math.PI / 2.6;
    animatedTargets.push(orbitBand);
    rig.add(orbitBand);
  } else if (sceneType === 'transportation') {
    // Automotive carbon seat frame + safety webbing harness + brushed buckle
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 1.35), darkMat);
    seatBase.position.set(0, 0.35, 0.15);
    seatBase.castShadow = true;
    rig.add(seatBase);

    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.95, 0.28), knitMat);
    seatBack.position.set(0, 1.35, -0.45);
    seatBack.rotation.x = -0.18;
    seatBack.castShadow = true;
    rig.add(seatBack);

    const beltStrap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.05, 0.05), accentMat);
    beltStrap.position.set(0.12, 1.25, -0.1);
    beltStrap.rotation.z = 0.42;
    beltStrap.rotation.x = -0.18;
    rig.add(beltStrap);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.14), metalMat);
    buckle.position.set(0.68, 0.62, 0.38);
    rig.add(buckle);
  } else if (sceneType === 'electronics') {
    // VR Headset + braided headstrap + smart watch + acoustic speaker
    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.68, 0.65), darkMat);
    visor.position.set(0, 1.45, 0.35);
    visor.castShadow = true;
    rig.add(visor);

    const headStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.12, 14, 48, Math.PI * 1.25),
      knitMat
    );
    headStrap.rotation.x = Math.PI / 2;
    headStrap.rotation.z = -Math.PI * 0.12;
    headStrap.position.set(0, 1.48, -0.1);
    rig.add(headStrap);

    const speaker = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.95, 32), knitMat);
    speaker.position.set(-1.35, 0.55, 0.45);
    speaker.castShadow = true;
    rig.add(speaker);

    const speakerRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 12, 32), accentMat);
    speakerRing.rotation.x = Math.PI / 2;
    speakerRing.position.set(-1.35, 1.03, 0.45);
    rig.add(speakerRing);
  } else if (sceneType === 'hygiene') {
    // Medical orthopedic brace cylinder + multi-band breathable straps
    const braceCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.5, 2.05, 32, 1, true),
      knitMat
    );
    braceCore.position.set(0, 1.35, 0);
    braceCore.castShadow = true;
    rig.add(braceCore);

    [-0.65, 0, 0.65].forEach((offsetY) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.055, 12, 48), accentMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, 1.35 + offsetY, 0);
      rig.add(strap);
    });

    const hingeBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8, 0.08), metalMat);
    hingeBar.position.set(0.62, 1.35, 0);
    rig.add(hingeBar);
  } else {
    // Consumer product: modular technical pack + diagonal recycled webbing + anodized buckle
    const packBody = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.75, 0.72), knitMat);
    packBody.position.set(0, 1.25, 0);
    packBody.castShadow = true;
    rig.add(packBody);

    const webbing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.82, 0.78), accentMat);
    webbing.position.set(0.25, 1.25, 0);
    rig.add(webbing);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.16), metalMat);
    buckle.position.set(0.25, 1.28, 0.42);
    rig.add(buckle);
  }

  scene.add(rig);
}

export function populateShowroomScene(
  scene: THREE.Scene,
  experience: ShowroomExperience,
  maxAnisotropy: number
): THREE.Object3D[] {
  const animatedTargets: THREE.Object3D[] = [];

  const floorTex = createConcreteFloorTexture(maxAnisotropy);
  const weaveTex = createWeaveTexture('#161e2b', '#1478dc', maxAnisotropy);
  const shadowTex = createContactShadowTexture();

  // Ground plane
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.42,
    metalness: 0.25,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  if (experience.sceneType === 'sportswear') {
    buildSportswearPavilion(scene, weaveTex, shadowTex, animatedTargets);
  } else if (experience.sceneType === 'story') {
    buildStoryExhibit(scene, weaveTex, shadowTex, animatedTargets);
  } else {
    buildDomainExhibit(scene, experience.sceneType, weaveTex, shadowTex, animatedTargets);
  }

  return animatedTargets;
}
