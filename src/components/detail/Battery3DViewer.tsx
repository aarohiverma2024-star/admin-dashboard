import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  Cpu,
  Eye,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BatteryPack, BatteryStatus } from '../../types/battery';
import {
  formatCurrent,
  formatDateTimeIST,
  formatVoltage,
  STATUS_HEX,
  STATUS_META,
} from '../../utils/formatters';

interface Battery3DViewerProps {
  battery: BatteryPack;
  status: BatteryStatus;
  compactHero?: boolean;
  onOpenFullDetails?: () => void;
}

type CameraPreset = 'iso' | 'front' | 'rear' | 'left' | 'right' | 'top' | 'bottom';
type RenderMode = 'presentation' | 'technical';

interface PartMeta {
  id: string;
  name: string;
  category: string;
  description: string;
  explodeOffset: [number, number, number];
  labelAnchor: [number, number, number];
  getContextNotes: (battery: BatteryPack, status: BatteryStatus) => Array<{ k: string; v: string }>;
}

const PART_CATALOG: PartMeta[] = [
  {
    id: 'top_cover',
    name: 'CNC Top Cover & Live SOC Array',
    category: 'Enclosure Assembly',
    description:
      'Sealed upper anodized lid featuring laser-etched pack identification, perimeter hex bolts, and a 10-segment live SOC telemetry lightbar.',
    explodeOffset: [0, 1.45, 0],
    labelAnchor: [0, 0.78, 0],
    getContextNotes: (b, s) => [
      { k: 'Pack Status', v: STATUS_META[s].label },
      { k: 'Battery ID', v: b.id },
      { k: 'Geometry', v: 'Illustrative Conceptual Shell' },
    ],
  },
  {
    id: 'main_enclosure',
    name: 'Extruded Aluminum Chassis',
    category: 'Structural Housing',
    description:
      'Ribbed industrial aluminum pack housing with reinforced corner bumpers designed to shield internal cell stacks from road shock.',
    explodeOffset: [0, -0.4, 0],
    labelAnchor: [-1.48, 0, 0.92],
    getContextNotes: (b) => [
      { k: 'Pack Temp (BMS)', v: `${b.packTempC.toFixed(1)} °C` },
      { k: 'Nickname', v: b.nickname },
      { k: 'CAD Slot', v: 'GLB / GLTF Loader Ready' },
    ],
  },
  {
    id: 'cooling_fins',
    name: 'Thermal Heatsink Fins & Flanges',
    category: 'Thermal & Mounting',
    description:
      'Extruded lateral heatsink channels paired with four slotted chassis mounting brackets for rigid EV frame installation.',
    explodeOffset: [0, 0, 1.0],
    labelAnchor: [1.65, -0.25, 0.95],
    getContextNotes: (b) => [
      { k: 'BMS Temperature', v: `${b.packTempC.toFixed(1)} °C` },
      { k: 'Mounting', v: 'Illustrative 4-point flange' },
    ],
  },
  {
    id: 'hv_terminals',
    name: 'HV+ / HV− Power Terminals',
    category: 'High-Current Interface',
    description:
      'High-current insulated positive and negative terminal lugs with copper busbar studs where Daly BMS Terminal Voltage and Current are sensed.',
    explodeOffset: [1.18, 0.45, 0],
    labelAnchor: [1.45, 0.55, 0.42],
    getContextNotes: (b) => [
      { k: 'Terminal Voltage', v: `${formatVoltage(b.terminalVoltage)} (Daly BMS)` },
      { k: 'Pack Current', v: formatCurrent(b.current) },
      { k: 'Sign Convention', v: '+ Charging / − Discharging' },
    ],
  },
  {
    id: 'bms_connector',
    name: 'Daly BMS Controller & Harness',
    category: 'BMS Telemetry',
    description:
      'Internal Daly BMS PCB module and waterproof aviation telemetry harness reporting coulomb-counted SOC, terminal voltage, and fault flags.',
    explodeOffset: [1.15, 0.25, -0.62],
    labelAnchor: [1.35, 0.3, -0.55],
    getContextNotes: (b) => [
      { k: 'BMS Firmware', v: b.dalyBmsFirmware },
      { k: 'SOC (Coulomb)', v: `${b.soc}%` },
      { k: 'Fault Code', v: b.faultCode ?? 'None active' },
    ],
  },
  {
    id: 'gnss_module',
    name: 'GNSS & IoT SIM Antenna Pod',
    category: 'Telematics & Tracking',
    description:
      'Low-profile telematics module housing the 1 Hz GNSS receiver (1-min reporting while awake) and cellular M2M SIM uplink.',
    explodeOffset: [-1.05, 1.05, -0.38],
    labelAnchor: [-1.1, 0.85, -0.35],
    getContextNotes: (b) => [
      { k: 'Carrier (Sample)', v: b.sim.carrier },
      { k: 'GNSS Accuracy', v: `±${b.location.accuracyMeters} m` },
      { k: 'Reporting', v: 'Every 1 min while awake' },
    ],
  },
  {
    id: 'cell_array',
    name: 'Conceptual NMC Cell Stack',
    category: 'Internal Core (Illustrative)',
    description:
      'Conceptual series-parallel prismatic NMC module array with nickel busbar interconnects. Official internal CAD drawings pending.',
    explodeOffset: [0, 0.35, 0],
    labelAnchor: [0, 0.12, 0],
    getContextNotes: (b) => [
      { k: 'State of Charge', v: `${b.soc}% (recalibrated at rest)` },
      { k: 'Accuracy Target', v: 'Pending client confirmation' },
      { k: 'CAD Status', v: 'Conceptual — Illustrative only' },
    ],
  },
];

