import * as THREE from 'three';

export interface ArchTextureSet {
  pcbMap: THREE.CanvasTexture;
  cpuLidMap: THREE.CanvasTexture;
  cpuDieMap: THREE.CanvasTexture;
  ramChipMap: THREE.CanvasTexture;
  floorMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeat = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createArchTextures(maxAnisotropy: number): ArchTextureSet {
  // 1. Motherboard PCB Texture (Carte mère) with copper traces & silkscreen
  const [pcbCanvas, pcb] = makeCanvas(1024, 1024);
  pcb.fillStyle = '#0D262B';
  pcb.fillRect(0, 0, 1024, 1024);

  // Subtle fiberglass weave
  pcb.strokeStyle = 'rgba(255,255,255,0.025)';
  pcb.lineWidth = 1;
  for (let i = 0; i < 1024; i += 16) {
    pcb.beginPath();
    pcb.moveTo(i, 0);
    pcb.lineTo(i, 1024);
    pcb.stroke();
    pcb.beginPath();
    pcb.moveTo(0, i);
    pcb.lineTo(1024, i);
    pcb.stroke();
  }

  // Decorative zone borders
  pcb.strokeStyle = 'rgba(56,189,248,0.22)';
  pcb.lineWidth = 2;
  pcb.strokeRect(36, 36, 952, 952);

  // Copper signal traces radiating from CPU area (400, 360)
  const drawTraceBundle = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    count: number,
    color: string
  ) => {
    pcb.strokeStyle = color;
    pcb.lineWidth = 2.2;
    for (let i = 0; i < count; i++) {
      const off = (i - count / 2) * 8;
      pcb.beginPath();
      pcb.moveTo(x1 + off * 0.6, y1 + off * 0.4);
      const midX = (x1 + x2) / 2 + off * 0.8;
      pcb.lineTo(midX, y1 + off * 0.4);
      pcb.lineTo(midX, y2 + off * 0.4);
      pcb.lineTo(x2, y2 + off * 0.4);
      pcb.stroke();
    }
  };

  // CPU → RAM traces
  drawTraceBundle(470, 310, 720, 310, 12, 'rgba(52,211,153,0.42)');
  drawTraceBundle(470, 420, 720, 420, 10, 'rgba(56,189,248,0.42)');
  // CPU → Chipset / Storage traces
  drawTraceBundle(400, 490, 620, 760, 8, 'rgba(251,191,36,0.34)');
  // CPU → PCIe traces
  drawTraceBundle(320, 490, 320, 700, 10, 'rgba(129,140,248,0.38)');
  // RAM → Chipset traces
  drawTraceBundle(780, 560, 720, 760, 6, 'rgba(56,189,248,0.28)');

  // Solder pads
  pcb.fillStyle = '#D4AF37';
  for (let i = 0; i < 42; i++) {
    const px = 80 + ((i * 197) % 864);
    const py = 80 + ((i * 313) % 864);
    pcb.beginPath();
    pcb.arc(px, py, 3.2, 0, Math.PI * 2);
    pcb.fill();
    pcb.fillStyle = '#071418';
    pcb.beginPath();
    pcb.arc(px, py, 1.3, 0, Math.PI * 2);
    pcb.fill();
    pcb.fillStyle = '#D4AF37';
  }

  // Silkscreen labels
  pcb.fillStyle = 'rgba(226,232,240,0.68)';
  pcb.font = 'bold 24px monospace';
  pcb.fillText('CARTE MÈRE · DA2I ATX', 68, 92);
  pcb.font = 'bold 18px monospace';
  pcb.fillStyle = 'rgba(148,163,184,0.8)';
  pcb.fillText('LGA SOCKET', 295, 198);
  pcb.fillText('DIMM_A1  DIMM_B1', 676, 130);
  pcb.fillText('ROM / BIOS', 640, 636);
  pcb.fillText('M.2 NVMe SSD', 240, 632);
  pcb.fillText('PCIe x16', 180, 782);
  pcb.fillText('CHIPSET', 640, 888);

  const pcbMap = finalizeColorTexture(pcbCanvas, maxAnisotropy);

  // 2. CPU IHS Brushed Metal Lid Texture
  const [lidCanvas, lid] = makeCanvas(512, 512);
  const lidGrad = lid.createLinearGradient(0, 0, 512, 512);
  lidGrad.addColorStop(0, '#CBD5E1');
  lidGrad.addColorStop(0.5, '#94A3B8');
  lidGrad.addColorStop(1, '#B8C4D4');
  lid.fillStyle = lidGrad;
  lid.fillRect(0, 0, 512, 512);

  // Brushed hairlines
  lid.strokeStyle = 'rgba(255,255,255,0.12)';
  lid.lineWidth = 1;
  for (let y = 0; y < 512; y += 3) {
    lid.beginPath();
    lid.moveTo(0, y);
    lid.lineTo(512, y);
    lid.stroke();
  }
  lid.strokeStyle = '#475569';
  lid.lineWidth = 10;
  lid.strokeRect(24, 24, 464, 464);

