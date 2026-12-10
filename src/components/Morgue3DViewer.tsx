import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Compass,
  Eye,
  Focus,
  Maximize2,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CorpseRecord } from '../types/morgue';
import { TOTAL_BEDS, isPaymentValidated } from '../data/seedData';

interface Morgue3DViewerProps {
  corpses: CorpseRecord[];
  selectedBedId: number | null;
  filterStatus: 'all' | 'occupied' | 'empty' | 'infectious' | 'waiting_cashier';
  onSelectBed: (bedId: number) => void;
  onSwitchTo2D: () => void;
}

type BedVisualKind = 'empty' | 'occupied' | 'infectious' | 'waiting_cashier' | 'ready_paid';

interface Bed3DHandles {
  bedId: number;
  row: number;
  dir: number;
  baseZ: number;
  wx: number;
  headZ: number;
  stretcherGroup: THREE.Group;
  emptyMesh: THREE.Mesh;
  occupiedGroup: THREE.Group;
  shroudMat: THREE.MeshStandardMaterial;
  isolationRim: THREE.Mesh;
  ledMat: THREE.MeshStandardMaterial;
  padMat: THREE.MeshBasicMaterial;
  ringMat: THREE.MeshBasicMaterial;
  ringMesh: THREE.Mesh;
  labelAnchor: THREE.Vector3;
  pullCurrent: number;
}

