import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Eye, EyeOff, RotateCcw } from 'lucide-react';
import type { ArchTermFromDoc, ArchVisualType } from '../types';
import { createArchTextures } from '../three/archMaterials';
import { buildArchHardwareScene, type ArchHardwareRig } from '../three/archHardwareBuilder';
import {
  ARCH_SCENE_PRESETS,
  QUICK_CAMERA_PRESETS,
  type ArchAnchorKey,
  type ArchCalloutDef,
  type CameraQuickPreset,
} from '../three/archScenePresets';

export interface ArchFocusRequest {
  anchor: ArchAnchorKey;
  seq: number;
}

interface Arch3DStageProps {
  visualType: ArchVisualType;
  isPlaying: boolean;
  showArabic: boolean;
  slideLabel: string;
  dynamicTerms?: ArchTermFromDoc[];
  focusRequest?: ArchFocusRequest | null;
  onPartFocus?: (partKey: ArchAnchorKey) => void;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _projVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

const ANCHOR_COLORS: Record<ArchAnchorKey, string> = {
  case: '#94A3B8',
  motherboard: '#38BDF8',
  cpu: '#818CF8',
  uc: '#818CF8',
  ual: '#38BDF8',
  registers: '#60A5FA',
  ram: '#34D399',
  rom: '#FBBF24',
  ssd: '#F59E0B',
  chipset: '#38BDF8',
  bus_data: '#34D399',
  bus_addr: '#38BDF8',
  bus_ctrl: '#FBBF24',
};

const VALID_ANCHOR_SET = new Set<ArchAnchorKey>([
  'case',
  'motherboard',
  'cpu',
  'uc',
  'ual',
  'registers',
  'ram',
  'rom',
  'ssd',
  'chipset',
  'bus_data',
  'bus_addr',
  'bus_ctrl',
]);

export function inferAnchorFromTerm(
  term: ArchTermFromDoc,
  fallbackVisual: ArchVisualType
): ArchAnchorKey {
  if (term.anchor && VALID_ANCHOR_SET.has(term.anchor)) {
    return term.anchor;
  }
  const text = `${term.fr} ${term.ar}`.toLowerCase();
  if (/bus.*donn|data\s*bus|بيانات/.test(text)) return 'bus_data';
  if (/bus.*adress|address\s*bus|عناوين/.test(text)) return 'bus_addr';
  if (/bus.*contr|control\s*bus|تحكم/.test(text)) return 'bus_ctrl';
  if (/(\buc\b|unit[ée]\s+de\s+commande|وحدة\s+التحكم|décodeur)/.test(text)) return 'uc';
  if (/(\bual\b|\balu\b|arithm|logique|وحدة\s+الحساب)/.test(text)) return 'ual';
  if (/registre|accumulateur|\bacc\b|\bpc\b|\bri\b|\bco\b|سجل|ieee|mantisse|exposant|binaire|compl/.test(text))
    return 'registers';
  if (/(\bram\b|vive|dram|sram|mémoire\s+centrale|ذاكرة\s+عشوائية)/.test(text)) return 'ram';
  if (/(\brom\b|morte|bios|uefi|eeprom|eprom|إقلاع|دائمة)/.test(text)) return 'rom';
  if (/(ssd|hdd|disque|nvme|stockage|تخزين|قرص)/.test(text)) return 'ssd';
  if (/(chipset|pont|southbridge|northbridge|e\/s|entr[ée]e.*sortie|رقاقة)/.test(text)) return 'chipset';
  if (/(carte\s+m[èe]re|motherboard|لوحة\s+الأم|socket)/.test(text)) return 'motherboard';
  if (/(processeur|\bcpu\b|microprocesseur|معالج|horloge|fréquence)/.test(text)) return 'cpu';
  if (/(bo[îi]tier|ch[âa]ssis|هيكل|حاسوب)/.test(text)) return 'case';

  const fallbackByVisual: Record<ArchVisualType, ArchAnchorKey> = {
    overview: 'motherboard',
    cpu: 'cpu',
    ram: 'ram',
    buses: 'bus_data',
    hierarchy: 'ram',
    rom: 'rom',
    ieee754: 'ual',
    binary: 'registers',
    logic_gates: 'ual',
    karnaugh: 'ual',
  };
  return fallbackByVisual[fallbackVisual] ?? 'motherboard';
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const Arch3DStage: React.FC<Arch3DStageProps> = ({
  visualType,
  isPlaying,
  showArabic,
  slideLabel,
  dynamicTerms,
  focusRequest,
  onPartFocus,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<Map<number, HTMLButtonElement | null>>(new Map());

  const [dockOpen, setDockOpen] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [explodeValue, setExplodeValue] = useState<number>(
    ARCH_SCENE_PRESETS[visualType].explode
  );
  const [activePresetId, setActivePresetId] = useState<string>('auto');

  const scenePreset = useMemo(() => ARCH_SCENE_PRESETS[visualType], [visualType]);

  // Prefer verbatim French/Arabic terms extracted from the user's uploaded documents;
  // fall back to scene defaults only for older episodes without termsFromDoc.
  const activeCallouts = useMemo<ArchCalloutDef[]>(() => {
    if (dynamicTerms && dynamicTerms.length > 0) {
      return dynamicTerms.slice(0, 5).map((term) => {
        const anchor = inferAnchorFromTerm(term, visualType);
        return {
          anchor,
          fr: term.fr,
          ar: term.ar,
          color: ANCHOR_COLORS[anchor] ?? '#38BDF8',
        };
      });
    }
    return scenePreset.callouts;
  }, [dynamicTerms, visualType, scenePreset]);

  // Mutable refs so React updates never tear down WebGL canvas
  const stateRef = useRef({
    visualType,
    isPlaying,
    explode: scenePreset.explode,
    caseOpen: scenePreset.caseOpen,
    cpuOpen: scenePreset.cpuOpen,
    ramLift: scenePreset.ramLift,
    flowMode: scenePreset.flowMode,
    diorama: scenePreset.diorama,
    showLabels: true,
    camTransitionActive: true,
    callouts: activeCallouts,
    onPartFocus,
  });

  stateRef.current.isPlaying = isPlaying;
  stateRef.current.showLabels = showLabels;
  stateRef.current.onPartFocus = onPartFocus;
  stateRef.current.callouts = activeCallouts;

  // Apply new preset smoothly whenever the active slide's visualType changes
  useEffect(() => {
    const p = ARCH_SCENE_PRESETS[visualType];
    stateRef.current.visualType = visualType;
    stateRef.current.explode = p.explode;
    stateRef.current.caseOpen = p.caseOpen;
    stateRef.current.cpuOpen = p.cpuOpen;
    stateRef.current.ramLift = p.ramLift;
    stateRef.current.flowMode = p.flowMode;
    stateRef.current.diorama = p.diorama;
    _targetCamPos.set(...p.cameraPos);
    _targetLookAt.set(...p.cameraTarget);
    stateRef.current.camTransitionActive = true;
    setExplodeValue(p.explode);
    setActivePresetId('auto');
  }, [visualType]);

  const applyQuickPreset = (preset: CameraQuickPreset) => {
    stateRef.current.explode = preset.explode;
    stateRef.current.caseOpen = preset.caseOpen;
    stateRef.current.cpuOpen = preset.cpuOpen;
    stateRef.current.ramLift = preset.ramLift;
    _targetCamPos.set(...preset.cameraPos);
    _targetLookAt.set(...preset.cameraTarget);
    stateRef.current.camTransitionActive = true;
    setExplodeValue(preset.explode);
    setActivePresetId(preset.id);
  };

  const handleExplodeSlider = (val: number) => {
    setExplodeValue(val);
    stateRef.current.explode = val;
    if (val > 0.15) {
      stateRef.current.caseOpen = Math.min(1, val * 1.45);
    } else {
      stateRef.current.caseOpen = 0;
    }
    if (val > 0.55) {
      stateRef.current.cpuOpen = Math.min(1, (val - 0.35) * 1.5);
      stateRef.current.ramLift = Math.min(1, (val - 0.45) * 1.6);
    } else {
      stateRef.current.cpuOpen = val * 0.6;
      stateRef.current.ramLift = val * 0.4;
    }
    setActivePresetId('custom');
  };

  const focusAnchor = (anchorKey: ArchAnchorKey) => {
    if (anchorKey === 'cpu' || anchorKey === 'uc' || anchorKey === 'ual' || anchorKey === 'registers') {
      applyQuickPreset(QUICK_CAMERA_PRESETS[2]);
    } else if (anchorKey === 'ram' || anchorKey === 'bus_data' || anchorKey === 'bus_addr') {
      applyQuickPreset(QUICK_CAMERA_PRESETS[3]);
    } else if (anchorKey === 'motherboard' || anchorKey === 'chipset' || anchorKey === 'rom' || anchorKey === 'ssd') {
      applyQuickPreset(QUICK_CAMERA_PRESETS[1]);
    } else {
      applyQuickPreset(QUICK_CAMERA_PRESETS[0]);
    }
    stateRef.current.onPartFocus?.(anchorKey);
  };

  // Focus camera when parent clicks a document term card
  useEffect(() => {
    if (!focusRequest) return;
    focusAnchor(focusRequest.anchor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest?.seq]);

  // Keyboard shortcut 'H' to toggle HUD dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Main Three.js Scene Lifecycle (mounted once)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070d18);
    scene.fog = new THREE.FogExp2(0x070d18, 0.04);

    // Mandatory studio environment reflection map
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    const initPreset = ARCH_SCENE_PRESETS[stateRef.current.visualType];
    camera.position.set(...initPreset.cameraPos);
    _targetCamPos.set(...initPreset.cameraPos);
    _targetLookAt.set(...initPreset.cameraTarget);

    // Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initPreset.cameraTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.0;
    controls.maxDistance = 14.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.addEventListener('start', () => {
      stateRef.current.camTransitionActive = false;
    });
    controls.update();

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    keyLight.position.set(6.5, 9.5, 6.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-6.0, 4.5, -5.5);
    scene.add(rimLight);

    // Procedural Textures + Composite Hardware Rig
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createArchTextures(maxAniso);
    const rig: ArchHardwareRig = buildArchHardwareScene(textures, isSoftwareGl);
    scene.add(rig.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycaster for click-to-focus on 3D hardware parts
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(rig.clickables, false);
      if (hits.length > 0) {
        const key = hits[0].object.userData?.partKey as ArchAnchorKey | undefined;
        if (key) {
          focusAnchor(key);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for responsive container
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Animation Loop with Software-WebGL fence pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    const startTime = lastTime;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateProjectedLabels() {
      const st = stateRef.current;
      const w = container!.clientWidth;
      const h = container!.clientHeight;
      const anchorStackCounts = new Map<ArchAnchorKey, number>();

      st.callouts.forEach((callout, idx) => {
        const el = labelElsRef.current.get(idx);
        if (!el) return;
        if (!st.showLabels) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }
        const anchor = rig.anchors[callout.anchor];
        if (!anchor) return;
        anchor.getWorldPosition(_projVec);
        _projVec.project(camera);
        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }
        const stackIdx = anchorStackCounts.get(callout.anchor) ?? 0;
        anchorStackCounts.set(callout.anchor, stackIdx + 1);

        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h - stackIdx * 42;
        const clampedX = Math.max(92, Math.min(w - 92, sx));
        const clampedY = Math.max(58, Math.min(h - 96, sy));
        el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      });
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      const st = stateRef.current;

      // Smooth cinematic camera glide
      if (st.camTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 3.6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 3.6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 3.6, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, 4.0, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, 4.0, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, 4.0, dt);

        if (
          camera.position.distanceTo(_targetCamPos) < 0.035 &&
          controls.target.distanceTo(_targetLookAt) < 0.03
        ) {
          st.camTransitionActive = false;
        }
      } else if (st.isPlaying) {
        // Gentle documentary orbital drift while professor narrates
        const relX = camera.position.x - controls.target.x;
        const relZ = camera.position.z - controls.target.z;
        const angle = dt * 0.085;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        camera.position.x = controls.target.x + relX * cos - relZ * sin;
        camera.position.z = controls.target.z + relX * sin + relZ * cos;
      }

      controls.update();

      // Update hardware simulation, fans, disassembly, data packets & dioramas
      rig.updateSimulation(elapsed, dt, {
        isPlaying: st.isPlaying,
        explode: st.explode,
        caseOpen: st.caseOpen,
        cpuOpen: st.cpuOpen,
        ramLift: st.ramLift,
        flowMode: st.flowMode,
        activeDiorama: st.diorama,
      });

      renderer.render(scene, camera);
      updateProjectedLabels();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      rig.dispose();
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[420px] sm:h-[490px] lg:h-[530px] rounded-2xl overflow-hidden border border-slate-200/90 bg-[#070D18] shadow-sm select-none">
      {/* Isolated WebGL Canvas Mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Scene Badge (no backdrop-filter over WebGL!) */}
      <div className="absolute top-3 left-3 pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#09101C]/88 border border-slate-700/70 text-[11px] font-mono text-slate-200">
        <span className="text-sky-300 font-bold">3D LAB</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span dir="auto" className="truncate max-w-[200px] sm:max-w-[300px]">
          {slideLabel}
        </span>
      </div>

      {/* Real-time 3D-Projected Verbatim French/Arabic Callouts */}
      {activeCallouts.map((callout, idx) => (
        <button
          key={`${visualType}-${callout.anchor}-${callout.fr}-${idx}`}
          ref={(el) => {
            labelElsRef.current.set(idx, el);
          }}
          type="button"
          onClick={() => focusAnchor(callout.anchor)}
          style={{ opacity: 0, left: 0, top: 0, borderColor: `${callout.color}66` }}
          className="absolute z-10 px-2.5 py-1.5 rounded-lg bg-[#091224]/92 border text-start transition-opacity duration-150 cursor-pointer hover:brightness-125 max-w-[200px]"
          title={`${callout.fr} — ${callout.ar}`}
        >
          <div className="flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: callout.color }}
            />
            <span className="text-[10px] font-mono font-bold text-white truncate" dir="ltr">
              {callout.fr}
            </span>
          </div>
          <div className="text-[10px] text-slate-300 truncate leading-tight" dir="rtl">
            {callout.ar}
          </div>
        </button>
      ))}

      {/* Unified Collapsible Bottom Control Dock (no backdrop-filter over WebGL!) */}
      <div
        className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 w-[min(96%,860px)]"
        dir={showArabic ? 'rtl' : 'ltr'}
      >
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          data-testid="arch-3d-toggle-dock"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0C1628]/92 border border-slate-700 text-[11px] font-semibold text-slate-200 hover:text-white cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>
            {dockOpen
              ? showArabic
                ? 'إخفاء أدوات 3D'
                : 'Masquer contrôles 3D'
              : showArabic
              ? 'إظهار أدوات 3D'
              : 'Contrôles 3D'}
          </span>
        </button>

        {dockOpen && (
          <div className="w-full rounded-2xl bg-[#0A1324]/95 border border-slate-700/85 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-xl">
            {/* Quick Camera Views */}
            <div className="flex flex-wrap items-center gap-1">
              {QUICK_CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyQuickPreset(preset)}
                  data-testid={`arch-3d-preset-${preset.id}`}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activePresetId === preset.id
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800/90 text-slate-300 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  {showArabic ? preset.labelAr : preset.labelFr}
                </button>
              ))}
            </div>

            {/* Exploded View Slider */}
            <div className="flex items-center gap-2 min-w-[165px]">
              <span className="text-[11px] font-semibold text-slate-300 whitespace-nowrap">
                {showArabic ? 'تفكيك' : 'Éclater'}
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={explodeValue}
                onChange={(e) => handleExplodeSlider(Number(e.target.value))}
                aria-label={showArabic ? 'مستوى تفكيك المكونات' : 'Niveau de vue éclatée'}
                className="flex-1 accent-sky-500 cursor-pointer"
              />
              <span className="text-[10px] font-mono text-sky-300 tabular-nums w-8 text-center">
                {Math.round(explodeValue * 100)}%
              </span>
            </div>

            {/* Utility toggles */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowLabels((prev) => !prev)}
                title={showArabic ? 'إظهار/إخفاء التسميات' : 'Afficher/masquer les labels'}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
              >
                {showLabels ? <Eye className="w-3.5 h-3.5 text-sky-300" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{showArabic ? 'التسميات' : 'Labels'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = ARCH_SCENE_PRESETS[visualType];
                  stateRef.current.explode = p.explode;
                  stateRef.current.caseOpen = p.caseOpen;
                  stateRef.current.cpuOpen = p.cpuOpen;
                  stateRef.current.ramLift = p.ramLift;
                  _targetCamPos.set(...p.cameraPos);
                  _targetLookAt.set(...p.cameraTarget);
                  stateRef.current.camTransitionActive = true;
                  setExplodeValue(p.explode);
                  setActivePresetId('auto');
                }}
                title={showArabic ? 'إعادة زاوية الكاميرا' : 'Réinitialiser la caméra'}
                className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
