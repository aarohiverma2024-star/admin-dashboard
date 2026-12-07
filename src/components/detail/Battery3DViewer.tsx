import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Box,
  Cpu,
  Eye,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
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
    name: 'Top Protective Cover & Status Bar',
    category: 'Enclosure Assembly',
    description:
      'Sealed upper protective lid with perimeter fasteners and an integrated status indicator strip reflecting live pack state.',
    explodeOffset: [0, 1.35, 0],
    labelAnchor: [0, 0.72, 0],
    getContextNotes: (b, s) => [
      { k: 'Pack Status', v: STATUS_META[s].label },
      { k: 'Battery ID', v: b.id },
      { k: 'Geometry', v: 'Illustrative Conceptual Shell' },
    ],
  },
  {
    id: 'main_enclosure',
    name: 'Extruded Aluminum Enclosure',
    category: 'Structural Housing',
    description:
      'Primary structural housing engineered to protect internal pack modules from vibration, dust, and road debris.',
    explodeOffset: [0, -0.35, 0],
    labelAnchor: [-1.45, 0, 0.9],
    getContextNotes: (b) => [
      { k: 'Pack Temp (BMS)', v: `${b.packTempC.toFixed(1)} °C` },
      { k: 'Nickname', v: b.nickname },
      { k: 'CAD Status', v: 'Modular GLB/GLTF slot ready' },
    ],
  },
  {
    id: 'cooling_fins',
    name: 'Side Thermal Fins & Mounting Flanges',
    category: 'Thermal & Chassis Mount',
    description:
      'Passive side heat-dissipation ribs paired with slotted lower mounting flanges for vehicle chassis installation.',
    explodeOffset: [0, 0, 0.95],
    labelAnchor: [1.65, -0.25, 0.95],
    getContextNotes: (b) => [
      { k: 'Measured Temp', v: `${b.packTempC.toFixed(1)} °C` },
      { k: 'Mounting', v: 'Illustrative 4-point flange' },
    ],
  },
  {
    id: 'hv_terminals',
    name: 'HV+ / HV− Power Terminals',
    category: 'High-Current Interface',
    description:
      'Main pack positive (red) and negative (dark) terminal lugs where pack Terminal Voltage and Charge/Discharge Current are measured.',
    explodeOffset: [1.1, 0.45, 0],
    labelAnchor: [1.35, 0.55, 0.45],
    getContextNotes: (b) => [
      { k: 'Terminal Voltage', v: `${formatVoltage(b.terminalVoltage)} (Daly BMS)` },
      { k: 'Pack Current', v: formatCurrent(b.current) },
      { k: 'Sign Convention', v: '+ Charging / - Discharging' },
    ],
  },
  {
    id: 'bms_connector',
    name: 'Daly BMS Telemetry Harness',
    category: 'BMS Communication',
    description:
      'Sealed multi-pin circular connector and shielded harness routing Daly BMS coulomb-counting SOC, terminal voltage, and fault flags.',
    explodeOffset: [1.15, 0.15, -0.55],
    labelAnchor: [1.3, 0.25, -0.55],
    getContextNotes: (b) => [
      { k: 'BMS Firmware', v: b.dalyBmsFirmware },
      { k: 'SOC (Coulomb)', v: `${b.soc}%` },
      { k: 'Fault Code', v: b.faultCode ?? 'None active' },
    ],
  },
  {
    id: 'gnss_module',
    name: 'GNSS & IoT SIM Antenna Module',
    category: 'Telematics & Tracking',
    description:
      'External telematics housing for 1 Hz GNSS speed sampling, 1-minute location reporting while awake, and cellular SIM uplink.',
    explodeOffset: [-1.0, 0.95, -0.35],
    labelAnchor: [-1.1, 0.78, -0.35],
    getContextNotes: (b) => [
      { k: 'Carrier (Sample)', v: b.sim.carrier },
      { k: 'GNSS Accuracy', v: `±${b.location.accuracyMeters} m (last fix)` },
      { k: 'Reporting', v: 'Every 1 min while awake' },
    ],
  },
  {
    id: 'cell_array',
    name: 'Conceptual NMC Cell Modules',
    category: 'Internal Core (Illustrative)',
    description:
      'Illustrative internal module arrangement representing series-parallel battery cells and busbar interconnects. Official CAD geometry pending.',
    explodeOffset: [0, 0.35, 0],
    labelAnchor: [0, 0.12, 0],
    getContextNotes: (b) => [
      { k: 'State of Charge', v: `${b.soc}% (recalibrated at rest)` },
      { k: 'Accuracy Target', v: 'Pending client confirmation' },
      { k: 'CAD Disclaimer', v: 'Conceptual — not verified internal drawing' },
    ],
  },
];