interface CameraPreset {
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: Record<'iso' | 'top' | 'corridor', CameraPreset> = {
  iso: { pos: [-10.2, 10.6, 13.2], target: [0, 0.4, 0] },
  top: { pos: [0, 17.8, 2.2], target: [0, 0, 0] },
  corridor: { pos: [-12.2, 4.4, 2.6], target: [1.5, 0.6, 0] },
};

const COL_X = [-4.0, -2.0, 0.0, 2.0, 4.0];
const ROW_Z = [-2.65, 2.65];

function getBedVisualKind(occ?: CorpseRecord): BedVisualKind {
  if (!occ) return 'empty';
  if (occ.infeksius) return 'infectious';
  const paid = isPaymentValidated(occ.kasir.statusPembayaran);
  if (occ.status === 'siap_pulang' && !paid) return 'waiting_cashier';
  if (paid && occ.status === 'siap_pulang') return 'ready_paid';
  return 'occupied';
}

function getKindPalette(kind: BedVisualKind) {
  switch (kind) {
    case 'empty':
      return {
        led: 0xa5a5df,
        shroud: 0xffffff,
        pad: 0xebe7ff,
        ring: 0xa5a5df,
        dotHex: '#A5A5DF',
        badgeText: 'Kosong',
        pillBorder: '#A5A5DF',
      };
    case 'infectious':
      return {
        led: 0xf43f5e,
        shroud: 0xbe123c,
        pad: 0xffe4e6,
        ring: 0xe11d48,
        dotHex: '#E11D48',
        badgeText: 'Infeksius',
        pillBorder: '#E11D48',
      };
    case 'waiting_cashier':
      return {
        led: 0xf59e0b,
        shroud: 0x4c4c8a,
        pad: 0xfef3c7,
        ring: 0xd97706,
        dotHex: '#D97706',
        badgeText: 'Tunggu Kasir',
        pillBorder: '#D97706',
      };
    case 'ready_paid':
      return {
        led: 0x10b981,
        shroud: 0x34346a,
        pad: 0xd1fae5,
        ring: 0x059669,
        dotHex: '#059669',
        badgeText: 'Siap Pulang',
        pillBorder: '#059669',
      };
    default:
      return {
        led: 0x6565a8,
        shroud: 0x6565a8,
        pad: 0xd7d5ff,
        ring: 0x6565a8,
        dotHex: '#6565A8',
        badgeText: 'Terisi',
        pillBorder: '#6565A8',
      };
  }
}

function createFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 640;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Clean hospital lavender-white floor
    ctx.fillStyle = '#F5F2FF';
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle tile grid
    ctx.strokeStyle = 'rgba(165, 165, 223, 0.35)';
    ctx.lineWidth = 1.5;
    const step = 64;
    for (let x = 0; x <= c.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, c.height);
      ctx.stroke();
    }
    for (let y = 0; y <= c.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(c.width, y);
      ctx.stroke();
    }

    // Central Corridor Runner Strip
    ctx.fillStyle = '#E8E4FF';
    ctx.fillRect(0, c.height * 0.385, c.width, c.height * 0.23);

    // Subtle Indigo guide lines along corridor edges
    ctx.fillStyle = 'rgba(101, 101, 168, 0.45)';
    ctx.fillRect(24, c.height * 0.385, c.width - 48, 4);
    ctx.fillRect(24, c.height * 0.615 - 4, c.width - 48, 4);

    // Directional Chevrons in Ambulance Exit Bay (Right side)
    ctx.strokeStyle = 'rgba(52, 52, 106, 0.35)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
      const cx = c.width - 150 + i * 36;
      const cy = c.height * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 22);
      ctx.lineTo(cx + 10, cy);
      ctx.lineTo(cx - 12, cy + 22);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export const Morgue3DViewer: React.FC<Morgue3DViewerProps> = ({
  corpses,
  selectedBedId,
  filterStatus,
  onSelectBed,
  onSwitchTo2D,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<Record<number, HTMLButtonElement | null>>({});
  const zoneLabelElsRef = useRef<Record<string, HTMLDivElement | null>>({});

  const [webglError, setWebglError] = useState(false);
  const [activePreset, setActivePreset] = useState<'iso' | 'top' | 'corridor' | 'custom'>('iso');
  const [autoRotate, setAutoRotate] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [hoveredBedId, setHoveredBedId] = useState<number | null>(null);

  // Refs synced from React props into the 60fps Three.js loop
  const stateRef = useRef({
    corpses,
    selectedBedId,
    hoveredBedId: null as number | null,
    filterStatus,
    autoRotate: false,
    showLabels: true,
    onSelectBed,
  });

  stateRef.current.corpses = corpses;
  stateRef.current.selectedBedId = selectedBedId;
  stateRef.current.filterStatus = filterStatus;
  stateRef.current.autoRotate = autoRotate;
  stateRef.current.showLabels = showLabels;
  stateRef.current.onSelectBed = onSelectBed;

  const bedHandlesRef = useRef<Map<number, Bed3DHandles>>(new Map());
  const cameraLerpRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.iso.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.iso.target),
  });
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const bedDataList = useMemo(() => {
    const map = new Map<number, CorpseRecord>();
    corpses.forEach((c) => {
      if (c.bedId !== null && c.status !== 'sudah_pulang') {
        map.set(c.bedId, c);
      }
    });
    return Array.from({ length: TOTAL_BEDS }, (_, idx) => {
      const id = idx + 1;
      const occupant = map.get(id);
      const kind = getBedVisualKind(occupant);
      const matchesFilter =
        filterStatus === 'all' ||
        (filterStatus === 'occupied' && !!occupant) ||
        (filterStatus === 'empty' && !occupant) ||
        (filterStatus === 'infectious' && !!occupant?.infeksius) ||
        (filterStatus === 'waiting_cashier' &&
          !!occupant &&
          !isPaymentValidated(occupant.kasir.statusPembayaran));
      return { id, occupant, kind, palette: getKindPalette(kind), matchesFilter };
    });
  }, [corpses, filterStatus]);

  const infectiousBed = useMemo(
    () => corpses.find((c) => c.bedId !== null && c.status !== 'sudah_pulang' && c.infeksius),
    [corpses]
  );

  // Apply reactive material/mesh updates whenever corpses or filter changes
  useEffect(() => {
    bedDataList.forEach(({ id, occupant, kind, palette, matchesFilter }) => {
      const h = bedHandlesRef.current.get(id);
      if (!h) return;
      const isOccupied = !!occupant;
      h.emptyMesh.visible = !isOccupied;
      h.occupiedGroup.visible = isOccupied;
      h.isolationRim.visible = kind === 'infectious';

      h.shroudMat.color.setHex(palette.shroud);
      h.ledMat.color.setHex(palette.led);
      h.ledMat.emissive.setHex(palette.led);
      h.ledMat.emissiveIntensity = matchesFilter ? 1.15 : 0.2;

      h.padMat.color.setHex(palette.pad);
      h.padMat.opacity = matchesFilter ? 0.95 : 0.35;
      h.ringMat.color.setHex(palette.ring);
      h.ringMat.opacity = matchesFilter ? 0.85 : 0.2;
    });
  }, [bedDataList]);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(...CAMERA_PRESETS.iso.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.iso.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 7.5;
    controls.maxDistance = 24;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI * 0.455;
    controls.autoRotateSpeed = 1.1;
    controlsRef.current = controls;

    // Cancel camera lerp when user manually drags
    const onControlStart = () => {
      cameraLerpRef.current.active = false;
      setActivePreset('custom');
    };
    controls.addEventListener('start', onControlStart);

    // === Lighting Rig (Clean Medical Indigo Studio) ===
    const hemiLight = new THREE.HemisphereLight(0xf8f6ff, 0x34346a, 1.0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.3);
    dirLight.position.set(-8, 15, 9);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 36;
    dirLight.shadow.camera.left = -11;
    dirLight.shadow.camera.right = 11;
    dirLight.shadow.camera.top = 9;
    dirLight.shadow.camera.bottom = -9;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xd7d5ff, 0.55);
    fillLight.position.set(10, 8, -9);
    scene.add(fillLight);

    // === Shared Palette Materials ===
    const matPrimaryDark = new THREE.MeshStandardMaterial({ color: 0x17172b, roughness: 0.45, metalness: 0.25 });
    const matSecondaryDark = new THREE.MeshStandardMaterial({ color: 0x34346a, roughness: 0.4, metalness: 0.2 });
    const matMediumIndigo = new THREE.MeshStandardMaterial({ color: 0x6565a8, roughness: 0.45, metalness: 0.12 });
    const matPeriwinkle = new THREE.MeshStandardMaterial({ color: 0xa5a5df, roughness: 0.35, metalness: 0.28 });
    const matLavender = new THREE.MeshStandardMaterial({ color: 0xd7d5ff, roughness: 0.5, metalness: 0.05 });
    const matStainless = new THREE.MeshStandardMaterial({ color: 0xeef0f8, roughness: 0.25, metalness: 0.55 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05 });
    const matGlass = new THREE.MeshStandardMaterial({
      color: 0xd7d5ff,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.35,
    });
    const matWall = new THREE.MeshStandardMaterial({ color: 0xebe8ff, roughness: 0.72, metalness: 0.02 });
    const matScreen = new THREE.MeshStandardMaterial({
      color: 0xd7d5ff,
      emissive: 0x6565a8,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });

    // === Floor Slab & Tiled Surface ===
    const roomW = 16.0;
    const roomD = 9.8;
    const plinthGeo = new THREE.BoxGeometry(roomW + 0.5, 0.42, roomD + 0.5);
    const plinthMesh = new THREE.Mesh(plinthGeo, matSecondaryDark);
    plinthMesh.position.y = -0.22;
    plinthMesh.receiveShadow = true;
    scene.add(plinthMesh);

    const floorTex = createFloorTexture();
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.65, metalness: 0.04 });
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0.002;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // === Smart Cutaway Architectural Walls ===
    const createWallGroup = (type: 'north' | 'south' | 'west' | 'east') => {
      const g = new THREE.Group();
      const tallGroup = new THREE.Group();
      const curbGroup = new THREE.Group();
      const h = 2.45;
      const t = 0.22;

      if (type === 'north' || type === 'south') {
        const z = type === 'north' ? -roomD / 2 - t / 2 : roomD / 2 + t / 2;
        const inward = type === 'north' ? 1 : -1;

        const wallBody = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.44, h, t), matWall);
        wallBody.position.set(0, h / 2, z);
        wallBody.receiveShadow = true;
        wallBody.castShadow = true;
        tallGroup.add(wallBody);

        // Top Indigo architectural cap
        const cap = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.5, 0.12, t + 0.06), matSecondaryDark);
        cap.position.set(0, h + 0.06, z);
        tallGroup.add(cap);

        // Indigo Accent Header Band
        const band = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.24, 0.04), matSecondaryDark);
        band.position.set(0, 1.98, z + inward * (t / 2 + 0.02));
        tallGroup.add(band);

        // Baseboard skirting
        const base = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.16, 0.04), matPeriwinkle);
        base.position.set(0, 0.08, z + inward * (t / 2 + 0.02));
        tallGroup.add(base);

        // Cutaway curb version
        const curb = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.44, 0.2, t), matPeriwinkle);
        curb.position.set(0, 0.1, z);
        curbGroup.add(curb);
      } else {
        const x = type === 'west' ? -roomW / 2 - t / 2 : roomW / 2 + t / 2;
        const lintelMat = type === 'west' ? matSecondaryDark : matMediumIndigo;

        // Two wall wings around central doorway opening (width 2.5m)
        const segLen = (roomD - 2.5) / 2;
        [-1, 1].forEach((s) => {
          const zc = s * (1.25 + segLen / 2);
          const seg = new THREE.Mesh(new THREE.BoxGeometry(t, h, segLen), matWall);
          seg.position.set(x, h / 2, zc);
          seg.receiveShadow = true;
          seg.castShadow = true;
          tallGroup.add(seg);

          const cap = new THREE.Mesh(new THREE.BoxGeometry(t + 0.06, 0.12, segLen + 0.04), matSecondaryDark);
          cap.position.set(x, h + 0.06, zc);
          tallGroup.add(cap);

          const curb = new THREE.Mesh(new THREE.BoxGeometry(t, 0.2, segLen), matPeriwinkle);
          curb.position.set(x, 0.1, zc);
          curbGroup.add(curb);
        });

        // Doorway Arch / Lintel
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(t + 0.08, 0.48, 2.66), lintelMat);
        lintel.position.set(x, h - 0.22, 0);
        tallGroup.add(lintel);

        // Glass sliding door leaves slightly open
        [-1.08, 1.08].forEach((dz) => {
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.0, 0.42), matGlass);
          leaf.position.set(x, 1.0, dz);
          tallGroup.add(leaf);
        });
      }

      g.add(tallGroup);
      g.add(curbGroup);
      scene.add(g);
      return { tallGroup, curbGroup };
    };

    const walls = {
      north: createWallGroup('north'),
      south: createWallGroup('south'),
      west: createWallGroup('west'),
      east: createWallGroup('east'),
    };

    // === Supporting Room Facilities ===
    // 1) Zona Pemulasaraan (West-North: x = -6.55, z = -2.8)
    const prepGroup = new THREE.Group();
    prepGroup.position.set(-6.5, 0, -2.75);
    const prepPad = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 3.0),
      new THREE.MeshBasicMaterial({ color: 0xe6e2ff, transparent: true, opacity: 0.9 })
    );
    prepPad.rotation.x = -Math.PI / 2;
    prepPad.position.y = 0.008;
    prepGroup.add(prepPad);

    const prepBase = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.72, 1.4), matMediumIndigo);
    prepBase.position.y = 0.36;
    prepBase.castShadow = true;
    prepGroup.add(prepBase);

    const prepTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 2.1), matStainless);
    prepTop.position.y = 0.79;
    prepTop.castShadow = true;
    prepTop.receiveShadow = true;
    prepGroup.add(prepTop);

    // Overhead Medical Lamp Pillar
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.05, 12), matSecondaryDark);
    lampPole.position.set(-0.75, 1.02, -0.75);
    lampPole.castShadow = true;
    prepGroup.add(lampPole);
    const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.06), matPeriwinkle);
    lampArm.position.set(-0.35, 2.0, -0.45);
    lampArm.rotation.y = -0.5;
    prepGroup.add(lampArm);
    const lampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.1, 18), matWhite);
    lampHead.position.set(0.0, 1.92, -0.15);
    prepGroup.add(lampHead);
    scene.add(prepGroup);

    // 2) Pos Petugas & Monitor SIMRS (West-South: x = -6.5, z = +2.8)
    const deskGroup = new THREE.Group();
    deskGroup.position.set(-6.45, 0, 2.75);
    const deskBody = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.82, 1.9), matSecondaryDark);
    deskBody.position.y = 0.41;
    deskBody.castShadow = true;
    deskBody.receiveShadow = true;
    deskGroup.add(deskBody);
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 2.02), matWhite);
    deskTop.position.y = 0.86;
    deskTop.castShadow = true;
    deskGroup.add(deskTop);
    // Dual SIMRS Monitors
    [-0.36, 0.36].forEach((mz) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.08), matPrimaryDark);
      stand.position.set(0.18, 0.99, mz);
      deskGroup.add(stand);
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.58), matPrimaryDark);
      mon.position.set(0.18, 1.24, mz);
      mon.castShadow = true;
      deskGroup.add(mon);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.32), matScreen);
      scr.rotation.y = Math.PI / 2;
      scr.position.set(0.215, 1.24, mz);
      deskGroup.add(scr);
    });
    scene.add(deskGroup);

    // 3) Lemari Perlengkapan & Peti (East-North: x = +6.55, z = -2.85)
    const cabGroup = new THREE.Group();
    cabGroup.position.set(6.55, 0, -2.85);
    const cabBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.85, 2.15), matSecondaryDark);
    cabBody.position.y = 0.925;
    cabBody.castShadow = true;
    cabBody.receiveShadow = true;
    cabGroup.add(cabBody);
    const cabDoors = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.65, 1.96), matMediumIndigo);
    cabDoors.position.set(-0.55, 0.92, 0);
    cabGroup.add(cabDoors);
    const cabTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 2.22), matLavender);
    cabTop.position.y = 1.89;
    cabGroup.add(cabTop);
    scene.add(cabGroup);

    // 4) Loket Serah Terima & Verifikasi Keluarga (East-South: x = +6.55, z = +2.85)
    const counterGroup = new THREE.Group();
    counterGroup.position.set(6.55, 0, 2.85);
    const counterBody = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.0, 1.7), matMediumIndigo);
    counterBody.position.y = 0.5;
    counterBody.castShadow = true;
    counterGroup.add(counterBody);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.82), matWhite);
    counterTop.position.y = 1.04;
    counterGroup.add(counterTop);
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.48), matPrimaryDark);
    kiosk.position.set(-0.2, 1.24, 0);
    counterGroup.add(kiosk);
    const kioskScr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), matScreen);
    kioskScr.rotation.y = -Math.PI / 2;
    kioskScr.position.set(-0.245, 1.24, 0);
    counterGroup.add(kioskScr);
    scene.add(counterGroup);

    // === Build All 10 Interactive 3D Mortuary Beds (Bed 01 - Bed 10) ===
    const pickableMeshes: THREE.Object3D[] = [];
    const handlesMap = new Map<number, Bed3DHandles>();

    for (let i = 0; i < TOTAL_BEDS; i++) {
      const bedId = i + 1;
      const row = i < 5 ? 0 : 1;
      const col = i % 5;
      const wx = COL_X[col];
      const wz = ROW_Z[row];
      const dir = row === 0 ? 1 : -1; // points toward central corridor
      const headZ = wz - dir * 1.28;

      const bayGroup = new THREE.Group();
      scene.add(bayGroup);

      // Floor Bay Pad
      const padMat = new THREE.MeshBasicMaterial({ color: 0xebe7ff, transparent: true, opacity: 0.92 });
      const padMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 2.8), padMat);
      padMesh.rotation.x = -Math.PI / 2;
      padMesh.position.set(wx, 0.01, wz);
      padMesh.userData.bedId = bedId;
      bayGroup.add(padMesh);
      pickableMeshes.push(padMesh);

      // Floor Status Ring / Border
      const ringGeo = new THREE.RingGeometry(0.86, 0.94, 4);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xa5a5df,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.rotation.z = Math.PI / 4;
      ringMesh.scale.set(1.24, 2.02, 1);
      ringMesh.position.set(wx, 0.014, wz);
      bayGroup.add(ringMesh);

      // Headboard Refrigerated Console Tower
      const headTower = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.52, 0.34), matSecondaryDark);
      headTower.position.set(wx, 0.76, headZ);
      headTower.castShadow = true;
      headTower.receiveShadow = true;
      headTower.userData.bedId = bedId;
      bayGroup.add(headTower);
      pickableMeshes.push(headTower);

      // Headboard Dark Inset Panel + Digital Temp Readout
      const inset = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.96, 0.04), matPrimaryDark);
      inset.position.set(wx, 0.88, headZ + dir * 0.17);
      bayGroup.add(inset);

      const tempDisp = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.2), matScreen);
      tempDisp.position.set(wx, 1.14, headZ + dir * 0.195);
      if (dir < 0) tempDisp.rotation.y = Math.PI;
      bayGroup.add(tempDisp);

      // Glowing Top Status LED Bar
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0xa5a5df,
        emissive: 0xa5a5df,
        emissiveIntensity: 1.15,
        roughness: 0.2,
      });
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.22), ledMat);
      ledBar.position.set(wx, 1.58, headZ);
      ledBar.userData.bedId = bedId;
      bayGroup.add(ledBar);
      pickableMeshes.push(ledBar);

      // Animated Sliding Stretcher Group
      const stretcherGroup = new THREE.Group();
      stretcherGroup.position.set(wx, 0, wz);
      bayGroup.add(stretcherGroup);

      // Base Frame & 4 Casters
      const baseFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 1.46), matPrimaryDark);
      baseFrame.position.y = 0.16;
      baseFrame.castShadow = true;
      stretcherGroup.add(baseFrame);

      const wheelGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.06, 12);
      wheelGeo.rotateZ(Math.PI / 2);
      [
        [-0.36, -0.62],
        [0.36, -0.62],
        [-0.36, 0.62],
        [0.36, 0.62],
      ].forEach(([cx, cz]) => {
        const w = new THREE.Mesh(wheelGeo, matPrimaryDark);
        w.position.set(cx, 0.075, cz);
        stretcherGroup.add(w);
      });

      // Hydraulic Column
      const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 14), matSecondaryDark);
      colMesh.position.y = 0.36;
      colMesh.castShadow = true;
      stretcherGroup.add(colMesh);

      // Stainless Stretcher Deck
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 2.08), matStainless);
      deck.position.y = 0.56;
      deck.castShadow = true;
      deck.receiveShadow = true;
      deck.userData.bedId = bedId;
      stretcherGroup.add(deck);
      pickableMeshes.push(deck);

      // Sleek Side Safety Rails
      [-0.55, 0.55].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.46, 10), matPeriwinkle);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(rx, 0.72, 0);
        stretcherGroup.add(rail);
      });

      // Empty Clean Mattress (when Kosong)
      const emptyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.09, 1.88), matWhite);
      emptyMesh.position.y = 0.66;
      emptyMesh.receiveShadow = true;
      emptyMesh.userData.bedId = bedId;
      stretcherGroup.add(emptyMesh);
      pickableMeshes.push(emptyMesh);

      // Occupied Sculpted Shroud Group (when Terisi)
      const occupiedGroup = new THREE.Group();
      const shroudMat = new THREE.MeshStandardMaterial({ color: 0x6565a8, roughness: 0.52, metalness: 0.06 });

      const bodyLower = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.25, 1.72), shroudMat);
      bodyLower.position.set(0, 0.75, dir * 0.05);
      bodyLower.castShadow = true;
      bodyLower.receiveShadow = true;
      bodyLower.userData.bedId = bedId;
      occupiedGroup.add(bodyLower);
      pickableMeshes.push(bodyLower);

      const torsoRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 1.45, 14), shroudMat);
      torsoRidge.rotation.x = Math.PI / 2;
      torsoRidge.scale.set(1.22, 1, 0.45);
      torsoRidge.position.set(0, 0.87, dir * 0.06);
      torsoRidge.castShadow = true;
      torsoRidge.userData.bedId = bedId;
      occupiedGroup.add(torsoRidge);
      pickableMeshes.push(torsoRidge);

      const headBolster = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, 0.42), matLavender);
      headBolster.position.set(0, 0.82, -dir * 0.64);
      headBolster.castShadow = true;
      headBolster.userData.bedId = bedId;
      occupiedGroup.add(headBolster);
      pickableMeshes.push(headBolster);

      // Translucent Biohazard Isolation Rim (only visible for Infectious cases like Bed 04)
      const isoMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.22,
        roughness: 0.15,
      });
      const isolationRim = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.56, 2.02), isoMat);
      isolationRim.position.set(0, 0.9, 0);
      isolationRim.visible = false;
      occupiedGroup.add(isolationRim);

      stretcherGroup.add(occupiedGroup);

      handlesMap.set(bedId, {
        bedId,
        row,
        dir,
        baseZ: wz,
        wx,
        headZ,
        stretcherGroup,
        emptyMesh,
        occupiedGroup,
        shroudMat,
        isolationRim,
        ledMat,
        padMat,
        ringMat,
        ringMesh,
        labelAnchor: new THREE.Vector3(wx, 1.98, headZ),
        pullCurrent: 0,
      });
    }

    bedHandlesRef.current = handlesMap;

    // Apply initial visual state immediately after building meshes
    bedDataList.forEach(({ id, occupant, kind, palette, matchesFilter }) => {
      const h = handlesMap.get(id);
      if (!h) return;
      h.emptyMesh.visible = !occupant;
      h.occupiedGroup.visible = !!occupant;
      h.isolationRim.visible = kind === 'infectious';
      h.shroudMat.color.setHex(palette.shroud);
      h.ledMat.color.setHex(palette.led);
      h.ledMat.emissive.setHex(palette.led);
      h.ledMat.emissiveIntensity = matchesFilter ? 1.15 : 0.2;
      h.padMat.color.setHex(palette.pad);
      h.ringMat.color.setHex(palette.ring);
    });

    // === Raycasting & Pointer Interaction ===
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const getHitBedId = (clientX: number, clientY: number): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      for (const hit of hits) {
        const id = hit.object.userData?.bedId;
        if (typeof id === 'number') return id;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const hitId = getHitBedId(e.clientX, e.clientY);
      if (hitId !== stateRef.current.hoveredBedId) {
        stateRef.current.hoveredBedId = hitId;
        setHoveredBedId(hitId);
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist < 6) {
        const hitId = getHitBedId(e.clientX, e.clientY);
        if (hitId !== null) {
          stateRef.current.onSelectBed(hitId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // === Resize Observer ===
    const onResize = () => {
      if (!container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // === Zone Label Anchors ===
    const zoneAnchors: Record<string, THREE.Vector3> = {
      pemulasaraan: new THREE.Vector3(-6.5, 2.25, -2.75),
      petugas: new THREE.Vector3(-6.45, 1.85, 2.75),
      ambulans: new THREE.Vector3(7.4, 1.55, 0),
    };

    // === 60 FPS Animation Loop ===
    const tempVec = new THREE.Vector3();
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      controls.autoRotate = stateRef.current.autoRotate;

      // Smooth Camera Preset Transitions
      if (cameraLerpRef.current.active) {
        camera.position.lerp(cameraLerpRef.current.pos, 0.085);
        controls.target.lerp(cameraLerpRef.current.target, 0.085);
        if (
          camera.position.distanceTo(cameraLerpRef.current.pos) < 0.06 &&
          controls.target.distanceTo(cameraLerpRef.current.target) < 0.04
        ) {
          cameraLerpRef.current.active = false;
        }
      }
      controls.update();

      // Dynamic 2-Far / 2-Near Cutaway Walls (Unobstructed 360° Viewing)
      const camPos = camera.position;
      const northFar = camPos.z >= 0;
      const westFar = camPos.x >= 0;
      walls.north.tallGroup.visible = northFar;
      walls.north.curbGroup.visible = !northFar;
      walls.south.tallGroup.visible = !northFar;
      walls.south.curbGroup.visible = northFar;
      walls.west.tallGroup.visible = westFar;
      walls.west.curbGroup.visible = !westFar;
      walls.east.tallGroup.visible = !westFar;
      walls.east.curbGroup.visible = westFar;

      // Animate Bed Slide-Out, Infectious Pulse & Project Floating HTML Labels
      const cw = container.clientWidth;
      const ch = container.clientHeight;

      handlesMap.forEach((h) => {
        const isSel = stateRef.current.selectedBedId === h.bedId;
        const isHov = stateRef.current.hoveredBedId === h.bedId;
        const targetPull = isSel ? 0.56 : isHov ? 0.2 : 0;
        h.pullCurrent += (targetPull - h.pullCurrent) * 0.14;
        h.stretcherGroup.position.z = h.baseZ + h.dir * h.pullCurrent;

        // Subtle pulsing for infectious beds
        if (h.isolationRim.visible) {
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.8);
          h.ringMat.opacity = 0.45 + 0.55 * pulse;
          h.ledMat.emissiveIntensity = 0.9 + 1.1 * pulse;
        } else if (isSel || isHov) {
          h.ringMat.opacity = 1.0;
        }

        // Update projected HTML badge transform
        const el = labelElsRef.current[h.bedId];
        if (el) {
          if (!stateRef.current.showLabels) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          } else {
            tempVec.copy(h.labelAnchor);
            tempVec.project(camera);
            if (tempVec.z < 1) {
              const x = (tempVec.x * 0.5 + 0.5) * cw;
              const y = (-tempVec.y * 0.5 + 0.5) * ch;
              el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
              el.style.opacity = '1';
              el.style.pointerEvents = 'auto';
            } else {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
            }
          }
        }
      });

      // Project supporting zone tags
      Object.entries(zoneAnchors).forEach(([key, anchor]) => {
        const el = zoneLabelElsRef.current[key];
        if (!el) return;
        if (!stateRef.current.showLabels || cw < 560) {
          el.style.opacity = '0';
          return;
        }
        tempVec.copy(anchor);
        tempVec.project(camera);
        if (tempVec.z < 1) {
          const x = (tempVec.x * 0.5 + 0.5) * cw;
          const y = (-tempVec.y * 0.5 + 0.5) * ch;
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          el.style.opacity = '0.92';
        } else {
          el.style.opacity = '0';
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      floorTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const moveCameraTo = (presetKey: 'iso' | 'top' | 'corridor') => {
    const p = CAMERA_PRESETS[presetKey];
    cameraLerpRef.current = {
      active: true,
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target),
    };
    setAutoRotate(false);
    setActivePreset(presetKey);
  };

  const focusOnBed = (bedId: number) => {
    const h = bedHandlesRef.current.get(bedId);
    if (!h) return;
    cameraLerpRef.current = {
      active: true,
      pos: new THREE.Vector3(h.wx + (h.wx >= 0 ? -3.4 : 3.4), 4.6, h.baseZ + h.dir * 5.2),
      target: new THREE.Vector3(h.wx, 0.7, h.baseZ),
    };
    setAutoRotate(false);
    setActivePreset('custom');
  };

  const handleZoom = (factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const dir = cam.position.clone().sub(ctrl.target);
    const nextLen = THREE.MathUtils.clamp(dir.length() * factor, 7.5, 24);
    dir.setLength(nextLen);
    cameraLerpRef.current = {
      active: true,
      pos: ctrl.target.clone().add(dir),
      target: ctrl.target.clone(),
    };
  };

  if (webglError) {
    return (
      <div className="rounded-2xl bg-white border border-[#A5A5DF] p-8 text-center space-y-3">
        <p className="text-base font-semibold text-[#17172B]">
          Perangkat ini tidak mendukung WebGL 3D secara penuh.
        </p>
        <p className="text-sm text-[#6565A8]">
          Anda tetap dapat menggunakan tampilan Peta 10 Bed dalam mode Grid 2D interaktif.
        </p>
        <button
          onClick={onSwitchTo2D}
          className="px-5 py-2.5 rounded-full bg-[#34346A] text-white text-sm font-medium hover:bg-[#6565A8] transition cursor-pointer"
        >
          Buka Peta 10 Bed Mode 2D
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 shadow-sm overflow-hidden">
      {/* 3D Camera Controls Bar */}
      <div className="px-4 py-3 border-b border-[#D7D5FF] bg-[#FAF9FF] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => moveCameraTo('iso')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              activePreset === 'iso'
                ? 'bg-[#34346A] text-white shadow-xs'
                : 'bg-white text-[#17172B] border border-[#A5A5DF] hover:bg-[#D7D5FF]/60'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            3D Isometrik
          </button>
          <button
            onClick={() => moveCameraTo('top')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              activePreset === 'top'
                ? 'bg-[#34346A] text-white shadow-xs'
                : 'bg-white text-[#17172B] border border-[#A5A5DF] hover:bg-[#D7D5FF]/60'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Denah Atas
          </button>
          <button
            onClick={() => moveCameraTo('corridor')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              activePreset === 'corridor'
                ? 'bg-[#34346A] text-white shadow-xs'
                : 'bg-white text-[#17172B] border border-[#A5A5DF] hover:bg-[#D7D5FF]/60'
            }`}
          >
            <Focus className="w-3.5 h-3.5" />
            Koridor Tengah
          </button>
          {infectiousBed?.bedId && (
            <button
              onClick={() => {
                focusOnBed(infectiousBed.bedId!);
                onSelectBed(infectiousBed.bedId!);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-300 hover:bg-rose-100 transition cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Fokus Infeksius (Bed {String(infectiousBed.bedId).padStart(2, '0')})
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowLabels((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
              showLabels
                ? 'bg-[#D7D5FF] text-[#17172B] border-[#6565A8]'
                : 'bg-white text-[#6565A8] border-[#A5A5DF]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Label Bed
          </button>
          <button
            onClick={() => setAutoRotate((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
              autoRotate
                ? 'bg-[#6565A8] text-white border-[#6565A8]'
                : 'bg-white text-[#17172B] border-[#A5A5DF] hover:bg-[#D7D5FF]/60'
            }`}
          >
            <RotateCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin' : ''}`} />
            Putar
          </button>
          <button
            onClick={() => handleZoom(0.84)}
            className="w-8 h-8 rounded-full border border-[#A5A5DF] bg-white text-[#17172B] hover:bg-[#D7D5FF]/60 flex items-center justify-center transition cursor-pointer"
            title="Perbesar"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleZoom(1.18)}
            className="w-8 h-8 rounded-full border border-[#A5A5DF] bg-white text-[#17172B] hover:bg-[#D7D5FF]/60 flex items-center justify-center transition cursor-pointer"
            title="Perkecil"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => moveCameraTo('iso')}
            className="w-8 h-8 rounded-full border border-[#A5A5DF] bg-white text-[#17172B] hover:bg-[#D7D5FF]/60 flex items-center justify-center transition cursor-pointer"
            title="Reset Sudut Kamera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive 3D Stage */}
      <div
        className="relative w-full h-[460px] sm:h-[520px] overflow-hidden select-none"
        style={{
          background: 'radial-gradient(circle at 50% 35%, #F8F6FF 0%, #EAE5FF 68%, #DFD9FF 100%)',
        }}
      >
        <div ref={mountRef} className="w-full h-full" />

        {/* Subtle Top-Left Controls Hint */}
        <div className="pointer-events-none absolute top-3.5 left-3.5 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-sm border border-[#A5A5DF]/70 shadow-xs text-xs text-[#34346A]">
          <span className="w-2 h-2 rounded-full bg-[#6565A8]" />
          <span>
            <strong>Geser</strong> putar 360° · <strong>Scroll</strong> zoom · <strong>Klik Bed 01–10</strong> untuk aksi cepat
          </span>
        </div>

        {/* Floating Projected Room Zone Tags */}
        <div
          ref={(el) => {
            zoneLabelElsRef.current.pemulasaraan = el;
          }}
          className="pointer-events-none absolute top-0 left-0 px-2.5 py-1 rounded-full bg-[#17172B]/80 text-white text-[11px] font-medium tracking-wide shadow-sm whitespace-nowrap transition-opacity"
          style={{ opacity: 0 }}
        >
          Zona Pemulasaraan
        </div>
        <div
          ref={(el) => {
            zoneLabelElsRef.current.petugas = el;
          }}
          className="pointer-events-none absolute top-0 left-0 px-2.5 py-1 rounded-full bg-[#34346A]/85 text-white text-[11px] font-medium tracking-wide shadow-sm whitespace-nowrap transition-opacity"
          style={{ opacity: 0 }}
        >
          Pos Petugas SIMRS
        </div>
        <div
          ref={(el) => {
            zoneLabelElsRef.current.ambulans = el;
          }}
          className="pointer-events-none absolute top-0 left-0 px-2.5 py-1 rounded-full bg-[#6565A8]/90 text-white text-[11px] font-medium tracking-wide shadow-sm whitespace-nowrap transition-opacity"
          style={{ opacity: 0 }}
        >
          Pintu Akses Ambulans →
        </div>

        {/* Floating Projected Interactive Bed 01 - Bed 10 Pills */}
        {bedDataList.map(({ id, occupant, palette, matchesFilter }) => {
          const isSelected = selectedBedId === id;
          const isHovered = hoveredBedId === id;
          const shortName = occupant
            ? occupant.nama.split(' ').slice(0, 2).join(' ')
            : 'Kosong';

          return (
            <button
              key={id}
              ref={(el) => {
                labelElsRef.current[id] = el;
              }}
              onClick={() => onSelectBed(id)}
              onMouseEnter={() => {
                stateRef.current.hoveredBedId = id;
                setHoveredBedId(id);
              }}
              onMouseLeave={() => {
                stateRef.current.hoveredBedId = null;
                setHoveredBedId(null);
              }}
              className={`absolute top-0 left-0 px-2.5 py-1 rounded-full text-xs font-semibold shadow-md border flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-[#34346A] text-white border-[#17172B] ring-2 ring-[#A5A5DF]'
                  : isHovered
                    ? 'bg-[#D7D5FF] text-[#17172B] border-[#6565A8]'
                    : 'bg-white/95 text-[#17172B]'
              } ${!matchesFilter ? 'opacity-40' : ''}`}
              style={{
                borderColor: isSelected ? '#17172B' : palette.pillBorder,
                opacity: 0,
              }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: palette.dotHex }}
              />
              <span>B{String(id).padStart(2, '0')}</span>
              <span
                className={`hidden md:inline font-normal text-[11px] max-w-[92px] truncate ${
                  isSelected ? 'text-[#D7D5FF]' : 'text-[#6565A8]'
                }`}
              >
                · {shortName}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Legend Bar */}
      <div className="px-4 py-3 border-t border-[#D7D5FF] bg-white flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-[#17172B]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#A5A5DF] border border-[#6565A8]" />
            Kosong / Tersedia
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#6565A8]" />
            Terisi (Non-Infeksius)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#E11D48]" />
            Infeksius / Penyakit Menular
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#D97706]" />
            Siap Pulang (Tunggu Kasir)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#059669]" />
            Lunas / Siap Serah Terima
          </span>
        </div>
        <span className="text-[#6565A8] font-medium">
          Suhu Pendingin Ruangan: 4°C · Normal
        </span>
      </div>
    </div>
  );
};
