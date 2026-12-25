import * as THREE from 'three';
import type { ArchTextureSet } from './archMaterials';
import type { ArchAnchorKey, ArchDataFlowMode } from './archScenePresets';

export interface DataPacket {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  speed: number;
  offset: number;
  bidirectional: boolean;
  kind: 'addr' | 'data' | 'ctrl' | 'boot' | 'ssd';
}

export interface ArchHardwareRig {
  root: THREE.Group;
  anchors: Record<ArchAnchorKey, THREE.Object3D>;
  clickables: THREE.Object3D[];
  // Animatable groups
  pcCaseGroup: THREE.Group;
  glassPanel: THREE.Mesh;
  glassMat: THREE.MeshPhysicalMaterial;
  frontFans: THREE.Group[];
  motherboardGroup: THREE.Group;
  cpuGroup: THREE.Group;
  cpuLidGroup: THREE.Group;
  cpuCoolerGroup: THREE.Group;
  cpuCoolerFan: THREE.Group;
  ucBlockMat: THREE.MeshStandardMaterial;
  ualBlockMat: THREE.MeshStandardMaterial;
  regBlockMat: THREE.MeshStandardMaterial;
  cacheBlockMat: THREE.MeshStandardMaterial;
  ramGroup: THREE.Group;
  ramStickGroups: THREE.Group[];
  ramLedMats: THREE.MeshStandardMaterial[];
  romGroup: THREE.Group;
  romLedMat: THREE.MeshStandardMaterial;
  ssdGroup: THREE.Group;
  chipsetGroup: THREE.Group;
  busAddrMat: THREE.MeshStandardMaterial;
  busDataMat: THREE.MeshStandardMaterial;
  busCtrlMat: THREE.MeshStandardMaterial;
  dataPackets: DataPacket[];
  // Floating 3D pedagogical dioramas
  dioramas: {
    ieee754: THREE.Group;
    binary: THREE.Group;
    hierarchy: THREE.Group;
    logic_gates: THREE.Group;
    karnaugh: THREE.Group;
  };
  binaryBitMeshes: THREE.Mesh[];
  logicPulseMeshes: THREE.Mesh[];
  updateSimulation: (elapsed: number, dt: number, opts: {
    isPlaying: boolean;
    explode: number;
    caseOpen: number;
    cpuOpen: number;
    ramLift: number;
    flowMode: ArchDataFlowMode;
    activeDiorama: 'none' | 'ieee754' | 'binary' | 'hierarchy' | 'logic_gates' | 'karnaugh';
  }) => void;
  dispose: () => void;
}

function makeDioramaLabelSprite(
  title: string,
  subtitle: string,
  bgColor: string,
  borderColor: string,
  width = 256,
  height = 96
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(6, 6, width - 12, height - 12, 16);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(title, width / 2, subtitle ? height / 2 - 4 : height / 2 + 10);
  if (subtitle) {
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '18px monospace';
    ctx.fillText(subtitle, width / 2, height / 2 + 26);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width / 190, height / 190, 1);
  return sprite;
}

function buildFan(radius: number, blades: number, hubColor: number, bladeColor: number): THREE.Group {
  const fan = new THREE.Group();
  const hubGeo = new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.08, 16);
  const hubMat = new THREE.MeshStandardMaterial({ color: hubColor, roughness: 0.3, metalness: 0.7 });
  const hub = new THREE.Mesh(hubGeo, hubMat);
  hub.rotation.x = Math.PI / 2;
  fan.add(hub);

  const bladeGeo = new THREE.BoxGeometry(radius * 0.68, radius * 0.16, 0.025);
  const bladeMat = new THREE.MeshStandardMaterial({ color: bladeColor, roughness: 0.45, metalness: 0.15 });
  for (let i = 0; i < blades; i++) {
    const angle = (i / blades) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.z = angle;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(radius * 0.54, 0, 0);
    blade.rotation.x = 0.42;
    pivot.add(blade);
    fan.add(pivot);
  }
  return fan;
}

function tagClickable(obj: THREE.Object3D, partKey: ArchAnchorKey, clickables: THREE.Object3D[]) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.userData.partKey = partKey;
      clickables.push(child);
    }
  });
}

