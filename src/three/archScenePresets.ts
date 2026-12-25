import type { ArchVisualType } from '../types';

export type ArchAnchorKey =
  | 'case'
  | 'motherboard'
  | 'cpu'
  | 'uc'
  | 'ual'
  | 'registers'
  | 'ram'
  | 'rom'
  | 'ssd'
  | 'chipset'
  | 'bus_data'
  | 'bus_addr'
  | 'bus_ctrl';

export interface ArchCalloutDef {
  anchor: ArchAnchorKey;
  fr: string;
  ar: string;
  color: string;
}

export type ArchDataFlowMode =
  | 'overview'
  | 'cpu_cycle'
  | 'ram_rw'
  | 'buses'
  | 'boot'
  | 'hierarchy'
  | 'logic';

export interface ArchScenePreset {
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  explode: number; // 0 closed -> 1 full disassembly
  caseOpen: number; // 0 glass closed -> 1 exterior hidden/opened
  cpuOpen: number; // 0 cooler closed -> 1 lid lifted showing UC/UAL/Registres
  ramLift: number; // 0 seated -> 1 lifted exposing DRAM matrix
  flowMode: ArchDataFlowMode;
  diorama: 'none' | 'ieee754' | 'binary' | 'hierarchy' | 'logic_gates' | 'karnaugh';
  highlightParts: ArchAnchorKey[];
  callouts: ArchCalloutDef[];
}