const CAMERA_PRESETS: Record<CameraPreset, [number, number, number]> = {
  iso: [4.6, 3.1, 4.8],
  front: [0, 0.6, 6.2],
  rear: [0, 0.6, -6.2],
  left: [-6.4, 0.6, 0],
  right: [6.4, 0.6, 0],
  top: [0.01, 6.8, 0.01],
  bottom: [0.01, -6.4, 0.01],
};

interface ProjectedLabel {
  id: string;
  name: string;
  x: number;
  y: number;
  visible: boolean;
}

export function Battery3DViewer({ battery, status }: Battery3DViewerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const [selectedPartId, setSelectedPartId] = useState<string>('hv_terminals');
  const [exploded, setExploded] = useState<boolean>(false);
  const [renderMode, setRenderMode] = useState<RenderMode>('presentation');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);

  // Mutable refs for smooth Three.js animation loop without re-creating scene
  const explodedRef = useRef(exploded);
  const renderModeRef = useRef(renderMode);
  const selectedPartRef = useRef(selectedPartId);
  const targetCameraPosRef = useRef<THREE.Vector3 | null>(null);
  const targetLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const partGroupsRef = useRef<Map<string, THREE.Group>>(new Map());
  const partMaterialsRef = useRef<Map<string, THREE.MeshStandardMaterial[]>>(new Map());
  const ledMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    renderModeRef.current = renderMode;
  }, [renderMode]);

  useEffect(() => {
    selectedPartRef.current = selectedPartId;
  }, [selectedPartId]);

  // Update LED status color when battery status changes
  useEffect(() => {
    if (ledMaterialRef.current) {
      const hex = STATUS_HEX[status];
      ledMaterialRef.current.color.set(hex);
      ledMaterialRef.current.emissive.set(hex);
    }
  }, [status]);

  const applyCameraPreset = useCallback((preset: CameraPreset) => {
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
    if (len >= 2.6 && len <= 12) {
      targetCameraPosRef.current = new THREE.Vector3().addVectors(ctrl.target, dir);
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = wrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Build & manage Three.js WebGL scene
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EEF2F8');

    const width = host.clientWidth || 640;
    const height = host.clientHeight || 380;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.iso);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.minDistance = 2.6;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI - 0.05;
    controlsRef.current = controls;

    // Cancel camera preset lerp if user manually drags/zooms
    const onControlStart = () => {
      targetCameraPosRef.current = null;
    };
    controls.addEventListener('start', onControlStart);

    // Studio Lighting
    const hemi = new THREE.HemisphereLight('#FFFFFF', '#94A3B8', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 1.45);
    keyLight.position.set(5, 8, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#60A5FA', 0.65);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    // Subtle ground grid + shadow catcher
    const grid = new THREE.GridHelper(12, 24, '#CBD5E1', '#E2E8F0');
    grid.position.y = -0.88;
    scene.add(grid);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      new THREE.ShadowMaterial({ opacity: 0.14 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.87;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // =========================================================================
    // MODULAR CONCEPTUAL 3D BATTERY PACK BUILDER
    // Note: Replace this assembly with GLTFLoader.load('/models/nmc-pack.glb')
    // once official client CAD geometry is provided.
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

    // 1. Main Aluminum Enclosure
    {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: '#1E293B',
        metalness: 0.55,
        roughness: 0.38,
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: '#334155',
        metalness: 0.65,
        roughness: 0.3,
      });
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 1.75), bodyMat);
      g.add(chassis);

      // Corner reinforcement bumpers
      const bumperGeo = new THREE.BoxGeometry(0.18, 1.1, 0.18);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const b = new THREE.Mesh(bumperGeo, trimMat);
          b.position.set(sx * 1.36, 0, sz * 0.83);
          g.add(b);
        }
      }
      registerPart('main_enclosure', g, [bodyMat, trimMat]);
    }

    // 2. Top Protective Cover & Status LED Bar
    {
      const g = new THREE.Group();
      const lidMat = new THREE.MeshStandardMaterial({
        color: '#0F172A',
        metalness: 0.5,
        roughness: 0.34,
      });
      const gasketMat = new THREE.MeshStandardMaterial({
        color: '#356AE6',
        metalness: 0.2,
        roughness: 0.5,
      });
      const boltMat = new THREE.MeshStandardMaterial({
        color: '#94A3B8',
        metalness: 0.85,
        roughness: 0.22,
      });
      const ledMat = new THREE.MeshStandardMaterial({
        color: STATUS_HEX[status],
        emissive: STATUS_HEX[status],
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      ledMaterialRef.current = ledMat;

      const lid = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.14, 1.68), lidMat);
      lid.position.y = 0.6;
      g.add(lid);

      const gasket = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.035, 1.76), gasketMat);
      gasket.position.y = 0.525;
      g.add(gasket);

      // Status LED strip
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.08), ledMat);
      ledStrip.position.set(0, 0.68, 0.62);
      g.add(ledStrip);

      // Perimeter hex bolts
      const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.04, 6);
      for (const x of [-1.2, -0.4, 0.4, 1.2]) {
        for (const z of [-0.72, 0.72]) {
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
        color: '#475569',
        metalness: 0.72,
        roughness: 0.28,
      });

      // Horizontal cooling fins on front & back walls
      const finGeo = new THREE.BoxGeometry(2.35, 0.045, 0.08);
      for (const sz of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const fin = new THREE.Mesh(finGeo, finMat);
          fin.position.set(0, -0.34 + i * 0.135, sz * 0.91);
          g.add(fin);
        }
      }

      // Bottom slotted mounting flanges
      const flangeGeo = new THREE.BoxGeometry(0.42, 0.07, 0.24);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const flange = new THREE.Mesh(flangeGeo, finMat);
          flange.position.set(sx * 1.05, -0.49, sz * 0.98);
          g.add(flange);
        }
      }
      registerPart('cooling_fins', g, [finMat]);
    }

    // 4. HV+ / HV- Power Terminals
    {
      const g = new THREE.Group();
      const posMat = new THREE.MeshStandardMaterial({
        color: '#DC2626',
        metalness: 0.25,
        roughness: 0.4,
      });
      const negMat = new THREE.MeshStandardMaterial({
        color: '#1E293B',
        metalness: 0.35,
        roughness: 0.4,
      });
      const copperMat = new THREE.MeshStandardMaterial({
        color: '#D97706',
        metalness: 0.88,
        roughness: 0.22,
      });

      const shroudGeo = new THREE.BoxGeometry(0.24, 0.22, 0.24);
      const studGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.18, 16);

      // HV+
      const posShroud = new THREE.Mesh(shroudGeo, posMat);
      posShroud.position.set(1.48, 0.24, 0.38);
      g.add(posShroud);
      const posStud = new THREE.Mesh(studGeo, copperMat);
      posStud.rotation.z = Math.PI / 2;
      posStud.position.set(1.64, 0.24, 0.38);
      g.add(posStud);

      // HV-
      const negShroud = new THREE.Mesh(shroudGeo, negMat);
      negShroud.position.set(1.48, 0.24, -0.02);
      g.add(negShroud);
      const negStud = new THREE.Mesh(studGeo, copperMat);
      negStud.rotation.z = Math.PI / 2;
      negStud.position.set(1.64, 0.24, -0.02);
      g.add(negStud);

      registerPart('hv_terminals', g, [posMat, negMat, copperMat]);
    }

    // 5. Daly BMS Telemetry & Balance Connector + Cable Routing
    {
      const g = new THREE.Group();
      const connMat = new THREE.MeshStandardMaterial({
        color: '#356AE6',
        metalness: 0.5,
        roughness: 0.3,
      });
      const cableMat = new THREE.MeshStandardMaterial({
        color: '#0F172A',
        metalness: 0.15,
        roughness: 0.65,
      });

      const plug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.24, 20),
        connMat
      );
      plug.rotation.z = Math.PI / 2;
      plug.position.set(1.48, 0.18, -0.48);
      g.add(plug);

      // Cable curve routing
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.58, 0.18, -0.48),
        new THREE.Vector3(1.78, 0.14, -0.52),
        new THREE.Vector3(1.82, -0.18, -0.45),
        new THREE.Vector3(1.62, -0.34, -0.35),
      ]);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.032, 10, false), cableMat);
      g.add(cable);

      registerPart('bms_connector', g, [connMat, cableMat]);
    }

    // 6. GNSS & Cellular Antenna Module
    {
      const g = new THREE.Group();
      const antMat = new THREE.MeshStandardMaterial({
        color: '#1E293B',
        metalness: 0.4,
        roughness: 0.35,
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 0.4,
        roughness: 0.25,
      });

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.42), antMat);
      base.position.set(-0.98, 0.74, -0.36);
      g.add(base);

      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.05, 16), accentMat);
      beacon.position.set(-0.98, 0.83, -0.36);
      g.add(beacon);

      registerPart('gnss_module', g, [antMat, accentMat]);
    }

    // 7. Conceptual Internal NMC Cell Module Array (Visible in Exploded / Technical X-Ray)
    {
      const g = new THREE.Group();
      const cellMat = new THREE.MeshStandardMaterial({
        color: '#2563EB',
        metalness: 0.45,
        roughness: 0.3,
      });
      const busbarMat = new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        metalness: 0.8,
        roughness: 0.25,
      });

      const cellGeo = new THREE.BoxGeometry(0.36, 0.72, 1.32);
      for (let i = 0; i < 6; i++) {
        const cell = new THREE.Mesh(cellGeo, cellMat);
        cell.position.set(-1.05 + i * 0.42, 0.02, 0);
        g.add(cell);
      }
      const busbar = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.04, 0.16), busbarMat);
      busbar.position.set(0, 0.4, 0.38);
      g.add(busbar);
      const busbar2 = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.04, 0.16), busbarMat);
      busbar2.position.set(0, 0.4, -0.38);
      g.add(busbar2);

      registerPart('cell_array', g, [cellMat, busbarMat]);
    }

    partGroupsRef.current = partGroups;
    partMaterialsRef.current = partMats;

    // Raycaster for clicking components
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Ignore orbit drags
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

    // ResizeObserver for crisp layout inside drawer & fullscreen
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

    // Animation Loop
    let rafId = 0;
    let frameCount = 0;
    const tempVec = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      frameCount++;

      // Smooth camera preset transition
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

      // Update background for technical vs presentation mode
      const targetBg = isTech ? '#0F172A' : '#EEF2F8';
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(new THREE.Color(targetBg), 0.12);
      }

      // Smoothly animate explode offsets & highlight materials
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
          m.opacity = isTech && isOuterShell ? 0.38 : 1;
          m.emissive.set(isSelected ? '#356AE6' : '#000000');
          m.emissiveIntensity = isSelected ? 0.42 : 0;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Project 3D labels when exploded (throttled every 3 frames for performance)
      if (isExp && frameCount % 3 === 0) {
        const w = host.clientWidth;
        const h = host.clientHeight;
        const nextLabels: ProjectedLabel[] = PART_CATALOG.map((meta) => {
          const grp = partGroups.get(meta.id);
          const pos = new THREE.Vector3(...meta.labelAnchor);
          if (grp) pos.add(grp.position);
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
      controls.dispose();
      renderer.dispose();
    };
  }, [battery.id]);

  const selectedMeta =
    PART_CATALOG.find((p) => p.id === selectedPartId) ?? PART_CATALOG[0];
  const contextNotes = selectedMeta.getContextNotes(battery, status);

  return (
    <div
      ref={wrapperRef}
      className={`bg-white border border-[#E4E9F1] rounded-xl overflow-hidden flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-[80] rounded-none' : ''
      }`}
    >
      {/* Top Toolbar */}
      <div className="px-4 py-3 border-b border-[#E4E9F1] bg-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Box className="w-4 h-4 text-[#356AE6]" />
          <h4 className="text-sm font-semibold text-[#101B2D]">
            3D Battery Pack Inspection
          </h4>
          <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold">
            Illustrative 3D Model
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setExploded((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              exploded
                ? 'bg-[#356AE6] text-white border-[#356AE6]'
                : 'bg-white text-[#101B2D] border-[#E4E9F1] hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{exploded ? 'Assemble' : 'Exploded View'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setRenderMode((m) => (m === 'presentation' ? 'technical' : 'presentation'))
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              renderMode === 'technical'
                ? 'bg-[#101B2D] text-white border-[#101B2D]'
                : 'bg-white text-[#101B2D] border-[#E4E9F1] hover:bg-slate-50'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>{renderMode === 'technical' ? 'Technical X-Ray' : 'Presentation'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg border border-[#E4E9F1] bg-white hover:bg-slate-50 text-[#5B6B82] hover:text-[#101B2D] cursor-pointer"
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen 3D inspection'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Canvas + Inspector Split */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 ${
          isFullscreen ? 'flex-1 min-h-0' : ''
        }`}
      >
        {/* 3D Viewport */}
        <div
          className={`lg:col-span-8 relative bg-[#EEF2F8] ${
            isFullscreen ? 'h-full min-h-[420px]' : 'h-[360px] sm:h-[400px]'
          }`}
        >
          <div ref={canvasHostRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" />

          {/* Floating Exploded Labels */}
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
                      className={`pointer-events-auto absolute top-0 left-0 px-2 py-0.5 rounded-md text-[10px] font-semibold shadow-sm border transition-colors cursor-pointer whitespace-nowrap ${
                        selectedPartId === lbl.id
                          ? 'bg-[#356AE6] text-white border-[#356AE6]'
                          : 'bg-white/95 text-[#101B2D] border-[#CBD5E1] hover:border-[#356AE6]'
                      }`}
                    >
                      {lbl.name}
                    </button>
                  )
              )}
            </div>
          )}

          {/* Camera Preset Bar (Bottom-Left) */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-lg bg-white/90 backdrop-blur-xs border border-[#E4E9F1] shadow-xs overflow-x-auto max-w-full">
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
                  className="px-2 py-1 rounded text-[11px] font-medium text-[#101B2D] hover:bg-[#EFF4FF] hover:text-[#356AE6] transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1"
                >
                  {p.id === 'iso' && <RotateCcw className="w-3 h-3" />}
                  {p.label}
                </button>
              ))}
            </div>

            <div className="pointer-events-auto hidden sm:flex items-center gap-1 p-1 rounded-lg bg-white/90 backdrop-blur-xs border border-[#E4E9F1] shadow-xs">
              <button
                type="button"
                onClick={() => handleZoom(0.82)}
                className="p-1.5 rounded text-[#101B2D] hover:bg-[#EFF4FF] hover:text-[#356AE6] cursor-pointer"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleZoom(1.22)}
                className="p-1.5 rounded text-[#101B2D] hover:bg-[#EFF4FF] hover:text-[#356AE6] cursor-pointer"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interaction Hint */}
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/85 backdrop-blur-xs border border-[#E4E9F1] text-[10.5px] text-[#5B6B82] pointer-events-none">
            Drag to rotate 360° · Scroll to zoom · Right-drag to pan · Click any part to inspect
          </div>
        </div>

        {/* Component Information Panel */}
        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#E4E9F1] bg-white p-4 flex flex-col justify-between gap-4 overflow-y-auto">
          <div className="space-y-3">
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#356AE6]">
                {selectedMeta.category}
              </div>
              <h5 className="text-sm font-semibold text-[#101B2D] mt-0.5">
                {selectedMeta.name}
              </h5>
              <p className="text-xs text-[#5B6B82] mt-1 leading-relaxed">
                {selectedMeta.description}
              </p>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-[#F1F4F9]">
              {contextNotes.map((row) => (
                <div
                  key={row.k}
                  className="flex items-center justify-between gap-2 text-xs py-1 px-2 rounded bg-[#F8FAFC]"
                >
                  <span className="text-[#5B6B82]">{row.k}</span>
                  <span className="font-semibold text-[#101B2D] tabular-nums text-right">
                    {row.v}
                  </span>
                </div>
              ))}
            </div>

            {/* Component Quick Selector */}
            <div className="pt-2 border-t border-[#F1F4F9]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5B6B82] mb-2">
                <Eye className="w-3.5 h-3.5" />
                <span>Inspectable Components ({PART_CATALOG.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PART_CATALOG.map((part) => (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => setSelectedPartId(part.id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                      selectedPartId === part.id
                        ? 'bg-[#EFF4FF] border-[#356AE6] text-[#2958C7]'
                        : 'bg-white border-[#E4E9F1] text-[#5B6B82] hover:text-[#101B2D]'
                    }`}
                  >
                    {part.name.split(' & ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#F1F4F9] flex items-center justify-between text-[10.5px] text-[#8795A8]">
            <span>GLB/GLTF ready · No fabricated CAD</span>
            <span className="tabular-nums">{formatDateTimeIST(battery.lastUpdatedIso)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