const CAMERA_PRESETS: Record<CameraPreset, [number, number, number]> = {
  iso: [4.3, 2.75, 4.45],
  front: [0, 0.55, 5.9],
  rear: [0, 0.55, -5.9],
  left: [-6.1, 0.55, 0],
  right: [6.1, 0.55, 0],
  top: [0.01, 6.4, 0.01],
  bottom: [0.01, -6.1, 0.01],
};

interface ProjectedLabel {
  id: string;
  name: string;
  x: number;
  y: number;
  visible: boolean;
}

function createNameplateTexture(battery: BatteryPack, status: BatteryStatus): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0A101D';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 236);

  // Accent bar
  ctx.fillStyle = STATUS_HEX[status];
  ctx.fillRect(28, 30, 10, 54);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 44px Inter, sans-serif';
  ctx.fillText(battery.id, 52, 68);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 20px Inter, sans-serif';
  ctx.fillText(`NMC FLEET · ${battery.nickname.toUpperCase()}`, 52, 98);

  // Divider
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(28, 122, 456, 2);

  // Telemetry readings etched onto pack HUD
  ctx.fillStyle = '#64748B';
  ctx.font = '600 16px Inter, sans-serif';
  ctx.fillText('SOC', 32, 156);
  ctx.fillText('TERMINAL V', 168, 156);
  ctx.fillText('CURRENT', 344, 156);

  ctx.fillStyle = STATUS_HEX[status];
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.fillText(`${battery.soc}%`, 32, 198);

  ctx.fillStyle = '#F1F5F9';
  ctx.fillText(`${battery.terminalVoltage.toFixed(1)}V`, 168, 198);

  const sign = battery.current > 0 ? '+' : '';
  ctx.fillStyle =
    battery.current > 0 ? '#10B981' : battery.current < 0 ? '#3B82F6' : '#94A3B8';
  ctx.fillText(`${sign}${battery.current.toFixed(1)}A`, 344, 198);

  ctx.fillStyle = '#475569';
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillText(`${battery.dalyBmsFirmware} · ILLUSTRATIVE 3D DIGITAL TWIN`, 32, 230);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function Battery3DViewer({
  battery,
  status,
  compactHero = false,
  onOpenFullDetails,
}: Battery3DViewerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const [selectedPartId, setSelectedPartId] = useState<string>('hv_terminals');
  const [exploded, setExploded] = useState<boolean>(false);
  const [renderMode, setRenderMode] = useState<RenderMode>('presentation');
  const [autoSpin, setAutoSpin] = useState<boolean>(compactHero);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);

  const explodedRef = useRef(exploded);
  const renderModeRef = useRef(renderMode);
  const selectedPartRef = useRef(selectedPartId);
  const autoSpinRef = useRef(autoSpin);
  const statusRef = useRef(status);
  const targetCameraPosRef = useRef<THREE.Vector3 | null>(null);
  const targetLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    renderModeRef.current = renderMode;
  }, [renderMode]);

  useEffect(() => {
    selectedPartRef.current = selectedPartId;
  }, [selectedPartId]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const applyCameraPreset = useCallback((preset: CameraPreset) => {
    setAutoSpin(false);
    const [x, y, z] = CAMERA_PRESETS[preset];
    targetCameraPosRef.current = new THREE.Vector3(x, y, z);
    targetLookAtRef.current = new THREE.Vector3(0, 0, 0);
  }, []);

  const handleZoom = useCallback((factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
    dir.multiplyScalar(factor);
    const len = dir.length();
    if (len >= 2.5 && len <= 12) {
      targetCameraPosRef.current = new THREE.Vector3().addVectors(ctrl.target, dir);
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = wrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) await el.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Build PBR WebGL 3D Scene
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090E18');

    const width = host.clientWidth || 640;
    const height = host.clientHeight || 380;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.iso);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    // Studio PBR Reflection Environment (makes brushed aluminum & copper look photorealistic!)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = true;
    controls.minDistance = 2.5;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI - 0.05;
    controlsRef.current = controls;

    const onControlStart = () => {
      targetCameraPosRef.current = null;
      setAutoSpin(false);
    };
    controls.addEventListener('start', onControlStart);

    // Studio Key + Rim + Status Accent Lights
    const keyLight = new THREE.DirectionalLight('#FFFFFF', 1.6);
    keyLight.position.set(5, 8, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#356AE6', 1.1);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const statusGlowLight = new THREE.PointLight(STATUS_HEX[status], 1.2, 6);
    statusGlowLight.position.set(1.8, 0.9, 0.5);
    scene.add(statusGlowLight);

    // Subtle dark studio floor grid
    const grid = new THREE.GridHelper(14, 28, '#1E293B', '#111827');
    grid.position.y = -0.9;
    scene.add(grid);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.ShadowMaterial({ opacity: 0.45 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.89;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // =========================================================================
    // MODULAR INDUSTRIAL EV BATTERY PACK DIGITAL TWIN (GLB/GLTF Slot Ready)
    // =========================================================================
    const rootPack = new THREE.Group();
    scene.add(rootPack);

    const partGroups = new Map<string, THREE.Group>();
    const partMats = new Map<string, THREE.MeshStandardMaterial[]>();
    const clickableMeshes: THREE.Object3D[] = [];

    const registerPart = (id: string, group: THREE.Group, mats: THREE.MeshStandardMaterial[]) => {
      group.userData.partId = id;
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.partId = id;
          child.castShadow = true;
          child.receiveShadow = true;
          clickableMeshes.push(child);
        }
      });
      rootPack.add(group);
      partGroups.set(id, group);
      partMats.set(id, mats);
    };

    // 1. Extruded Aluminum Chassis
    {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: '#1C2536',
        metalness: 0.78,
        roughness: 0.28,
      });
      const railMat = new THREE.MeshStandardMaterial({
        color: '#334155',
        metalness: 0.88,
        roughness: 0.22,
      });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(2.84, 1.06, 1.78), bodyMat));

      const bumperGeo = new THREE.BoxGeometry(0.18, 1.12, 0.18);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const b = new THREE.Mesh(bumperGeo, railMat);
          b.position.set(sx * 1.38, 0, sz * 0.84);
          g.add(b);
        }
      }
      registerPart('main_enclosure', g, [bodyMat, railMat]);
    }

    // 2. CNC Top Cover + Dynamic Canvas Nameplate + 10-Segment Live SOC Bar
    const nameplateTex = createNameplateTexture(battery, status);
    {
      const g = new THREE.Group();
      const lidMat = new THREE.MeshStandardMaterial({
        color: '#111827',
        metalness: 0.72,
        roughness: 0.26,
      });
      const gasketMat = new THREE.MeshStandardMaterial({
        color: '#356AE6',
        emissive: '#1D4ED8',
        emissiveIntensity: 0.35,
        metalness: 0.4,
        roughness: 0.3,
      });
      const boltMat = new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        metalness: 0.95,
        roughness: 0.15,
      });
      const plateMat = new THREE.MeshStandardMaterial({
        map: nameplateTex,
        metalness: 0.2,
        roughness: 0.4,
      });

      const lid = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.14, 1.7), lidMat);
      lid.position.y = 0.6;
      g.add(lid);

      const gasket = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.036, 1.8), gasketMat);
      gasket.position.y = 0.525;
      g.add(gasket);

      // Etched telemetry nameplate on top lid
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.78), plateMat);
      plate.rotation.x = -Math.PI / 2;
      plate.position.set(0.22, 0.675, -0.08);
      g.add(plate);

      // 10-segment live SOC LED gauge bar
      const litSegments = Math.max(1, Math.round(battery.soc / 10));
      const ledOnMat = new THREE.MeshStandardMaterial({
        color: STATUS_HEX[status],
        emissive: STATUS_HEX[status],
        emissiveIntensity: 1.4,
        roughness: 0.2,
      });
      const ledOffMat = new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.5,
      });
      const segGeo = new THREE.BoxGeometry(0.11, 0.03, 0.09);
      for (let i = 0; i < 10; i++) {
        const seg = new THREE.Mesh(segGeo, i < litSegments ? ledOnMat : ledOffMat);
        seg.position.set(-0.66 + i * 0.145, 0.68, 0.58);
        g.add(seg);
      }

      // Perimeter hex bolts
      const boltGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.04, 6);
      for (const x of [-1.22, -0.4, 0.4, 1.22]) {
        for (const z of [-0.73, 0.73]) {
          const bolt = new THREE.Mesh(boltGeo, boltMat);
          bolt.position.set(x, 0.68, z);
          g.add(bolt);
        }
      }

      registerPart('top_cover', g, [lidMat, gasketMat, boltMat]);
    }

    // 3. Side Cooling Fins & Mounting Flanges
    {
      const g = new THREE.Group();
      const finMat = new THREE.MeshStandardMaterial({
        color: '#64748B',
        metalness: 0.88,
        roughness: 0.22,
      });
      const finGeo = new THREE.BoxGeometry(2.38, 0.042, 0.09);
      for (const sz of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const fin = new THREE.Mesh(finGeo, finMat);
          fin.position.set(0, -0.34 + i * 0.135, sz * 0.92);
          g.add(fin);
        }
      }
      const flangeGeo = new THREE.BoxGeometry(0.44, 0.075, 0.25);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const flange = new THREE.Mesh(flangeGeo, finMat);
          flange.position.set(sx * 1.06, -0.49, sz * 1.0);
          g.add(flange);
        }
      }
      registerPart('cooling_fins', g, [finMat]);
    }

    // 4. HV+ / HV- Power Terminals + Orange HV Insulated Cable
    const hvFlowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.68, 0.24, 0.38),
      new THREE.Vector3(2.05, 0.24, 0.42),
      new THREE.Vector3(2.2, -0.1, 0.35),
      new THREE.Vector3(2.05, -0.45, 0.22),
    ]);
    {
      const g = new THREE.Group();
      const posMat = new THREE.MeshStandardMaterial({
        color: '#EA580C',
        metalness: 0.3,
        roughness: 0.35,
      });
      const negMat = new THREE.MeshStandardMaterial({
        color: '#1E293B',
        metalness: 0.5,
        roughness: 0.35,
      });
      const copperMat = new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        metalness: 0.95,
        roughness: 0.18,
      });

      const shroudGeo = new THREE.BoxGeometry(0.26, 0.24, 0.26);
      const studGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.2, 18);

      const posShroud = new THREE.Mesh(shroudGeo, posMat);
      posShroud.position.set(1.5, 0.24, 0.38);
      g.add(posShroud);
      const posStud = new THREE.Mesh(studGeo, copperMat);
      posStud.rotation.z = Math.PI / 2;
      posStud.position.set(1.66, 0.24, 0.38);
      g.add(posStud);

      const negShroud = new THREE.Mesh(shroudGeo, negMat);
      negShroud.position.set(1.5, 0.24, -0.02);
      g.add(negShroud);
      const negStud = new THREE.Mesh(studGeo, copperMat);
      negStud.rotation.z = Math.PI / 2;
      negStud.position.set(1.66, 0.24, -0.02);
      g.add(negStud);

      const hvCable = new THREE.Mesh(
        new THREE.TubeGeometry(hvFlowCurve, 24, 0.04, 12, false),
        posMat
      );
      g.add(hvCable);

      registerPart('hv_terminals', g, [posMat, negMat, copperMat]);
    }

    // 5. Daly BMS Controller PCB & Aviation Harness
    {
      const g = new THREE.Group();
      const connMat = new THREE.MeshStandardMaterial({
        color: '#356AE6',
        metalness: 0.7,
        roughness: 0.25,
      });
      const pcbMat = new THREE.MeshStandardMaterial({
        color: '#065F46',
        metalness: 0.35,
        roughness: 0.4,
      });
      const cableMat = new THREE.MeshStandardMaterial({
        color: '#0F172A',
        metalness: 0.2,
        roughness: 0.6,
      });

      const plug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.115, 0.26, 20),
        connMat
      );
      plug.rotation.z = Math.PI / 2;
      plug.position.set(1.5, 0.18, -0.5);
      g.add(plug);

      // Internal Daly BMS PCB
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 1.1), pcbMat);
      pcb.position.set(1.05, 0.42, -0.05);
      g.add(pcb);

      const bmsCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.6, 0.18, -0.5),
        new THREE.Vector3(1.86, 0.12, -0.56),
        new THREE.Vector3(1.88, -0.22, -0.48),
        new THREE.Vector3(1.64, -0.38, -0.38),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(bmsCurve, 20, 0.03, 10, false), cableMat));

      registerPart('bms_connector', g, [connMat, pcbMat, cableMat]);
    }

    // 6. GNSS & Cellular Antenna Pod
    {
      const g = new THREE.Group();
      const antMat = new THREE.MeshStandardMaterial({
        color: '#1E293B',
        metalness: 0.6,
        roughness: 0.3,
      });
      const beaconMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 1.1,
        roughness: 0.2,
      });

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.44), antMat);
      base.position.set(-1.0, 0.74, -0.36);
      g.add(base);
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.06, 18), beaconMat);
      dome.position.set(-1.0, 0.84, -0.36);
      g.add(dome);

      registerPart('gnss_module', g, [antMat, beaconMat]);
    }

    // 7. Conceptual NMC Prismatic Cell Array (12 Modules + Nickel Busbars)
    {
      const g = new THREE.Group();
      const cellMat = new THREE.MeshStandardMaterial({
        color: '#2563EB',
        metalness: 0.65,
        roughness: 0.25,
      });
      const busMat = new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.92,
        roughness: 0.16,
      });

      const cellGeo = new THREE.BoxGeometry(0.32, 0.74, 0.62);
      for (let i = 0; i < 6; i++) {
        for (const sz of [-0.36, 0.36]) {
          const cell = new THREE.Mesh(cellGeo, cellMat);
          cell.position.set(-1.02 + i * 0.38, 0.02, sz);
          g.add(cell);
        }
      }
      for (const sz of [-0.36, 0.36]) {
        const bus = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.035, 0.14), busMat);
        bus.position.set(-0.07, 0.41, sz);
        g.add(bus);
      }
      registerPart('cell_array', g, [cellMat, busMat]);
    }

    // Animated Energy Flow Orbs along HV cable (when Charging or Discharging)
    const energyOrbs: THREE.Mesh[] = [];
    const orbMat = new THREE.MeshBasicMaterial({ color: STATUS_HEX[status] });
    const orbGeo = new THREE.SphereGeometry(0.055, 12, 12);
    for (let i = 0; i < 4; i++) {
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.visible = status === 'charging' || status === 'discharging';
      scene.add(orb);
      energyOrbs.push(orb);
    }

    // Raycaster for part selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const partId = hits[0].object.userData.partId as string | undefined;
        if (partId) setSelectedPartId(partId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(host);

    let rafId = 0;
    let frameCount = 0;
    const tempVec = new THREE.Vector3();
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      frameCount++;

      if (autoSpinRef.current && !targetCameraPosRef.current) {
        rootPack.rotation.y = Math.sin(elapsed * 0.28) * 0.35;
      }

      if (targetCameraPosRef.current) {
        camera.position.lerp(targetCameraPosRef.current, 0.1);
        controls.target.lerp(targetLookAtRef.current, 0.1);
        if (camera.position.distanceTo(targetCameraPosRef.current) < 0.03) {
          targetCameraPosRef.current = null;
        }
      }

      const isExp = explodedRef.current;
      const isTech = renderModeRef.current === 'technical';
      const activeId = selectedPartRef.current;
      const curStatus = statusRef.current;

      // Animate HV energy flow orbs
      const showFlow = curStatus === 'charging' || curStatus === 'discharging';
      const dir = curStatus === 'charging' ? -1 : 1; // into terminal vs out of terminal
      for (let i = 0; i < energyOrbs.length; i++) {
        const orb = energyOrbs[i];
        orb.visible = showFlow && !isExp;
        if (orb.visible) {
          const t = ((elapsed * 0.55 * dir + i / energyOrbs.length) % 1 + 1) % 1;
          hvFlowCurve.getPointAt(t, orb.position);
          orb.position.applyMatrix4(rootPack.matrixWorld);
        }
      }

      // Pulse fault glow if fault
      if (curStatus === 'fault') {
        statusGlowLight.intensity = 1.1 + Math.sin(elapsed * 5.5) * 0.7;
      }

      for (const meta of PART_CATALOG) {
        const grp = partGroups.get(meta.id);
        if (!grp) continue;

        const tx = isExp ? meta.explodeOffset[0] : 0;
        const ty = isExp ? meta.explodeOffset[1] : 0;
        const tz = isExp ? meta.explodeOffset[2] : 0;
        grp.position.lerp(tempVec.set(tx, ty, tz), 0.1);

        const mats = partMats.get(meta.id) ?? [];
        const isSelected = meta.id === activeId;
        const isOuterShell = meta.id === 'main_enclosure' || meta.id === 'top_cover';

        for (const m of mats) {
          m.wireframe = isTech && meta.id === 'main_enclosure';
          m.transparent = isTech && isOuterShell;
          m.opacity = isTech && isOuterShell ? 0.3 : 1;
          m.emissive.set(isSelected ? '#356AE6' : '#000000');
          m.emissiveIntensity = isSelected ? 0.45 : 0;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isExp && frameCount % 3 === 0) {
        const w = host.clientWidth;
        const h = host.clientHeight;
        const nextLabels: ProjectedLabel[] = PART_CATALOG.map((meta) => {
          const grp = partGroups.get(meta.id);
          const pos = new THREE.Vector3(...meta.labelAnchor);
          if (grp) pos.add(grp.position);
          pos.applyMatrix4(rootPack.matrixWorld);
          pos.project(camera);
          return {
            id: meta.id,
            name: meta.name.split(' & ')[0],
            x: (pos.x * 0.5 + 0.5) * w,
            y: (-pos.y * 0.5 + 0.5) * h,
            visible: pos.z < 1,
          };
        });
        setLabels(nextLabels);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      nameplateTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, [battery.id, battery.soc, battery.terminalVoltage, battery.current, status]);

  const selectedMeta =
    PART_CATALOG.find((p) => p.id === selectedPartId) ?? PART_CATALOG[0];
  const contextNotes = selectedMeta.getContextNotes(battery, status);

  return (
    <div
      ref={wrapperRef}
      className={`nmc-panel rounded-xl overflow-hidden flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-[80] rounded-none bg-[#090E18]' : ''
      }`}
    >
      {/* Top Toolbar */}
      <div className="px-4 py-2.5 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Box className="w-4 h-4 text-[#60A5FA]" />
          <h4 className="text-[13px] font-semibold text-white">
            3D Battery Pack Digital Twin
          </h4>
          <span className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.08] text-slate-300 text-[10px] font-medium">
            Illustrative 3D Model
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setExploded((prev) => !prev)}
            className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-[11.5px] font-medium border transition-colors cursor-pointer ${
              exploded
                ? 'bg-[#356AE6] text-white border-[#356AE6]'
                : 'bg-white/[0.04] text-slate-300 border-white/[0.08] hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{exploded ? 'Assemble' : 'Explode'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setRenderMode((m) => (m === 'presentation' ? 'technical' : 'presentation'))
            }
            className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-[11.5px] font-medium border transition-colors cursor-pointer ${
              renderMode === 'technical'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-white/[0.04] text-slate-300 border-white/[0.08] hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>{renderMode === 'technical' ? 'X-Ray Active' : 'X-Ray'}</span>
          </button>

          {onOpenFullDetails && (
            <button
              type="button"
              onClick={onOpenFullDetails}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-white/[0.06] hover:bg-[#356AE6] text-slate-200 hover:text-white text-[11.5px] font-medium transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>Inspect</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-md border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white cursor-pointer"
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen 3D inspection'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Canvas + Inspector */}
      <div
        className={`grid grid-cols-1 ${
          compactHero && !isFullscreen ? '' : 'lg:grid-cols-12'
        } ${isFullscreen ? 'flex-1 min-h-0' : ''}`}
      >
        {/* 3D Viewport */}
        <div
          className={`${
            compactHero && !isFullscreen ? 'h-[340px]' : 'lg:col-span-8 h-[370px] sm:h-[420px]'
          } relative bg-[#090E18] ${isFullscreen ? 'h-full min-h-[460px]' : ''}`}
        >
          <div
            ref={canvasHostRef}
            className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
          />

          {/* Projected Exploded Labels */}
          {exploded && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {labels.map(
                (lbl) =>
                  lbl.visible && (
                    <button
                      key={lbl.id}
                      type="button"
                      onClick={() => setSelectedPartId(lbl.id)}
                      style={{
                        transform: `translate(-50%, -50%) translate(${lbl.x}px, ${lbl.y}px)`,
                      }}
                      className={`pointer-events-auto absolute top-0 left-0 px-2 py-0.5 rounded text-[10px] font-medium border backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap ${
                        selectedPartId === lbl.id
                          ? 'bg-[#356AE6] text-white border-[#60A5FA]'
                          : 'bg-[#0B1220]/85 text-slate-200 border-white/15 hover:border-[#60A5FA]'
                      }`}
                    >
                      {lbl.name}
                    </button>
                  )
              )}
            </div>
          )}

          {/* Top-left subtle HUD hint */}
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#0B1220]/75 backdrop-blur-md border border-white/[0.08] text-[10.5px] text-slate-400 pointer-events-none">
            360° Orbit · Scroll Zoom · Click Component
          </div>

          {/* Bottom Camera Preset Strip */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-0.5 p-1 rounded-lg bg-[#0B1220]/85 backdrop-blur-md border border-white/[0.09] overflow-x-auto max-w-full">
              {(
                [
                  { id: 'iso', label: 'Reset' },
                  { id: 'front', label: 'Front' },
                  { id: 'rear', label: 'Rear' },
                  { id: 'left', label: 'Left' },
                  { id: 'right', label: 'Right' },
                  { id: 'top', label: 'Top' },
                  { id: 'bottom', label: 'Bottom' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyCameraPreset(p.id)}
                  className="px-2 py-1 rounded text-[11px] font-medium text-slate-300 hover:bg-white/[0.09] hover:text-white transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1"
                >
                  {p.id === 'iso' && <RotateCcw className="w-3 h-3" />}
                  {p.label}
                </button>
              ))}
            </div>

            <div className="pointer-events-auto hidden sm:flex items-center gap-0.5 p-1 rounded-lg bg-[#0B1220]/85 backdrop-blur-md border border-white/[0.09]">
              <button
                type="button"
                onClick={() => handleZoom(0.82)}
                className="p-1.5 rounded text-slate-300 hover:bg-white/[0.09] hover:text-white cursor-pointer"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleZoom(1.22)}
                className="p-1.5 rounded text-slate-300 hover:bg-white/[0.09] hover:text-white cursor-pointer"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Component Information Inspector (Full Drawer or Fullscreen Mode) */}
        {(!compactHero || isFullscreen) && (
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-white/[0.07] bg-[#0D1320] p-4 flex flex-col justify-between gap-4 overflow-y-auto">
            <div className="space-y-3">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#60A5FA]">
                  {selectedMeta.category}
                </div>
                <h5 className="text-sm font-semibold text-white mt-0.5">
                  {selectedMeta.name}
                </h5>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {selectedMeta.description}
                </p>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                {contextNotes.map((row) => (
                  <div
                    key={row.k}
                    className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-md bg-white/[0.03] border border-white/[0.04]"
                  >
                    <span className="text-slate-400">{row.k}</span>
                    <span className="font-medium text-slate-100 tabular-nums text-right">
                      {row.v}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-white/[0.06]">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 mb-2">
                  <Eye className="w-3.5 h-3.5" />
                  <span>Inspectable Components ({PART_CATALOG.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PART_CATALOG.map((part) => (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => setSelectedPartId(part.id)}
                      className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                        selectedPartId === part.id
                          ? 'bg-[#356AE6]/20 border-[#356AE6] text-[#93C5FD]'
                          : 'bg-white/[0.03] border-white/[0.07] text-slate-400 hover:text-white'
                      }`}
                    >
                      {part.name.split(' & ')[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10.5px] text-slate-500">
              <span>GLB/GLTF ready · Illustrative</span>
              <span className="tabular-nums">{formatDateTimeIST(battery.lastUpdatedIso)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Compact Hero Selected Component Footer Bar */}
      {compactHero && !isFullscreen && (
        <div className="px-4 py-2.5 border-t border-white/[0.07] bg-[#0B101B] flex items-center justify-between gap-3 text-xs">
          <div className="min-w-0 truncate">
            <span className="text-[#60A5FA] font-medium">{selectedMeta.name}:</span>{' '}
            <span className="text-slate-400">
              {contextNotes
                .slice(0, 2)
                .map((c) => `${c.k} ${c.v}`)
                .join(' · ')}
            </span>
          </div>
          <span className="text-[10.5px] text-slate-500 shrink-0 tabular-nums">
            GLB/GLTF ready
          </span>
        </div>
      )}
    </div>
  );
}