export const ARCH_SCENE_PRESETS: Record<ArchVisualType, ArchScenePreset> = {
  overview: {
    cameraPos: [6.4, 4.9, 6.8],
    cameraTarget: [0.0, 1.35, 0.0],
    explode: 0.38,
    caseOpen: 0.65,
    cpuOpen: 0.45,
    ramLift: 0.15,
    flowMode: 'overview',
    diorama: 'none',
    highlightParts: ['motherboard', 'cpu', 'ram', 'ssd'],
    callouts: [
      { anchor: 'motherboard', fr: 'Carte mère', ar: 'اللوحة الأم', color: '#38BDF8' },
      { anchor: 'cpu', fr: 'Processeur (CPU)', ar: 'المعالج المركزي', color: '#818CF8' },
      { anchor: 'ram', fr: 'Mémoire vive (RAM)', ar: 'الذاكرة العشوائية', color: '#34D399' },
      { anchor: 'rom', fr: 'Mémoire morte (ROM)', ar: 'ذاكرة الإقلاع', color: '#FBBF24' },
    ],
  },
  cpu: {
    cameraPos: [-0.9, 3.25, 2.35],
    cameraTarget: [-0.65, 1.68, -0.32],
    explode: 0.55,
    caseOpen: 1.0,
    cpuOpen: 1.0,
    ramLift: 0.1,
    flowMode: 'cpu_cycle',
    diorama: 'none',
    highlightParts: ['cpu', 'uc', 'ual', 'registers'],
    callouts: [
      { anchor: 'uc', fr: 'Unité de commande (UC)', ar: 'وحدة التحكم', color: '#818CF8' },
      { anchor: 'ual', fr: 'Unité Arith. et Logique (UAL)', ar: 'وحدة الحساب والمنطق', color: '#38BDF8' },
      { anchor: 'registers', fr: 'Registres (PC, RI, ACC)', ar: 'السجلات الداخلية', color: '#34D399' },
    ],
  },
  ram: {
    cameraPos: [3.2, 2.95, 2.65],
    cameraTarget: [1.18, 1.55, -0.18],
    explode: 0.52,
    caseOpen: 1.0,
    cpuOpen: 0.35,
    ramLift: 0.85,
    flowMode: 'ram_rw',
    diorama: 'none',
    highlightParts: ['ram', 'bus_data', 'bus_addr'],
    callouts: [
      { anchor: 'ram', fr: 'Mémoire vive (RAM)', ar: 'الذاكرة العشوائية المتطايرة', color: '#34D399' },
      { anchor: 'bus_addr', fr: "Bus d'adresse (n bits)", ar: 'ناقل العناوين', color: '#38BDF8' },
      { anchor: 'bus_data', fr: 'Bus de données (↔)', ar: 'ناقل البيانات ثنائي الاتجاه', color: '#34D399' },
    ],
  },
  buses: {
    cameraPos: [0.35, 5.2, 4.9],
    cameraTarget: [0.25, 0.95, 0.1],
    explode: 0.65,
    caseOpen: 1.0,
    cpuOpen: 0.55,
    ramLift: 0.25,
    flowMode: 'buses',
    diorama: 'none',
    highlightParts: ['bus_addr', 'bus_data', 'bus_ctrl', 'cpu', 'ram'],
    callouts: [
      { anchor: 'bus_addr', fr: "Bus d'adresse →", ar: 'ناقل العناوين (اتجاه واحد)', color: '#38BDF8' },
      { anchor: 'bus_data', fr: 'Bus de données ↔', ar: 'ناقل البيانات (اتجاهان)', color: '#34D399' },
      { anchor: 'bus_ctrl', fr: 'Bus de contrôle', ar: 'ناقل التحكم (R/W, Horloge)', color: '#FBBF24' },
    ],
  },
  hierarchy: {
    cameraPos: [4.8, 3.6, 5.6],
    cameraTarget: [0.0, 1.9, 0.0],
    explode: 0.6,
    caseOpen: 1.0,
    cpuOpen: 0.8,
    ramLift: 0.45,
    flowMode: 'hierarchy',
    diorama: 'hierarchy',
    highlightParts: ['registers', 'ram', 'ssd'],
    callouts: [
      { anchor: 'registers', fr: 'Registres (< 1 ns)', ar: 'الأسرع والأصغر حجماً', color: '#818CF8' },
      { anchor: 'ram', fr: 'RAM (50–100 ns)', ar: 'ذاكرة العمل الرئيسية', color: '#34D399' },
      { anchor: 'ssd', fr: 'Stockage SSD (NVMe)', ar: 'تخزين دائم كبير السعة', color: '#FBBF24' },
    ],
  },
  rom: {
    cameraPos: [2.8, 3.05, 4.15],
    cameraTarget: [0.75, 0.95, 0.95],
    explode: 0.45,
    caseOpen: 1.0,
    cpuOpen: 0.2,
    ramLift: 0.0,
    flowMode: 'boot',
    diorama: 'none',
    highlightParts: ['rom', 'chipset', 'ram'],
    callouts: [
      { anchor: 'rom', fr: 'ROM / BIOS (Non-volatile)', ar: 'ذاكرة الإقلاع الدائمة', color: '#FBBF24' },
      { anchor: 'chipset', fr: 'Chipset & E/S', ar: 'رقاقة التحكم والمداخل', color: '#38BDF8' },
      { anchor: 'ram', fr: 'Chargement OS → RAM', ar: 'تحميل النظام نحو الرام', color: '#34D399' },
    ],
  },
  ieee754: {
    cameraPos: [0.0, 3.15, 5.6],
    cameraTarget: [0.0, 2.35, 0.0],
    explode: 0.4,
    caseOpen: 1.0,
    cpuOpen: 0.9,
    ramLift: 0.0,
    flowMode: 'cpu_cycle',
    diorama: 'ieee754',
    highlightParts: ['ual', 'registers'],
    callouts: [
      { anchor: 'ual', fr: 'Traitement UAL / FPU', ar: 'معالجة الأعداد الحقيقية', color: '#38BDF8' },
      { anchor: 'registers', fr: 'Format IEEE 754 (32 bits)', ar: 'إشارة (1) + أس (8) + مانتيسا (23)', color: '#FBBF24' },
    ],
  },
  binary: {
    cameraPos: [0.0, 3.1, 5.5],
    cameraTarget: [0.0, 2.3, 0.0],
    explode: 0.42,
    caseOpen: 1.0,
    cpuOpen: 0.85,
    ramLift: 0.15,
    flowMode: 'cpu_cycle',
    diorama: 'binary',
    highlightParts: ['registers', 'ual'],
    callouts: [
      { anchor: 'registers', fr: 'Registre 8 bits', ar: 'سجل ثنائي (المتمم إلى 2)', color: '#34D399' },
      { anchor: 'ual', fr: 'Addition binaire (UAL)', ar: 'العمليات الحسابية الثنائية', color: '#38BDF8' },
    ],
  },
  logic_gates: {
    cameraPos: [0.0, 3.3, 5.4],
    cameraTarget: [0.0, 2.35, 0.0],
    explode: 0.35,
    caseOpen: 1.0,
    cpuOpen: 0.85,
    ramLift: 0.0,
    flowMode: 'logic',
    diorama: 'logic_gates',
    highlightParts: ['ual', 'uc'],
    callouts: [
      { anchor: 'ual', fr: 'Portes logiques (ET/OU/NON)', ar: 'أساس وحدة الحساب والمنطق', color: '#38BDF8' },
      { anchor: 'uc', fr: 'Lois de De Morgan', ar: 'تبسيط الدارات المنطقية', color: '#818CF8' },
    ],
  },
  karnaugh: {
    cameraPos: [0.0, 3.65, 5.1],
    cameraTarget: [0.0, 2.35, 0.0],
    explode: 0.35,
    caseOpen: 1.0,
    cpuOpen: 0.85,
    ramLift: 0.0,
    flowMode: 'logic',
    diorama: 'karnaugh',
    highlightParts: ['ual', 'uc'],
    callouts: [
      { anchor: 'ual', fr: 'Table de Karnaugh (Gray)', ar: 'تبسيط الدوال البوليانية', color: '#34D399' },
    ],
  },
};