export function buildArchHardwareScene(
  textures: ArchTextureSet,
  isSoftwareGl: boolean
): ArchHardwareRig {
  const root = new THREE.Group();
  const clickables: THREE.Object3D[] = [];
  const dataPackets: DataPacket[] = [];
  const frontFans: THREE.Group[] = [];
  const ramStickGroups: THREE.Group[] = [];
  const ramLedMats: THREE.MeshStandardMaterial[] = [];
  const binaryBitMeshes: THREE.Mesh[] = [];
  const logicPulseMeshes: THREE.Mesh[] = [];

  // Shared PBR materials with distinct roughness / metalness contrast
  const aluminumDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.78,
    roughness: 0.36,
  });
  const aluminumBrightMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.88,
    roughness: 0.24,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.92,
    roughness: 0.2,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.05,
    roughness: 0.9,
  });
  const pcbMat = new THREE.MeshStandardMaterial({
    map: textures.pcbMap,
    roughness: 0.62,
    metalness: 0.12,
  });
  const darkIcMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.45,
    metalness: 0.22,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xa5d8ff,
    metalness: 0.05,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.72,
    thickness: 0.12,
    ior: 1.5,
    transparent: true,
    opacity: isSoftwareGl ? 0.24 : 0.88,
    depthWrite: false,
  });

  // ------------------------------------------------------------------
  // 0. STUDIO FLOOR + CONTACT SHADOW (Grounded flush at y = 0)
  // ------------------------------------------------------------------
  const floorGeo = new THREE.PlaneGeometry(42, 42);
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.floorMap,
    roughness: 0.88,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  root.add(floor);

  const shadowGeo = new THREE.PlaneGeometry(9.2, 7.6);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  // ------------------------------------------------------------------
  // 1. EXTERIOR PC CASE ENCLOSURE (Composite chassis framing motherboard)
  // ------------------------------------------------------------------
  const pcCaseGroup = new THREE.Group();
  root.add(pcCaseGroup);

  // 4 rubber feet sitting flush on y = 0
  const footGeo = new THREE.CylinderGeometry(0.28, 0.32, 0.18, 16);
  for (const [fx, fz] of [
    [-2.5, -1.9],
    [2.5, -1.9],
    [-2.5, 1.9],
    [2.5, 1.9],
  ]) {
    const foot = new THREE.Mesh(footGeo, rubberMat);
    foot.position.set(fx, 0.09, fz);
    foot.castShadow = true;
    foot.receiveShadow = true;
    pcCaseGroup.add(foot);
  }

  // Bottom aluminum tray
  const tray = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, 4.6), aluminumDarkMat);
  tray.position.set(0, 0.27, 0);
  tray.castShadow = true;
  tray.receiveShadow = true;
  pcCaseGroup.add(tray);

  // Rear / Side chassis walls (U-shaped workstation housing)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.0, 0.16), aluminumDarkMat);
  backWall.position.set(0, 1.85, -2.22);
  backWall.castShadow = true;
  pcCaseGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 4.6), aluminumDarkMat);
  leftWall.position.set(-2.81, 1.85, 0);
  leftWall.castShadow = true;
  pcCaseGroup.add(leftWall);

  // Front intake bezel + 2 spinning blue-ring fans
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.0, 4.6), aluminumDarkMat);
  frontWall.position.set(2.8, 1.85, 0);
  frontWall.castShadow = true;
  pcCaseGroup.add(frontWall);

  const fanRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.3,
    metalness: 0.2,
  });
  for (const fz of [-0.95, 0.95]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 10, 28), fanRingMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(2.93, 1.78, fz);
    pcCaseGroup.add(ring);

    const fan = buildFan(0.64, 7, 0x334155, 0x475569);
    fan.rotation.y = Math.PI / 2;
    fan.position.set(2.9, 1.78, fz);
    pcCaseGroup.add(fan);
    frontFans.push(fan);
  }

  // Top frame rail + power button + USB ports
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 4.6), aluminumDarkMat);
  topFrame.position.set(0, 3.38, 0);
  topFrame.castShadow = true;
  pcCaseGroup.add(topFrame);

  const powerBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.85 })
  );
  powerBtn.position.set(2.2, 3.48, 1.65);
  pcCaseGroup.add(powerBtn);

  // Tempered glass front-side panel (slides forward and fades out on camera entry!)
  const glassPanel = new THREE.Mesh(new THREE.BoxGeometry(5.65, 2.95, 0.08), glassMat);
  glassPanel.position.set(0, 1.86, 2.26);
  glassPanel.renderOrder = 10;
  pcCaseGroup.add(glassPanel);
  tagClickable(pcCaseGroup, 'case', clickables);

  // ------------------------------------------------------------------
  // 2. MOTHERBOARD (Carte mère) — horizontal bench layout for crystal clarity
  // ------------------------------------------------------------------
  const motherboardGroup = new THREE.Group();
  motherboardGroup.position.set(0, 0.56, 0);
  root.add(motherboardGroup);

  const pcbMesh = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 3.6), pcbMat);
  pcbMesh.castShadow = true;
  pcbMesh.receiveShadow = true;
  motherboardGroup.add(pcbMesh);

  // Brass standoffs (InstancedMesh)
  const standoffGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.22, 8);
  const standoffInst = new THREE.InstancedMesh(standoffGeo, goldMat, 9);
  const dummy = new THREE.Object3D();
  let sIdx = 0;
  for (const sx of [-2.05, 0, 2.05]) {
    for (const sz of [-1.55, 0, 1.55]) {
      dummy.position.set(sx, -0.15, sz);
      dummy.updateMatrix();
      standoffInst.setMatrixAt(sIdx++, dummy.matrix);
    }
  }
  standoffInst.computeBoundingSphere();
  motherboardGroup.add(standoffInst);

  // Solid capacitors bank (InstancedMesh)
  const capGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.24, 14);
  const capInst = new THREE.InstancedMesh(capGeo, aluminumBrightMat, 14);
  for (let i = 0; i < 14; i++) {
    const cx = i < 7 ? -1.8 + i * 0.22 : -1.82;
    const cz = i < 7 ? -1.28 : -0.95 + (i - 7) * 0.22;
    dummy.position.set(cx, 0.18, cz);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);
  }
  capInst.computeBoundingSphere();
  motherboardGroup.add(capInst);

  // VRM Heatsinks
  const vrm1 = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.36, 0.3), aluminumDarkMat);
  vrm1.position.set(-0.95, 0.24, -1.52);
  vrm1.castShadow = true;
  motherboardGroup.add(vrm1);

  const vrm2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 1.45), aluminumDarkMat);
  vrm2.position.set(-2.05, 0.24, -0.3);
  vrm2.castShadow = true;
  motherboardGroup.add(vrm2);

  // 24-pin ATX Power header
  const atxHeader = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 1.05), darkIcMat);
  atxHeader.position.set(2.04, 0.17, -0.35);
  motherboardGroup.add(atxHeader);

  // Reinforced PCIe x16 Slot
  const pcieSlot = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.18), aluminumBrightMat);
  pcieSlot.position.set(-0.85, 0.15, 0.96);
  motherboardGroup.add(pcieSlot);

  // Rear I/O Shield
  const ioStack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.62, 1.35), aluminumBrightMat);
  ioStack.position.set(-2.08, 0.37, 0.85);
  ioStack.castShadow = true;
  motherboardGroup.add(ioStack);

  tagClickable(pcbMesh, 'motherboard', clickables);

  // ------------------------------------------------------------------
  // 3. CPU ASSEMBLY (Processeur) — Disassembles into Socket + Silicon Die + IHS + Cooler
  // ------------------------------------------------------------------
  const cpuGroup = new THREE.Group();
  cpuGroup.position.set(-0.65, 0.06, -0.32);
  motherboardGroup.add(cpuGroup);

  // LGA Socket Base + gold pin rim
  const socketBase = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 1.38), aluminumDarkMat);
  socketBase.position.y = 0.06;
  socketBase.castShadow = true;
  cpuGroup.add(socketBase);

  const socketPins = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 1.14), goldMat);
  socketPins.position.y = 0.07;
  cpuGroup.add(socketPins);

  // Silicon Die substrate (always revealed when IHS + cooler lift!)
  const dieBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.08, 1.18),
    new THREE.MeshStandardMaterial({ map: textures.cpuDieMap, roughness: 0.25, metalness: 0.6 })
  );
  dieBase.position.y = 0.18;
  cpuGroup.add(dieBase);

  // 3D Raised Functional Sub-blocks inside the CPU Die!
  const ucBlockMat = new THREE.MeshStandardMaterial({
    color: 0x6366f1,
    emissive: 0x4338ca,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.55,
  });
  const ualBlockMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.55,
  });
  const regBlockMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.55,
  });
  const cacheBlockMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.3,
    roughness: 0.3,
    metalness: 0.55,
  });

  const dieBlockGeo = new THREE.BoxGeometry(0.46, 0.11, 0.46);
  const ucBlock = new THREE.Mesh(dieBlockGeo, ucBlockMat);
  ucBlock.position.set(-0.26, 0.27, -0.26);
  cpuGroup.add(ucBlock);

  const ualBlock = new THREE.Mesh(dieBlockGeo, ualBlockMat);
  ualBlock.position.set(0.26, 0.27, -0.26);
  cpuGroup.add(ualBlock);

  const regBlock = new THREE.Mesh(dieBlockGeo, regBlockMat);
  regBlock.position.set(-0.26, 0.27, 0.26);
  cpuGroup.add(regBlock);

  const cacheBlock = new THREE.Mesh(dieBlockGeo, cacheBlockMat);
  cacheBlock.position.set(0.26, 0.27, 0.26);
  cpuGroup.add(cacheBlock);

  // Removable IHS Nickel Heatspreader Lid
  const cpuLidGroup = new THREE.Group();
  cpuLidGroup.position.y = 0.34;
  const lidMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.08, 1.16),
    new THREE.MeshStandardMaterial({
      map: textures.cpuLidMap,
      metalness: 0.85,
      roughness: 0.26,
    })
  );
  lidMesh.castShadow = true;
  cpuLidGroup.add(lidMesh);
  cpuGroup.add(cpuLidGroup);

  // Removable Tower Cooler + Spinning Fan
  const cpuCoolerGroup = new THREE.Group();
  cpuCoolerGroup.position.y = 0.42;
  const finGeo = new THREE.BoxGeometry(1.06, 0.04, 1.06);
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(finGeo, aluminumBrightMat);
    fin.position.y = 0.14 + i * 0.11;
    fin.castShadow = true;
    cpuCoolerGroup.add(fin);
  }
  const pipeGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.78, 10);
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9, roughness: 0.24 });
  for (const px of [-0.28, 0.28]) {
    for (const pz of [-0.22, 0.22]) {
      const pipe = new THREE.Mesh(pipeGeo, copperMat);
      pipe.position.set(px, 0.38, pz);
      cpuCoolerGroup.add(pipe);
    }
  }
  const cpuCoolerFan = buildFan(0.46, 7, 0x1e293b, 0x38bdf8);
  cpuCoolerFan.rotation.x = Math.PI / 2;
  cpuCoolerFan.position.y = 0.76;
  cpuCoolerGroup.add(cpuCoolerFan);
  cpuGroup.add(cpuCoolerGroup);

  tagClickable(socketBase, 'cpu', clickables);
  tagClickable(lidMesh, 'cpu', clickables);
  tagClickable(cpuCoolerGroup, 'cpu', clickables);
  tagClickable(ucBlock, 'uc', clickables);
  tagClickable(ualBlock, 'ual', clickables);
  tagClickable(regBlock, 'registers', clickables);

  // ------------------------------------------------------------------
  // 4. RAM MODULES (Mémoire vive - 2 dual-channel DIMMs with DRAM chips & gold fingers)
  // ------------------------------------------------------------------
  const ramGroup = new THREE.Group();
  ramGroup.position.set(1.18, 0.06, -0.26);
  motherboardGroup.add(ramGroup);

  // 4 DIMM slots
  for (let i = 0; i < 4; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 1.92), darkIcMat);
    slot.position.set(-0.36 + i * 0.24, 0.07, 0);
    ramGroup.add(slot);
  }

  // 2 Detailed DIMM Sticks sitting in slot 1 & 3
  const ramPcbMat = new THREE.MeshStandardMaterial({
    map: textures.ramChipMap,
    roughness: 0.48,
    metalness: 0.18,
  });

  for (const [idx, sx] of ([-0.12, 0.36] as const).entries()) {
    const stick = new THREE.Group();
    stick.position.set(sx, 0.46, 0);

    // PCB Card
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 1.82), ramPcbMat);
    card.castShadow = true;
    stick.add(card);

    // Gold edge fingers
    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.09, 1.72), goldMat);
    fingers.position.y = -0.35;
    stick.add(fingers);

    // 4 visible DRAM chip packages per side
    for (let c = 0; c < 4; c++) {
      const chip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.3), darkIcMat);
      chip.position.set(0, 0.02, -0.62 + c * 0.42);
      stick.add(chip);
    }

    // Anodized top diffuser bar
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: idx === 0 ? 0.6 : 0.45,
      roughness: 0.25,
      metalness: 0.1,
    });
    ramLedMats.push(ledMat);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 1.84), ledMat);
    bar.position.y = 0.39;
    stick.add(bar);

    ramGroup.add(stick);
    ramStickGroups.push(stick);
  }
  tagClickable(ramGroup, 'ram', clickables);

  // ------------------------------------------------------------------
  // 5. ROM / BIOS CHIP (Mémoire morte) + CMOS Coin Cell Battery
  // ------------------------------------------------------------------
  const romGroup = new THREE.Group();
  romGroup.position.set(0.68, 0.08, 1.02);
  motherboardGroup.add(romGroup);

  const romBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.42), darkIcMat);
  romBody.position.y = 0.07;
  romBody.castShadow = true;
  romGroup.add(romBody);

  const romLedMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const romBand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.14), romLedMat);
  romBand.position.y = 0.15;
  romGroup.add(romBand);

  // Gold pins on both sides
  const pinGeo = new THREE.BoxGeometry(0.04, 0.04, 0.07);
  for (let i = 0; i < 4; i++) {
    for (const sz of [-0.23, 0.23]) {
      const p = new THREE.Mesh(pinGeo, goldMat);
      p.position.set(-0.18 + i * 0.12, 0.03, sz);
      romGroup.add(p);
    }
  }

  // CMOS CR2032 Battery
  const cmos = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 24), aluminumBrightMat);
  cmos.position.set(-0.62, 0.06, 0.0);
  romGroup.add(cmos);
  tagClickable(romGroup, 'rom', clickables);

  // ------------------------------------------------------------------
  // 6. M.2 NVMe SSD (Stockage secondaire)
  // ------------------------------------------------------------------
  const ssdGroup = new THREE.Group();
  ssdGroup.position.set(-0.82, 0.1, 0.55);
  motherboardGroup.add(ssdGroup);

  const ssdCard = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.36), darkIcMat);
  ssdCard.castShadow = true;
  ssdGroup.add(ssdCard);

  const ssdCtrl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.26), aluminumBrightMat);
  ssdCtrl.position.set(-0.34, 0.045, 0);
  ssdGroup.add(ssdCtrl);

  const ssdNand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.26), copperMat);
  ssdNand.position.set(0.22, 0.045, 0);
  ssdGroup.add(ssdNand);
  tagClickable(ssdGroup, 'ssd', clickables);

  // ------------------------------------------------------------------
  // 7. CHIPSET (Pont sud / Contrôleur E/S)
  // ------------------------------------------------------------------
  const chipsetGroup = new THREE.Group();
  chipsetGroup.position.set(1.42, 0.12, 1.02);
  motherboardGroup.add(chipsetGroup);

  const chipsetHeatsink = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.76), aluminumDarkMat);
  chipsetHeatsink.position.y = 0.06;
  chipsetHeatsink.castShadow = true;
  chipsetGroup.add(chipsetHeatsink);

  const chipsetCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.03, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35 })
  );
  chipsetCap.position.y = 0.19;
  chipsetGroup.add(chipsetCap);
  tagClickable(chipsetGroup, 'chipset', clickables);

  // ------------------------------------------------------------------
  // 8. PHYSICAL 3D SYSTEM BUSES (TubeGeometry + Animated Data Packets!)
  // ------------------------------------------------------------------
  const busAddrMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.2,
  });
  const busDataMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x059669,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.2,
  });
  const busCtrlMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.4,
    roughness: 0.3,
    metalness: 0.2,
  });

  const createBus = (
    points: THREE.Vector3[],
    mat: THREE.MeshStandardMaterial,
    radius: number,
    packetCount: number,
    speed: number,
    bidirectional: boolean,
    kind: DataPacket['kind'],
    anchorKey: ArchAnchorKey
  ) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, radius, 8, false), mat);
    motherboardGroup.add(tube);
    tagClickable(tube, anchorKey, clickables);

    const pGeo = new THREE.SphereGeometry(radius * 2.1, 10, 10);
    const pMat = new THREE.MeshBasicMaterial({ color: mat.color.getHex() });
    for (let i = 0; i < packetCount; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      motherboardGroup.add(m);
      dataPackets.push({
        mesh: m,
        curve,
        speed,
        offset: i / packetCount,
        bidirectional,
        kind,
      });
    }
  };

  // Address bus: CPU -> RAM
  createBus(
    [
      new THREE.Vector3(-0.08, 0.22, -0.58),
      new THREE.Vector3(0.42, 0.22, -0.58),
      new THREE.Vector3(0.95, 0.24, -0.58),
    ],
    busAddrMat,
    0.032,
    4,
    0.42,
    false,
    'addr',
    'bus_addr'
  );

  // Data bus: CPU <-> RAM
  createBus(
    [
      new THREE.Vector3(-0.08, 0.22, -0.22),
      new THREE.Vector3(0.42, 0.22, -0.22),
      new THREE.Vector3(0.95, 0.24, -0.22),
    ],
    busDataMat,
    0.038,
    5,
    0.52,
    true,
    'data',
    'bus_data'
  );

  // Control bus: CPU <-> Chipset <-> ROM
  createBus(
    [
      new THREE.Vector3(-0.18, 0.22, 0.16),
      new THREE.Vector3(0.35, 0.2, 0.56),
      new THREE.Vector3(0.68, 0.2, 0.85),
      new THREE.Vector3(1.18, 0.22, 0.95),
    ],
    busCtrlMat,
    0.028,
    4,
    0.34,
    true,
    'ctrl',
    'bus_ctrl'
  );

  // Boot path: ROM -> RAM
  createBus(
    [
      new THREE.Vector3(0.75, 0.22, 0.85),
      new THREE.Vector3(1.05, 0.24, 0.52),
      new THREE.Vector3(1.12, 0.26, 0.15),
    ],
    busCtrlMat,
    0.024,
    3,
    0.36,
    false,
    'boot',
    'rom'
  );

  // SSD path: SSD -> CPU
  createBus(
    [
      new THREE.Vector3(-0.82, 0.18, 0.42),
      new THREE.Vector3(-0.82, 0.22, 0.08),
      new THREE.Vector3(-0.72, 0.22, -0.08),
    ],
    busDataMat,
    0.026,
    3,
    0.4,
    true,
    'ssd',
    'ssd'
  );

  // ------------------------------------------------------------------
  // 9. FLOATING 3D PEDAGOGICAL DIORAMAS (for IEEE 754, Binary, Hierarchy, Logic, Karnaugh)
  // ------------------------------------------------------------------
  // 9a. IEEE 754 32-bit Floating Ribbon
  const ieeeGroup = new THREE.Group();
  ieeeGroup.position.set(0, 2.55, 0);
  const segDefs = [
    { x: -1.78, w: 0.46, color: 0xf43f5e, title: 'S (1 bit)', sub: 'Signe' },
    { x: -0.78, w: 1.38, color: 0x3b82f6, title: 'Exposant (8b)', sub: 'biais +127' },
    { x: 0.96, w: 1.94, color: 0x10b981, title: 'Mantisse (23 bits)', sub: '1.M implicite' },
  ];
  segDefs.forEach((seg) => {
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(seg.w, 0.48, 0.24),
      new THREE.MeshStandardMaterial({
        color: seg.color,
        emissive: seg.color,
        emissiveIntensity: 0.28,
        roughness: 0.28,
        metalness: 0.35,
      })
    );
    block.position.x = seg.x;
    ieeeGroup.add(block);
    const lbl = makeDioramaLabelSprite(seg.title, seg.sub, 'rgba(9,16,28,0.9)', '#64748B', 256, 92);
    lbl.position.set(seg.x, 0.62, 0);
    ieeeGroup.add(lbl);
  });
  const formulaSprite = makeDioramaLabelSprite(
    '(-1)^S × 1.M × 2^(E-127)',
    'IEEE 754 · Simple précision',
    'rgba(15,23,42,0.94)',
    '#FBBF24',
    460,
    96
  );
  formulaSprite.scale.set(3.2, 0.68, 1);
  formulaSprite.position.set(0, -0.68, 0);
  ieeeGroup.add(formulaSprite);
  ieeeGroup.visible = false;
  root.add(ieeeGroup);

  // 9b. Binary 8-bit Weighted Register (Complément à 2)
  const binaryGroup = new THREE.Group();
  binaryGroup.position.set(0, 2.45, 0);
  const weights = ['−128', '64', '32', '16', '8', '4', '2', '1'];
  const initBits = [1, 0, 1, 0, 1, 0, 1, 0];
  weights.forEach((w, i) => {
    const bx = -1.75 + i * 0.5;
    const isSign = i === 0;
    const cubeMat = new THREE.MeshStandardMaterial({
      color: isSign ? 0xf43f5e : initBits[i] ? 0x38bdf8 : 0x1e293b,
      emissive: isSign ? 0xbe123c : initBits[i] ? 0x0284c7 : 0x0f172a,
      emissiveIntensity: initBits[i] ? 0.45 : 0.1,
      roughness: 0.3,
      metalness: 0.4,
    });
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.32), cubeMat);
    cube.position.set(bx, 0, 0);
    cube.userData.bitValue = initBits[i];
    binaryGroup.add(cube);
    binaryBitMeshes.push(cube);

    const wSprite = makeDioramaLabelSprite(w, `b${7 - i}`, 'rgba(9,16,28,0.88)', isSign ? '#FB7185' : '#38BDF8', 128, 72);
    wSprite.scale.set(0.48, 0.28, 1);
    wSprite.position.set(bx, 0.48, 0);
    binaryGroup.add(wSprite);
  });
  const c2Sprite = makeDioramaLabelSprite(
    'C2(N) = Inverser (C1) + 1',
    'Complément à 2 sur 8 bits',
    'rgba(15,23,42,0.92)',
    '#34D399',
    420,
    92
  );
  c2Sprite.scale.set(2.9, 0.62, 1);
  c2Sprite.position.set(0, -0.68, 0);
  binaryGroup.add(c2Sprite);
  binaryGroup.visible = false;
  root.add(binaryGroup);

  // 9c. Memory Hierarchy 3D Floating Pyramid
  const hierarchyGroup = new THREE.Group();
  hierarchyGroup.position.set(0, 1.95, 0);
  const tiers = [
    { y: 1.35, r: 0.48, h: 0.44, color: 0x818cf8, label: 'Registres (<1ns)' },
    { y: 0.85, r: 0.82, h: 0.42, color: 0x38bdf8, label: 'Cache L1/L2/L3' },
    { y: 0.35, r: 1.18, h: 0.42, color: 0x34d399, label: 'RAM (DRAM)' },
    { y: -0.15, r: 1.56, h: 0.42, color: 0xfbbf24, label: 'SSD / HDD' },
  ];
  tiers.forEach((t) => {
    const geo = new THREE.CylinderGeometry(t.r * 0.78, t.r, t.h, 4);
    const mat = new THREE.MeshStandardMaterial({
      color: t.color,
      emissive: t.color,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.88,
      roughness: 0.3,
      metalness: 0.45,
    });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.y = Math.PI / 4;
    m.position.y = t.y;
    hierarchyGroup.add(m);

    const lbl = makeDioramaLabelSprite(t.label, '', 'rgba(9,16,28,0.88)', `#${t.color.toString(16).padStart(6, '0')}`, 280, 62);
    lbl.scale.set(1.5, 0.33, 1);
    lbl.position.set(t.r + 0.9, t.y, 0);
    hierarchyGroup.add(lbl);
  });
  hierarchyGroup.visible = false;
  root.add(hierarchyGroup);

  // 9d. Logic Gates 3D Stage (AND / OR / NOT with moving signal marbles!)
  const logicGroup = new THREE.Group();
  logicGroup.position.set(0, 2.45, 0);
  const gateDefs = [
    { x: -1.45, name: 'AND (A·B)', color: 0x38bdf8 },
    { x: 0, name: 'OR (A+B)', color: 0x818cf8 },
    { x: 1.45, name: 'NOT (Ā)', color: 0xf43f5e },
  ];
  gateDefs.forEach((g) => {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.62, 0.28),
      new THREE.MeshStandardMaterial({
        color: g.color,
        emissive: g.color,
        emissiveIntensity: 0.28,
        roughness: 0.32,
        metalness: 0.5,
      })
    );
    box.position.set(g.x, 0, 0);
    logicGroup.add(box);
    const lbl = makeDioramaLabelSprite(g.name, '', 'rgba(9,16,28,0.9)', `#${g.color.toString(16).padStart(6, '0')}`, 220, 64);
    lbl.scale.set(1.15, 0.34, 1);
    lbl.position.set(g.x, 0.58, 0);
    logicGroup.add(lbl);

    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    pulse.position.set(g.x, -0.45, 0.22);
    pulse.userData.baseX = g.x;
    logicGroup.add(pulse);
    logicPulseMeshes.push(pulse);
  });
  const demorganLbl = makeDioramaLabelSprite(
    '¬(A·B) = ¬A + ¬B   |   ¬(A+B) = ¬A · ¬B',
    'Lois de De Morgan',
    'rgba(15,23,42,0.92)',
    '#FBBF24',
    490,
    92
  );
  demorganLbl.scale.set(3.4, 0.64, 1);
  demorganLbl.position.set(0, -0.78, 0);
  logicGroup.add(demorganLbl);
  logicGroup.visible = false;
  root.add(logicGroup);

  // 9e. Karnaugh 3D 4×4 Grid
  const kmapGroup = new THREE.Group();
  kmapGroup.position.set(0, 2.55, 0);
  const kVals = [
    [0, 1, 1, 0],
    [0, 1, 1, 0],
    [0, 0, 1, 1],
    [0, 0, 0, 0],
  ];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const val = kVals[r][c];
      const cell = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, val ? 0.34 : 0.14, 0.44),
        new THREE.MeshStandardMaterial({
          color: val ? 0x34d399 : 0x1e293b,
          emissive: val ? 0x059669 : 0x0f172a,
          emissiveIntensity: val ? 0.48 : 0.05,
          roughness: 0.35,
          metalness: 0.3,
        })
      );
      cell.position.set(-0.96 + c * 0.64, (1.5 - r) * 0.46, 0);
      kmapGroup.add(cell);
    }
  }
  const kLbl = makeDioramaLabelSprite(
    'Code Gray: 00 · 01 · 11 · 10',
    'Groupements: 2, 4, 8, 16',
    'rgba(15,23,42,0.92)',
    '#34D399',
    400,
    92
  );
  kLbl.scale.set(2.8, 0.62, 1);
  kLbl.position.set(0, -1.05, 0);
  kmapGroup.add(kLbl);
  kmapGroup.visible = false;
  root.add(kmapGroup);

  // ------------------------------------------------------------------
  // 10. ANCHOR OBJECTS FOR 3D → 2D CALLOUT PROJECTION
  // ------------------------------------------------------------------
  const makeAnchor = (parent: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D => {
    const a = new THREE.Object3D();
    a.position.set(x, y, z);
    parent.add(a);
    return a;
  };

  const anchors: Record<ArchAnchorKey, THREE.Object3D> = {
    case: makeAnchor(pcCaseGroup, 0, 3.6, 0),
    motherboard: makeAnchor(motherboardGroup, -1.75, 0.35, -1.35),
    cpu: makeAnchor(cpuGroup, 0, 0.85, 0),
    uc: makeAnchor(ucBlock, 0, 0.25, 0),
    ual: makeAnchor(ualBlock, 0, 0.25, 0),
    registers: makeAnchor(regBlock, 0, 0.25, 0),
    ram: makeAnchor(ramGroup, 0.12, 1.05, 0),
    rom: makeAnchor(romGroup, 0, 0.45, 0),
    ssd: makeAnchor(ssdGroup, 0, 0.32, 0),
    chipset: makeAnchor(chipsetGroup, 0, 0.45, 0),
    bus_addr: makeAnchor(motherboardGroup, 0.42, 0.38, -0.58),
    bus_data: makeAnchor(motherboardGroup, 0.42, 0.38, -0.22),
    bus_ctrl: makeAnchor(motherboardGroup, 0.38, 0.38, 0.56),
  };

  // Pre-allocated temp vector for zero-GC updates
  const _pt = new THREE.Vector3();

  // Smooth state variables
  let curExplode = 0.38;
  let curCaseOpen = 0.65;
  let curCpuOpen = 0.45;
  let curRamLift = 0.15;

  const updateSimulation: ArchHardwareRig['updateSimulation'] = (elapsed, dt, opts) => {
    const damp = (cur: number, target: number, lambda: number) =>
      THREE.MathUtils.damp(cur, target, lambda, dt);

    curExplode = damp(curExplode, opts.explode, 4.2);
    curCaseOpen = damp(curCaseOpen, opts.caseOpen, 4.2);
    curCpuOpen = damp(curCpuOpen, opts.cpuOpen, 4.5);
    curRamLift = damp(curRamLift, opts.ramLift, 4.5);

    // Rotate fans
    const fanSpeed = opts.isPlaying ? 5.2 : 1.6;
    frontFans.forEach((f) => {
      f.rotation.x += dt * fanSpeed;
    });
    cpuCoolerFan.rotation.y += dt * (fanSpeed * 1.3);

    // Exterior case panel smoothly slides outward & fades away
    glassPanel.position.z = 2.26 + curCaseOpen * 1.85;
    glassMat.opacity = Math.max(0, (1 - curCaseOpen * 0.92) * (isSoftwareGl ? 0.28 : 0.88));
    pcCaseGroup.visible = curCaseOpen < 0.985;

    // Exploded assembly lifts
    motherboardGroup.position.y = 0.56 + curExplode * 0.28;
    cpuLidGroup.position.y = 0.34 + curCpuOpen * 0.72 + curExplode * 0.25;
    cpuLidGroup.visible = curCpuOpen < 0.92;
    cpuCoolerGroup.position.y = 0.42 + curCpuOpen * 1.35 + curExplode * 0.55;
    cpuCoolerGroup.visible = curCpuOpen < 0.88;

    ramStickGroups.forEach((stick, idx) => {
      stick.position.y = 0.46 + curRamLift * 0.58 + curExplode * (0.28 + idx * 0.14);
    });
    ssdGroup.position.y = 0.1 + curExplode * 0.32;
    romGroup.position.y = 0.08 + curExplode * 0.26;
    chipsetGroup.position.y = 0.12 + curExplode * 0.22;

    // CPU Fetch -> Decode -> Execute die pulsing
    const cyclePhase = (elapsed * (opts.isPlaying ? 1.8 : 0.75)) % 4;
    const boost = (phaseTarget: number) => {
      const dist = Math.abs(cyclePhase - phaseTarget);
      return dist < 0.9 ? 1.25 - dist * 0.85 : 0.22;
    };
    if (opts.flowMode === 'cpu_cycle' || opts.flowMode === 'overview') {
      ucBlockMat.emissiveIntensity = boost(0.5);
      regBlockMat.emissiveIntensity = boost(1.5);
      ualBlockMat.emissiveIntensity = boost(2.5);
      cacheBlockMat.emissiveIntensity = boost(3.5);
    } else if (opts.flowMode === 'logic') {
      ucBlockMat.emissiveIntensity = 0.75;
      ualBlockMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 4) * 0.25;
      regBlockMat.emissiveIntensity = 0.25;
      cacheBlockMat.emissiveIntensity = 0.2;
    } else {
      ucBlockMat.emissiveIntensity = 0.35;
      ualBlockMat.emissiveIntensity = 0.35;
      regBlockMat.emissiveIntensity = 0.35;
      cacheBlockMat.emissiveIntensity = 0.3;
    }

    // RAM LED pulsing on read/write
    const ramPulse = 0.5 + Math.sin(elapsed * 5.2) * 0.45;
    ramLedMats.forEach((m, i) => {
      m.emissiveIntensity =
        opts.flowMode === 'ram_rw' || opts.flowMode === 'buses'
          ? 0.65 + (i === 0 ? ramPulse : 1 - ramPulse) * 0.8
          : 0.35;
    });

    // ROM boot glow
    romLedMat.emissiveIntensity =
      opts.flowMode === 'boot' ? 0.75 + Math.sin(elapsed * 6) * 0.55 : 0.35;

    // Bus tube emphasis
    busAddrMat.emissiveIntensity = opts.flowMode === 'buses' || opts.flowMode === 'ram_rw' ? 0.95 : 0.35;
    busDataMat.emissiveIntensity =
      opts.flowMode === 'buses' || opts.flowMode === 'ram_rw' || opts.flowMode === 'overview'
        ? 0.95
        : 0.35;
    busCtrlMat.emissiveIntensity = opts.flowMode === 'buses' || opts.flowMode === 'boot' ? 0.95 : 0.35;

    // Animate data packets along motherboard curves
    const packetSpeedScale = opts.isPlaying ? 1.25 : 0.55;
    for (const pkt of dataPackets) {
      const active =
        opts.flowMode === 'overview' ||
        opts.flowMode === 'buses' ||
        (opts.flowMode === 'ram_rw' && (pkt.kind === 'addr' || pkt.kind === 'data')) ||
        (opts.flowMode === 'boot' && (pkt.kind === 'boot' || pkt.kind === 'ctrl')) ||
        (opts.flowMode === 'hierarchy' && (pkt.kind === 'ssd' || pkt.kind === 'data')) ||
        (opts.flowMode === 'cpu_cycle' && pkt.kind === 'data');

      pkt.mesh.visible = active;
      if (!active) continue;
      let t = (elapsed * pkt.speed * packetSpeedScale + pkt.offset) % 1;
      if (pkt.bidirectional) {
        t = t < 0.5 ? t * 2 : (1 - t) * 2;
      }
      pkt.curve.getPointAt(t, _pt);
      pkt.mesh.position.copy(_pt);
    }

    // Floating 3D pedagogical dioramas toggle & gentle float motion
    ieeeGroup.visible = opts.activeDiorama === 'ieee754';
    binaryGroup.visible = opts.activeDiorama === 'binary';
    hierarchyGroup.visible = opts.activeDiorama === 'hierarchy';
    logicGroup.visible = opts.activeDiorama === 'logic_gates';
    kmapGroup.visible = opts.activeDiorama === 'karnaugh';

    const bob = Math.sin(elapsed * 1.4) * 0.08;
    if (ieeeGroup.visible) ieeeGroup.position.y = 2.55 + bob;
    if (binaryGroup.visible) {
      binaryGroup.position.y = 2.45 + bob;
      binaryBitMeshes.forEach((cube, i) => {
        cube.rotation.x = Math.sin(elapsed * 1.2 + i * 0.45) * 0.14;
      });
    }
    if (hierarchyGroup.visible) {
      hierarchyGroup.position.y = 1.95 + bob;
      hierarchyGroup.rotation.y = elapsed * 0.18;
    }
    if (logicGroup.visible) {
      logicGroup.position.y = 2.45 + bob;
      logicPulseMeshes.forEach((m, i) => {
        const bx = m.userData.baseX as number;
        const p = (elapsed * 0.9 + i * 0.3) % 1;
        m.position.x = bx - 0.55 + p * 1.1;
        m.position.y = Math.sin(p * Math.PI) * 0.12;
      });
    }
    if (kmapGroup.visible) kmapGroup.position.y = 2.55 + bob;
  };

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });
  };

  return {
    root,
    anchors,
    clickables,
    pcCaseGroup,
    glassPanel,
    glassMat,
    frontFans,
    motherboardGroup,
    cpuGroup,
    cpuLidGroup,
    cpuCoolerGroup,
    cpuCoolerFan,
    ucBlockMat,
    ualBlockMat,
    regBlockMat,
    cacheBlockMat,
    ramGroup,
    ramStickGroups,
    ramLedMats,
    romGroup,
    romLedMat,
    ssdGroup,
    chipsetGroup,
    busAddrMat,
    busDataMat,
    busCtrlMat,
    dataPackets,
    dioramas: {
      ieee754: ieeeGroup,
      binary: binaryGroup,
      hierarchy: hierarchyGroup,
      logic_gates: logicGroup,
      karnaugh: kmapGroup,
    },
    binaryBitMeshes,
    logicPulseMeshes,
    updateSimulation,
    dispose,
  };
}