  lid.fillStyle = '#0F172A';
  lid.textAlign = 'center';
  lid.font = 'bold 46px monospace';
  lid.fillText('DA2I CPU', 256, 200);
  lid.font = 'bold 28px monospace';
  lid.fillStyle = '#1E293B';
  lid.fillText('ARCH-64 · 4.2 GHz', 256, 260);
  lid.font = '22px monospace';
  lid.fillText('UC · UAL · CACHE L1/L2/L3', 256, 316);
  lid.fillStyle = '#B45309';
  lid.beginPath();
  lid.moveTo(58, 454);
  lid.lineTo(96, 454);
  lid.lineTo(58, 416);
  lid.closePath();
  lid.fill();

  const cpuLidMap = finalizeColorTexture(lidCanvas, maxAnisotropy);

  // 3. CPU Internal Silicon Die Blueprint (visible when opened!)
  const [dieCanvas, die] = makeCanvas(512, 512);
  die.fillStyle = '#0B1120';
  die.fillRect(0, 0, 512, 512);

  // Silicon substrate micro-grid
  die.strokeStyle = 'rgba(56,189,248,0.18)';
  die.lineWidth = 1;
  for (let i = 0; i < 512; i += 16) {
    die.beginPath();
    die.moveTo(i, 0);
    die.lineTo(i, 512);
    die.stroke();
    die.beginPath();
    die.moveTo(0, i);
    die.lineTo(512, i);
    die.stroke();
  }

  const drawDieBlock = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    stroke: string,
    title: string,
    sub: string
  ) => {
    die.fillStyle = fill;
    die.fillRect(x, y, w, h);
    die.strokeStyle = stroke;
    die.lineWidth = 4;
    die.strokeRect(x, y, w, h);
    die.fillStyle = '#F8FAFC';
    die.textAlign = 'center';
    die.font = 'bold 28px monospace';
    die.fillText(title, x + w / 2, y + h / 2 - 4);
    die.fillStyle = '#CBD5E1';
    die.font = '16px monospace';
    die.fillText(sub, x + w / 2, y + h / 2 + 24);
  };

  drawDieBlock(26, 26, 222, 222, 'rgba(99,102,241,0.34)', '#818CF8', 'UC', 'Unité de commande');
  drawDieBlock(264, 26, 222, 222, 'rgba(14,165,233,0.34)', '#38BDF8', 'UAL / ALU', '+ − × ÷ · LOGIQUE');
  drawDieBlock(26, 266, 222, 220, 'rgba(16,185,129,0.32)', '#34D399', 'REGISTRES', 'PC · RI · ACC · R0..R3');
  drawDieBlock(264, 266, 222, 220, 'rgba(245,158,11,0.30)', '#FBBF24', 'CACHE L1/L2', 'SRAM Ultra-rapide');

  const cpuDieMap = finalizeColorTexture(dieCanvas, maxAnisotropy);

  // 4. RAM Chip Silkscreen Texture
  const [ramCanvas, ram] = makeCanvas(512, 256);
  ram.fillStyle = '#0F1A2B';
  ram.fillRect(0, 0, 512, 256);
  ram.strokeStyle = 'rgba(56,189,248,0.38)';
  ram.lineWidth = 3;
  ram.strokeRect(10, 10, 492, 236);
  // Subtle DRAM matrix cells
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const x = 30 + c * 116;
      const y = 34 + r * 98;
      ram.fillStyle = '#142238';
      ram.fillRect(x, y, 102, 82);
      ram.strokeStyle = '#334155';
      ram.lineWidth = 2;
      ram.strokeRect(x, y, 102, 82);
      ram.fillStyle = '#7DD3FC';
      ram.font = 'bold 14px monospace';
      ram.textAlign = 'center';
      ram.fillText('DRAM', x + 51, y + 36);
      ram.fillStyle = '#94A3B8';
      ram.font = '12px monospace';
      ram.fillText(`BANK ${r * 4 + c}`, x + 51, y + 58);
    }
  }
  const ramChipMap = finalizeColorTexture(ramCanvas, maxAnisotropy);

  // 5. Studio Lab Floor Grid Texture
  const [floorCanvas, floor] = makeCanvas(512, 512);
  floor.fillStyle = '#09101C';
  floor.fillRect(0, 0, 512, 512);
  floor.strokeStyle = 'rgba(56,189,248,0.11)';
  floor.lineWidth = 2;
  floor.strokeRect(0, 0, 512, 512);
  floor.strokeStyle = 'rgba(148,163,184,0.06)';
  floor.lineWidth = 1;
  for (let i = 64; i < 512; i += 64) {
    floor.beginPath();
    floor.moveTo(i, 0);
    floor.lineTo(i, 512);
    floor.stroke();
    floor.beginPath();
    floor.moveTo(0, i);
    floor.lineTo(512, i);
    floor.stroke();
  }
  const floorMap = finalizeColorTexture(floorCanvas, maxAnisotropy, true);
  floorMap.repeat.set(16, 16);

  // 6. Soft Radial Contact Shadow Texture
  const [shadowCanvas, sh] = makeCanvas(256, 256);
  const grad = sh.createRadialGradient(128, 128, 18, 128, 128, 122);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sh.fillStyle = grad;
  sh.fillRect(0, 0, 256, 256);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.needsUpdate = true;

  return {
    pcbMap,
    cpuLidMap,
    cpuDieMap,
    ramChipMap,
    floorMap,
    contactShadowMap,
    dispose: () => {
      pcbMap.dispose();
      cpuLidMap.dispose();
      cpuDieMap.dispose();
      ramChipMap.dispose();
      floorMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