export interface CameraQuickPreset {
  id: 'exterior' | 'motherboard' | 'inside_cpu' | 'ram' | 'exploded';
  labelAr: string;
  labelFr: string;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  explode: number;
  caseOpen: number;
  cpuOpen: number;
  ramLift: number;
}

export const QUICK_CAMERA_PRESETS: CameraQuickPreset[] = [
  {
    id: 'exterior',
    labelAr: 'من الخارج',
    labelFr: 'Extérieur',
    cameraPos: [6.8, 3.8, 7.2],
    cameraTarget: [0.0, 1.55, 0.0],
    explode: 0.0,
    caseOpen: 0.0,
    cpuOpen: 0.0,
    ramLift: 0.0,
  },
  {
    id: 'motherboard',
    labelAr: 'اللوحة الأم',
    labelFr: 'Carte mère',
    cameraPos: [0.8, 6.2, 4.3],
    cameraTarget: [0.15, 0.65, 0.0],
    explode: 0.28,
    caseOpen: 1.0,
    cpuOpen: 0.0,
    ramLift: 0.0,
  },
  {
    id: 'inside_cpu',
    labelAr: 'داخل المعالج',
    labelFr: 'Intérieur CPU',
    cameraPos: [-0.85, 3.05, 2.25],
    cameraTarget: [-0.65, 1.55, -0.32],
    explode: 0.55,
    caseOpen: 1.0,
    cpuOpen: 1.0,
    ramLift: 0.0,
  },
  {
    id: 'ram',
    labelAr: 'الذاكرة RAM',
    labelFr: 'Mémoire RAM',
    cameraPos: [3.2, 2.9, 2.5],
    cameraTarget: [1.18, 1.45, -0.18],
    explode: 0.5,
    caseOpen: 1.0,
    cpuOpen: 0.2,
    ramLift: 0.85,
  },
  {
    id: 'exploded',
    labelAr: 'تفكيك كامل',
    labelFr: 'Vue éclatée',
    cameraPos: [6.2, 4.8, 6.2],
    cameraTarget: [0.0, 1.55, 0.0],
    explode: 1.0,
    caseOpen: 1.0,
    cpuOpen: 1.0,
    ramLift: 1.0,
  },
];
