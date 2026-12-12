import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, Lock, Snowflake, Sparkles } from 'lucide-react';
import { CorpseRecord } from '../types/morgue';
import {
  BED_SLOTS,
  CHILLER_SLOTS,
  formatSlotLabel,
  getSlotTemperature,
  isPaymentValidated,
} from '../data/seedData';

interface Morgue3DViewerProps {
  corpses: CorpseRecord[];
  selectedSlotId: string | null;
  filterStatus: 'all' | 'occupied' | 'empty' | 'infectious' | 'waiting_cashier' | 'chiller';
  onSelectSlot: (slotId: string) => void;
  onSwitchTo2D: () => void;
}

type VisualKind = 'empty' | 'occupied' | 'infectious' | 'waiting_cashier' | 'ready_paid';

interface Unit3DHandles {
  slotId: string;
  kind: 'bed' | 'chiller';
  wx: number;
  wz: number;
  dir: number; // +1 south, -1 north for beds; -1 west for chillers
  // Movable parts
  moverGroup: THREE.Group;
  doorPivot?: THREE.Group;
  chamberGlowMat?: THREE.MeshBasicMaterial;
  emptyMesh: THREE.Mesh;
  occupiedGroup: THREE.Group;
  shroudMat: THREE.MeshStandardMaterial;
  isolationRim: THREE.Mesh;
  ledMat: THREE.MeshStandardMaterial;
  padMat: THREE.MeshBasicMaterial;
  ringMat: THREE.MeshBasicMaterial;
  // Ripple pulse ring on click
  rippleMesh: THREE.Mesh;
  rippleMat: THREE.MeshBasicMaterial;
  rippleProgress: number; // 0..1
  // Spring animation state
  pullCurrent: number;
  pullVelocity: number;
  liftCurrent: number;
  doorAngleCurrent: number;
  labelAnchor: THREE.Vector3;
  focusCamPos: THREE.Vector3;
  focusLookAt: THREE.Vector3;
}

// Static Top-Angled Overview POV (Locked: no manual pan/rotate/zoom)
const OVERVIEW_CAM_POS = new THREE.Vector3(0, 19.0, 9.4);
const OVERVIEW_LOOK_AT = new THREE.Vector3(0.15, 0.1, 0.15);

const BED_COL_X = [-5.8, -3.9, -2.0, -0.1, 1.8];
const BED_ROW_Z = [-2.65, 2.65];
const CHILLER_X = 6.35;
const CHILLER_ROW_Z = [-3.15, -1.05, 1.05, 3.15];

function getVisualKind(occ?: CorpseRecord): VisualKind {
  if (!occ) return 'empty';
  if (occ.infeksius) return 'infectious';
  const paid = isPaymentValidated(occ.kasir.statusPembayaran);
  if (occ.status === 'siap_pulang' && !paid) return 'waiting_cashier';
  if (paid && occ.status === 'siap_pulang') return 'ready_paid';
  return 'occupied';
}

function getKindPalette(kind: VisualKind, isChiller: boolean) {
  switch (kind) {
    case 'empty':
      return {
        led: isChiller ? 0x06b6d4 : 0xa5a5df,
        shroud: 0xffffff,
        pad: isChiller ? 0xe0f7fa : 0xebe7ff,
        ring: isChiller ? 0x06b6d4 : 0xa5a5df,
        dotHex: isChiller ? '#0891B2' : '#A5A5DF',
        pillBorder: isChiller ? '#0891B2' : '#A5A5DF',
      };
    case 'infectious':
      return {
        led: 0xf43f5e,
        shroud: 0xbe123c,
        pad: 0xffe4e6,
        ring: 0xe11d48,
        dotHex: '#E11D48',
        pillBorder: '#E11D48',
      };
    case 'waiting_cashier':
      return {
        led: 0xf59e0b,
        shroud: 0x4c4c8a,
        pad: 0xfef3c7,
        ring: 0xd97706,
        dotHex: '#D97706',
        pillBorder: '#D97706',
      };
    case 'ready_paid':
      return {
        led: 0x10b981,
        shroud: 0x34346a,
        pad: 0xd1fae5,
        ring: 0x059669,
        dotHex: '#059669',
        pillBorder: '#059669',
      };
    default:
      return {
        led: isChiller ? 0x0284c7 : 0x6565a8,
        shroud: isChiller ? 0x34346a : 0x6565a8,
        pad: isChiller ? 0xcffafe : 0xd7d5ff,
        ring: isChiller ? 0x0284c7 : 0x6565a8,
        dotHex: isChiller ? '#0284C7' : '#6565A8',
        pillBorder: isChiller ? '#0284C7' : '#6565A8',
      };
  }
}

function createFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 768;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Base light lavender floor
    ctx.fillStyle = '#F5F2FF';
    ctx.fillRect(0, 0, c.width, c.height);

    // Chiller Cold Zone Floor Tint (Right side: x ~ 70% to 98%)
    ctx.fillStyle = '#ECFEFF';
    ctx.fillRect(c.width * 0.69, 20, c.width * 0.295, c.height - 40);
    ctx.strokeStyle = 'rgba(8, 145, 178, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(c.width * 0.69, 20, c.width * 0.295, c.height - 40);

    // Clean tile grid lines
    ctx.strokeStyle = 'rgba(165, 165, 223, 0.32)';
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

    // Central Corridor Runner (Bed area to Chiller Zone)
    ctx.fillStyle = '#E6E1FF';
    ctx.fillRect(0, c.height * 0.39, c.width * 0.69, c.height * 0.22);
    ctx.fillStyle = 'rgba(101, 101, 168, 0.45)';
    ctx.fillRect(16, c.height * 0.39, c.width * 0.69 - 16, 4);
    ctx.fillRect(16, c.height * 0.61 - 4, c.width * 0.69 - 16, 4);

    // Subtle corridor direction arrows (IGD entrance -> center)
    ctx.strokeStyle = 'rgba(52, 52, 106, 0.3)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
      const cx = 64 + i * 36;
      const cy = c.height * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 18);
      ctx.lineTo(cx + 10, cy);
      ctx.lineTo(cx - 10, cy + 18);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createInfiniteGridTexture(): THREE.CanvasTexture {
  const w = 1536;
  const h = 960;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);

    // Subtle, airy studio grid lines
    const step = 48;
    ctx.strokeStyle = 'rgba(165, 165, 223, 0.24)';
    ctx.lineWidth = 1.1;

    for (let x = 0; x <= w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Soft elliptical radial fade (cubic falloff) so grid dissolves completely inside viewport
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.translate(w / 2, h / 2);
    ctx.scale(w / 2, h / 2);
    const grad = ctx.createRadialGradient(0, 0, 0.22, 0, 0, 0.96);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(0.35, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.62, 'rgba(0, 0, 0, 0.28)');
    grad.addColorStop(0.84, 'rgba(0, 0, 0, 0.06)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export const Morgue3DViewer: React.FC<Morgue3DViewerProps> = ({
  corpses,
  selectedSlotId,
  filterStatus,
  onSelectSlot,
  onSwitchTo2D,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const zoneLabelElsRef = useRef<Record<string, HTMLDivElement | null>>({});

  const [webglError, setWebglError] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [hoveredSlotId, setHoveredSlotId] = useState<string | null>(null);
  const [animatingSlotId, setAnimatingSlotId] = useState<string | null>(null);

  const clickTimerRef = useRef<number | null>(null);

  const stateRef = useRef({
    corpses,
    selectedSlotId,
    animatingSlotId: null as string | null,
    hoveredSlotId: null as string | null,
    filterStatus,
    showLabels: true,
    triggerSlotClick: (_slotId: string) => {},
  });

  const handlesMapRef = useRef<Map<string, Unit3DHandles>>(new Map());

  // Cinematic click trigger: launches ripple + smooth focus motion, then opens detail/admit modal
  const triggerSlotClick = (slotId: string) => {
    const h = handlesMapRef.current.get(slotId);
    if (h) {
      h.rippleProgress = 0.01;
      h.pullVelocity = 0.24; // energetic spring impulse!
    }
    setAnimatingSlotId(slotId);
    stateRef.current.animatingSlotId = slotId;

    if (clickTimerRef.current) {
      window.clearTimeout(clickTimerRef.current);
    }
    clickTimerRef.current = window.setTimeout(() => {
      onSelectSlot(slotId);
      setAnimatingSlotId(null);
      stateRef.current.animatingSlotId = null;
    }, 460);
  };

  useEffect(() => {
    // Clear transient animating highlight once modal closes
    if (!selectedSlotId) {
      setAnimatingSlotId(null);
      stateRef.current.animatingSlotId = null;
    }
  }, [selectedSlotId]);

  useEffect(() => {
    return () => {
      if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current);
    };
  }, []);

  stateRef.current.corpses = corpses;
  stateRef.current.selectedSlotId = selectedSlotId;
  stateRef.current.filterStatus = filterStatus;
  stateRef.current.showLabels = showLabels;
  stateRef.current.triggerSlotClick = triggerSlotClick;

  // Build unified list of 10 Beds + 4 Chillers
  const slotDataList = useMemo(() => {
    const occMap = new Map<string, CorpseRecord>();
    corpses.forEach((c) => {
      if (c.slotId && c.status !== 'sudah_pulang') {
        occMap.set(c.slotId, c);
      }
    });

    const allSlotIds = [...BED_SLOTS, ...CHILLER_SLOTS.map((c) => c.id)];
    return allSlotIds.map((slotId) => {
      const isChiller = slotId.startsWith('CH');
      const occupant = occMap.get(slotId);
      const kind = getVisualKind(occupant);
      const palette = getKindPalette(kind, isChiller);
      const matchesFilter =
        filterStatus === 'all' ||
        (filterStatus === 'occupied' && !!occupant) ||
        (filterStatus === 'empty' && !occupant) ||
        (filterStatus === 'infectious' && !!occupant?.infeksius) ||
        (filterStatus === 'waiting_cashier' &&
          !!occupant &&
          !isPaymentValidated(occupant.kasir.statusPembayaran)) ||
        (filterStatus === 'chiller' && isChiller);
      return { slotId, isChiller, occupant, kind, palette, matchesFilter };
    });
  }, [corpses, filterStatus]);

  // Sync live state updates into Three.js materials/visibility
  useEffect(() => {
    slotDataList.forEach(({ slotId, occupant, kind, palette, matchesFilter }) => {
      const h = handlesMapRef.current.get(slotId);
      if (!h) return;
      const isOccupied = !!occupant;
      h.emptyMesh.visible = !isOccupied;
      h.occupiedGroup.visible = isOccupied;
      h.isolationRim.visible = kind === 'infectious';

      h.shroudMat.color.setHex(palette.shroud);
      h.ledMat.color.setHex(palette.led);
      h.ledMat.emissive.setHex(palette.led);
      h.ledMat.emissiveIntensity = matchesFilter ? 1.25 : 0.2;

      h.padMat.color.setHex(palette.pad);
      h.padMat.opacity = matchesFilter ? 0.94 : 0.3;
      h.ringMat.color.setHex(palette.ring);
      h.ringMat.opacity = matchesFilter ? 0.85 : 0.18;
      h.rippleMat.color.setHex(palette.led);
    });
  }, [slotDataList]);

  // Build Static Top-POV Three.js Scene Once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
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
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const computeFov = (w: number, h: number) => {
      const aspect = Math.max(0.5, w / Math.max(1, h));
      // Keep full 18m room comfortably visible on any aspect ratio
      return aspect < 1.35 ? 46 : aspect < 1.65 ? 40 : 36;
    };

    const camera = new THREE.PerspectiveCamera(
      computeFov(container.clientWidth, container.clientHeight),
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.copy(OVERVIEW_CAM_POS);
    const currentLookAt = OVERVIEW_LOOK_AT.clone();
    camera.lookAt(currentLookAt);

    // === Studio Lighting Rig ===
    const hemiLight = new THREE.HemisphereLight(0xf8f6ff, 0x34346a, 1.05);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.3);
    dirLight.position.set(-6, 18, 9);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 45;
    dirLight.shadow.camera.left = -15;
    dirLight.shadow.camera.right = 15;
    dirLight.shadow.camera.top = 12;
    dirLight.shadow.camera.bottom = -12;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xd7d5ff, 0.55);
    fillLight.position.set(10, 12, -8);
    scene.add(fillLight);

    // Dedicated dynamic spotlight that follows the clicked/focused Bed or Chiller
    const focusSpot = new THREE.PointLight(0xd7d5ff, 0, 8.5, 1.6);
    focusSpot.position.set(0, 4.5, 0);
    scene.add(focusSpot);

    // === Shared Materials ===
    const matPrimaryDark = new THREE.MeshStandardMaterial({ color: 0x17172b, roughness: 0.42, metalness: 0.25 });
    const matSecondaryDark = new THREE.MeshStandardMaterial({ color: 0x34346a, roughness: 0.38, metalness: 0.22 });
    const matMediumIndigo = new THREE.MeshStandardMaterial({ color: 0x6565a8, roughness: 0.45, metalness: 0.14 });
    const matPeriwinkle = new THREE.MeshStandardMaterial({ color: 0xa5a5df, roughness: 0.35, metalness: 0.25 });
    const matLavender = new THREE.MeshStandardMaterial({ color: 0xd7d5ff, roughness: 0.48, metalness: 0.08 });
    const matStainless = new THREE.MeshStandardMaterial({ color: 0xeef2f9, roughness: 0.24, metalness: 0.6 });
    const matChillerBody = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.3, metalness: 0.45 });
    const matChillerDoor = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.22, metalness: 0.65 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05 });
    const matWall = new THREE.MeshStandardMaterial({ color: 0xebe8ff, roughness: 0.72, metalness: 0.02 });
    const matScreen = new THREE.MeshStandardMaterial({
      color: 0xd7d5ff,
      emissive: 0x6565a8,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    const matColdScreen = new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });

    // === Infinite Seamless Studio Floor (Blends into #F5F2FF page background) ===
    const infiniteGridTex = createInfiniteGridTexture();
    const infiniteGridPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 21),
      new THREE.MeshBasicMaterial({
        map: infiniteGridTex,
        transparent: true,
        depthWrite: false,
      })
    );
    infiniteGridPlane.rotation.x = -Math.PI / 2;
    infiniteGridPlane.position.y = -0.02;
    scene.add(infiniteGridPlane);

    // Transparent shadow-catcher ground so room walls & units cast soft shadows onto #F5F2FF
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 36),
      new THREE.ShadowMaterial({ color: 0x34346a, opacity: 0.09 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = -0.012;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    // === Architectural Room Shell (Flush on Infinite Studio Plane) ===
    const roomW = 17.8;
    const roomD = 10.2;

    // Ultra-subtle flush perimeter trim so room melts smoothly into the studio floor
    const floorTrim = new THREE.Mesh(
      new THREE.BoxGeometry(roomW + 0.24, 0.025, roomD + 0.24),
      matWall
    );
    floorTrim.position.y = -0.008;
    floorTrim.receiveShadow = true;
    scene.add(floorTrim);

    const floorTex = createFloorTexture();
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(roomW, roomD),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        emissive: 0xf5f2ff,
        emissiveIntensity: 0.26,
        roughness: 0.8,
        metalness: 0.02,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.006;
    floor.receiveShadow = true;
    scene.add(floor);

    // Back North Wall (Tall Architectural Feature Wall)
    const wallH = 2.15;
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.4, wallH, 0.22), matWall);
    northWall.position.set(0, wallH / 2, -roomD / 2 - 0.11);
    northWall.receiveShadow = true;
    northWall.castShadow = true;
    scene.add(northWall);

    const northCap = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.46, 0.12, 0.28), matSecondaryDark);
    northCap.position.set(0, wallH + 0.06, -roomD / 2 - 0.11);
    scene.add(northCap);

    // Indigo Accent Band along Back Wall
    const northBand = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.22, 0.04), matSecondaryDark);
    northBand.position.set(-1.8, 1.72, -roomD / 2 + 0.02);
    scene.add(northBand);

    // Cool Cyan Accent Band on Chiller Section of Back Wall
    const coldBand = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.22, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x0891b2, emissive: 0x06b6d4, emissiveIntensity: 0.3 })
    );
    coldBand.position.set(6.2, 1.72, -roomD / 2 + 0.02);
    scene.add(coldBand);

    // Low sleek cutaway curbs on South, West, and East so every Bed & Chiller is 100% unobstructed from top POV
    const southCurb = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.4, 0.22, 0.22), matPeriwinkle);
    southCurb.position.set(0, 0.11, roomD / 2 + 0.11);
    scene.add(southCurb);

    // West low wall with IGD/ICU doorway gap
    [-3.15, 3.15].forEach((wz) => {
      const wCurb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.75, 3.8), matWall);
      wCurb.position.set(-roomW / 2 - 0.11, 0.375, wz);
      scene.add(wCurb);
      const wCap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 3.84), matSecondaryDark);
      wCap.position.set(-roomW / 2 - 0.11, 0.78, wz);
      scene.add(wCap);
    });

    // East wall behind Chiller units (tall sleek support wall for the 4 Chillers)
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, wallH, roomD + 0.2), matWall);
    eastWall.position.set(roomW / 2 + 0.11, wallH / 2, 0);
    eastWall.receiveShadow = true;
    scene.add(eastWall);
    const eastCap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, roomD + 0.26), matSecondaryDark);
    eastCap.position.set(roomW / 2 + 0.11, wallH + 0.06, 0);
    scene.add(eastCap);

    // === Supporting Medical Stations (Left Wing) ===
    // 1. Meja Pemulasaraan (West-North: x = -7.8, z = -2.75)
    const prepGroup = new THREE.Group();
    prepGroup.position.set(-7.75, 0, -2.75);
    const prepBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 1.35), matMediumIndigo);
    prepBase.position.y = 0.36;
    prepBase.castShadow = true;
    prepGroup.add(prepBase);
    const prepTop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.14, 2.05), matStainless);
    prepTop.position.y = 0.78;
    prepTop.castShadow = true;
    prepGroup.add(prepTop);
    scene.add(prepGroup);

    // 2. Pos Petugas SIMRS (West-South: x = -7.75, z = +2.75)
    const deskGroup = new THREE.Group();
    deskGroup.position.set(-7.75, 0, 2.75);
    const deskBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.8, 1.95), matSecondaryDark);
    deskBody.position.y = 0.4;
    deskBody.castShadow = true;
    deskGroup.add(deskBody);
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 2.05), matWhite);
    deskTop.position.y = 0.84;
    deskGroup.add(deskTop);
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.72), matPrimaryDark);
    mon.position.set(0.16, 1.18, 0);
    deskGroup.add(mon);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.34), matScreen);
    scr.rotation.y = Math.PI / 2;
    scr.position.set(0.205, 1.18, 0);
    deskGroup.add(scr);
    scene.add(deskGroup);

    // === Build 10 Interactive Beds (B01 - B10) ===
    const pickableMeshes: THREE.Object3D[] = [];
    const handlesMap = new Map<string, Unit3DHandles>();

    BED_SLOTS.forEach((slotId, idx) => {
      const row = idx < 5 ? 0 : 1;
      const col = idx % 5;
      const wx = BED_COL_X[col];
      const wz = BED_ROW_Z[row];
      const dir = row === 0 ? 1 : -1;
      const headZ = wz - dir * 1.3;

      const bayGroup = new THREE.Group();
      scene.add(bayGroup);

      // Floor Pad
      const padMat = new THREE.MeshBasicMaterial({ color: 0xebe7ff, transparent: true, opacity: 0.94 });
      const padMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 2.86), padMat);
      padMesh.rotation.x = -Math.PI / 2;
      padMesh.position.set(wx, 0.01, wz);
      padMesh.userData.slotId = slotId;
      bayGroup.add(padMesh);
      pickableMeshes.push(padMesh);

      // Floor Border Ring
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xa5a5df,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      });
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.84, 0.92, 4), ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.rotation.z = Math.PI / 4;
      ringMesh.scale.set(1.2, 2.02, 1);
      ringMesh.position.set(wx, 0.014, wz);
      bayGroup.add(ringMesh);

      // Click Ripple Ring (animates outward on click!)
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 0x6565a8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      });
      const rippleMesh = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 32), rippleMat);
      rippleMesh.rotation.x = -Math.PI / 2;
      rippleMesh.position.set(wx, 0.025, wz);
      bayGroup.add(rippleMesh);

      // Headboard Console Tower
      const headTower = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.48, 0.34), matSecondaryDark);
      headTower.position.set(wx, 0.74, headZ);
      headTower.castShadow = true;
      headTower.receiveShadow = true;
      headTower.userData.slotId = slotId;
      bayGroup.add(headTower);
      pickableMeshes.push(headTower);

      const ledMat = new THREE.MeshStandardMaterial({
        color: 0xa5a5df,
        emissive: 0xa5a5df,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      });
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.24), ledMat);
      ledBar.position.set(wx, 1.54, headZ);
      ledBar.userData.slotId = slotId;
      bayGroup.add(ledBar);
      pickableMeshes.push(ledBar);

      // Movable Stretcher Group
      const moverGroup = new THREE.Group();
      moverGroup.position.set(wx, 0, wz);
      bayGroup.add(moverGroup);

      const baseFrame = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.1, 1.42), matPrimaryDark);
      baseFrame.position.y = 0.15;
      baseFrame.castShadow = true;
      moverGroup.add(baseFrame);

      const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.34, 14), matSecondaryDark);
      colMesh.position.y = 0.35;
      colMesh.castShadow = true;
      moverGroup.add(colMesh);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 2.04), matStainless);
      deck.position.y = 0.56;
      deck.castShadow = true;
      deck.receiveShadow = true;
      deck.userData.slotId = slotId;
      moverGroup.add(deck);
      pickableMeshes.push(deck);

      [-0.54, 0.54].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.44, 10), matPeriwinkle);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(rx, 0.72, 0);
        moverGroup.add(rail);
      });

      const emptyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.09, 1.84), matWhite);
      emptyMesh.position.y = 0.66;
      emptyMesh.receiveShadow = true;
      emptyMesh.userData.slotId = slotId;
      moverGroup.add(emptyMesh);
      pickableMeshes.push(emptyMesh);

      const occupiedGroup = new THREE.Group();
      const shroudMat = new THREE.MeshStandardMaterial({ color: 0x6565a8, roughness: 0.48, metalness: 0.08 });

      const bodyLower = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.25, 1.68), shroudMat);
      bodyLower.position.set(0, 0.75, dir * 0.05);
      bodyLower.castShadow = true;
      bodyLower.userData.slotId = slotId;
      occupiedGroup.add(bodyLower);
      pickableMeshes.push(bodyLower);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 1.42, 14), shroudMat);
      torso.rotation.x = Math.PI / 2;
      torso.scale.set(1.22, 1, 0.46);
      torso.position.set(0, 0.87, dir * 0.06);
      torso.castShadow = true;
      torso.userData.slotId = slotId;
      occupiedGroup.add(torso);
      pickableMeshes.push(torso);

      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.4), matLavender);
      pillow.position.set(0, 0.82, -dir * 0.62);
      pillow.castShadow = true;
      pillow.userData.slotId = slotId;
      occupiedGroup.add(pillow);
      pickableMeshes.push(pillow);

      const isolationRim = new THREE.Mesh(
        new THREE.BoxGeometry(1.14, 0.56, 1.98),
        new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xe11d48,
          emissiveIntensity: 0.4,
          transparent: true,
          opacity: 0.24,
        })
      );
      isolationRim.position.set(0, 0.9, 0);
      isolationRim.visible = false;
      occupiedGroup.add(isolationRim);

      moverGroup.add(occupiedGroup);

      handlesMap.set(slotId, {
        slotId,
        kind: 'bed',
        wx,
        wz,
        dir,
        moverGroup,
        emptyMesh,
        occupiedGroup,
        shroudMat,
        isolationRim,
        ledMat,
        padMat,
        ringMat,
        rippleMesh,
        rippleMat,
        rippleProgress: 0,
        pullCurrent: 0,
        pullVelocity: 0,
        liftCurrent: 0,
        doorAngleCurrent: 0,
        labelAnchor: new THREE.Vector3(wx, 1.92, headZ),
        focusCamPos: new THREE.Vector3(wx * 0.65, 12.2, wz * 0.35 + 6.4),
        focusLookAt: new THREE.Vector3(wx * 0.85, 0.45, wz * 0.72),
      });
    });

    // === Build 4 Interactive Chiller Pendingin Units (CH01 - CH04) ===
    CHILLER_SLOTS.forEach((ch, idx) => {
      const slotId = ch.id;
      const wx = CHILLER_X;
      const wz = CHILLER_ROW_Z[idx];
      const dir = -1; // tray pulls out toward West (-X)

      const chGroup = new THREE.Group();
      scene.add(chGroup);

      // Cool Floor Pad under Chiller + Pullout Clearance
      const padMat = new THREE.MeshBasicMaterial({ color: 0xe0f7fa, transparent: true, opacity: 0.92 });
      const padMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.82), padMat);
      padMesh.rotation.x = -Math.PI / 2;
      padMesh.position.set(wx - 0.55, 0.01, wz);
      padMesh.userData.slotId = slotId;
      chGroup.add(padMesh);
      pickableMeshes.push(padMesh);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      });
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.86, 0.93, 4), ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.rotation.z = Math.PI / 4;
      ringMesh.scale.set(2.05, 1.32, 1);
      ringMesh.position.set(wx, 0.015, wz);
      chGroup.add(ringMesh);

      // Click Ripple Ring
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      });
      const rippleMesh = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.98, 32), rippleMat);
      rippleMesh.rotation.x = -Math.PI / 2;
      rippleMesh.position.set(wx - 0.8, 0.025, wz);
      chGroup.add(rippleMesh);

      // Insulated Stainless Mortuary Chiller Vault Housing (Hollow-look with dark icy interior)
      const cabW = 2.45;
      const cabH = 1.65;
      const cabD = 1.62;

      // Top, Back, Left, Right cabinet walls
      const cabTop = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.24, cabD), matChillerBody);
      cabTop.position.set(wx, cabH - 0.12, wz);
      cabTop.castShadow = true;
      cabTop.receiveShadow = true;
      cabTop.userData.slotId = slotId;
      chGroup.add(cabTop);
      pickableMeshes.push(cabTop);

      const cabBase = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.26, cabD), matSecondaryDark);
      cabBase.position.set(wx, 0.13, wz);
      cabBase.castShadow = true;
      chGroup.add(cabBase);

      const cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.16, cabH, cabD), matSecondaryDark);
      cabBack.position.set(wx + cabW / 2 - 0.08, cabH / 2, wz);
      cabBack.castShadow = true;
      chGroup.add(cabBack);

      [-1, 1].forEach((side) => {
        const sideWall = new THREE.Mesh(new THREE.BoxGeometry(cabW, cabH, 0.14), matChillerBody);
        sideWall.position.set(wx, cabH / 2, wz + side * (cabD / 2 - 0.07));
        sideWall.castShadow = true;
        sideWall.userData.slotId = slotId;
        chGroup.add(sideWall);
        pickableMeshes.push(sideWall);
      });

      // Top Cooling Condenser Unit + Glowing Digital Temp Readout + LED Strip
      const condenser = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.92), matPrimaryDark);
      condenser.position.set(wx + 0.55, cabH + 0.11, wz);
      condenser.castShadow = true;
      chGroup.add(condenser);

      const tempPanel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.56), matColdScreen);
      tempPanel.position.set(wx - 0.72, cabH + 0.05, wz);
      chGroup.add(tempPanel);

      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.25,
        roughness: 0.2,
      });
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, cabD - 0.14), ledMat);
      ledBar.position.set(wx - cabW / 2 + 0.08, cabH + 0.05, wz);
      ledBar.userData.slotId = slotId;
      chGroup.add(ledBar);
      pickableMeshes.push(ledBar);

      // Interior Icy Glow Floor (lights up brighter when vault door opens!)
      const chamberGlowMat = new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.28,
      });
      const chamberFloor = new THREE.Mesh(new THREE.PlaneGeometry(cabW - 0.3, cabD - 0.32), chamberGlowMat);
      chamberFloor.rotation.x = -Math.PI / 2;
      chamberFloor.position.set(wx, 0.27, wz);
      chGroup.add(chamberFloor);

      // Hinged Front Insulated Door (pivots cleanly outward on hover/click!)
      const doorPivot = new THREE.Group();
      doorPivot.position.set(wx - cabW / 2, 0.9, wz - cabD / 2 + 0.08);
      chGroup.add(doorPivot);

      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.1, cabH - 0.42, cabD - 0.18), matChillerDoor);
      doorLeaf.position.set(0, 0, (cabD - 0.18) / 2);
      doorLeaf.castShadow = true;
      doorLeaf.userData.slotId = slotId;
      doorPivot.add(doorLeaf);
      pickableMeshes.push(doorLeaf);

      // Metallic Handle on Vault Door
      const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.07), matSecondaryDark);
      handleBar.position.set(-0.08, 0, cabD - 0.36);
      handleBar.userData.slotId = slotId;
      doorPivot.add(handleBar);
      pickableMeshes.push(handleBar);

      // Sliding Stainless Mortuary Tray inside Chiller (glides smoothly out to -X!)
      const moverGroup = new THREE.Group();
      moverGroup.position.set(wx, 0.42, wz);
      chGroup.add(moverGroup);

      const trayDeck = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.1, 1.06), matStainless);
      trayDeck.castShadow = true;
      trayDeck.receiveShadow = true;
      trayDeck.userData.slotId = slotId;
      moverGroup.add(trayDeck);
      pickableMeshes.push(trayDeck);

      const emptyMesh = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.06, 0.88), matWhite);
      emptyMesh.position.y = 0.08;
      emptyMesh.userData.slotId = slotId;
      moverGroup.add(emptyMesh);
      pickableMeshes.push(emptyMesh);

      const occupiedGroup = new THREE.Group();
      const shroudMat = new THREE.MeshStandardMaterial({ color: 0x34346a, roughness: 0.48, metalness: 0.08 });

      const chBody = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.24, 0.78), shroudMat);
      chBody.position.set(-0.04, 0.18, 0);
      chBody.castShadow = true;
      chBody.userData.slotId = slotId;
      occupiedGroup.add(chBody);
      pickableMeshes.push(chBody);

      const chBolster = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.56), matLavender);
      chBolster.position.set(0.58, 0.24, 0);
      chBolster.castShadow = true;
      chBolster.userData.slotId = slotId;
      occupiedGroup.add(chBolster);
      pickableMeshes.push(chBolster);

      const isolationRim = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.48, 0.98),
        new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xe11d48,
          emissiveIntensity: 0.4,
          transparent: true,
          opacity: 0.25,
        })
      );
      isolationRim.position.set(0, 0.28, 0);
      isolationRim.visible = false;
      occupiedGroup.add(isolationRim);

      moverGroup.add(occupiedGroup);

      handlesMap.set(slotId, {
        slotId,
        kind: 'chiller',
        wx,
        wz,
        dir,
        moverGroup,
        doorPivot,
        chamberGlowMat,
        emptyMesh,
        occupiedGroup,
        shroudMat,
        isolationRim,
        ledMat,
        padMat,
        ringMat,
        rippleMesh,
        rippleMat,
        rippleProgress: 0,
        pullCurrent: 0,
        pullVelocity: 0,
        liftCurrent: 0,
        doorAngleCurrent: 0,
        labelAnchor: new THREE.Vector3(wx, 2.08, wz),
        focusCamPos: new THREE.Vector3(3.1, 11.4, wz * 0.45 + 5.8),
        focusLookAt: new THREE.Vector3(5.2, 0.65, wz * 0.8),
      });
    });

    handlesMapRef.current = handlesMap;

    // Apply initial states immediately
    slotDataList.forEach(({ slotId, occupant, kind, palette, matchesFilter }) => {
      const h = handlesMap.get(slotId);
      if (!h) return;
      h.emptyMesh.visible = !occupant;
      h.occupiedGroup.visible = !!occupant;
      h.isolationRim.visible = kind === 'infectious';
      h.shroudMat.color.setHex(palette.shroud);
      h.ledMat.color.setHex(palette.led);
      h.ledMat.emissive.setHex(palette.led);
      h.ledMat.emissiveIntensity = matchesFilter ? 1.25 : 0.2;
      h.padMat.color.setHex(palette.pad);
      h.ringMat.color.setHex(palette.ring);
      h.rippleMat.color.setHex(palette.led);
    });

    // === Static Pointer Raycasting (NO Drag / NO Zoom — Pure Click & Hover!) ===
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const getHitSlotId = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      for (const hit of hits) {
        const sid = hit.object.userData?.slotId;
        if (typeof sid === 'string') return sid;
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hitId = getHitSlotId(e.clientX, e.clientY);
      if (hitId !== stateRef.current.hoveredSlotId) {
        stateRef.current.hoveredSlotId = hitId;
        setHoveredSlotId(hitId);
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'default';
      }
    };

    const onClick = (e: MouseEvent) => {
      const hitId = getHitSlotId(e.clientX, e.clientY);
      if (hitId) {
        stateRef.current.triggerSlotClick(hitId);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.fov = computeFov(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Room Zone Tags
    const zoneAnchors: Record<string, THREE.Vector3> = {
      pemulasaraan: new THREE.Vector3(-7.75, 1.5, -2.75),
      petugas: new THREE.Vector3(-7.75, 1.85, 2.75),
      beds: new THREE.Vector3(-2.0, 2.35, -5.05),
      chiller: new THREE.Vector3(6.35, 2.55, -4.95),
    };

    // === Silky 60 FPS Cinematic Motion Loop ===
    const tempVec = new THREE.Vector3();
    const desiredCamPos = OVERVIEW_CAM_POS.clone();
    const desiredLookAt = OVERVIEW_LOOK_AT.clone();
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const activeFocusId = stateRef.current.selectedSlotId || stateRef.current.animatingSlotId;
      const focusedHandle = activeFocusId ? handlesMap.get(activeFocusId) : undefined;

      // Smooth Cinematic Camera Auto-Focus on Click, Returns to Static Top POV on Close
      if (focusedHandle) {
        desiredCamPos.copy(focusedHandle.focusCamPos);
        desiredLookAt.copy(focusedHandle.focusLookAt);
        focusSpot.position.lerp(
          new THREE.Vector3(focusedHandle.wx, 3.6, focusedHandle.wz),
          0.12
        );
        focusSpot.intensity += (2.2 - focusSpot.intensity) * 0.12;
      } else {
        desiredCamPos.copy(OVERVIEW_CAM_POS);
        desiredLookAt.copy(OVERVIEW_LOOK_AT);
        focusSpot.intensity += (0 - focusSpot.intensity) * 0.1;
      }

      camera.position.lerp(desiredCamPos, 0.09);
      currentLookAt.lerp(desiredLookAt, 0.09);
      camera.lookAt(currentLookAt);

      const cw = container.clientWidth;
      const ch = container.clientHeight;

      handlesMap.forEach((h) => {
        const isActive = activeFocusId === h.slotId;
        const isHovered = stateRef.current.hoveredSlotId === h.slotId;

        // Spring-damped slide motion
        const targetPull =
          h.kind === 'chiller'
            ? isActive
              ? 1.55
              : isHovered
                ? 0.32
                : 0
            : isActive
              ? 0.88
              : isHovered
                ? 0.22
                : 0;

        // Spring physics for tactile overshoot motion
        const stiffness = 0.16;
        const damping = 0.72;
        const force = (targetPull - h.pullCurrent) * stiffness;
        h.pullVelocity = (h.pullVelocity + force) * damping;
        h.pullCurrent += h.pullVelocity;

        // Subtle buoyant vertical elevation when active
        const targetLift = isActive ? 0.12 + Math.sin(elapsed * 4.2) * 0.025 : isHovered ? 0.03 : 0;
        h.liftCurrent += (targetLift - h.liftCurrent) * 0.14;

        if (h.kind === 'bed') {
          h.moverGroup.position.z = h.wz + h.dir * h.pullCurrent;
          h.moverGroup.position.y = h.liftCurrent;
        } else {
          // Chiller vault door swings smoothly open + tray glides out along -X
          const targetDoor = isActive ? -Math.PI * 0.62 : isHovered ? -Math.PI * 0.16 : 0;
          h.doorAngleCurrent += (targetDoor - h.doorAngleCurrent) * 0.14;
          if (h.doorPivot) {
            h.doorPivot.rotation.y = h.doorAngleCurrent;
          }
          h.moverGroup.position.x = h.wx + h.dir * h.pullCurrent;
          h.moverGroup.position.y = 0.42 + h.liftCurrent * 0.4;
          if (h.chamberGlowMat) {
            const wantGlow = isActive ? 0.82 : isHovered ? 0.48 : 0.25;
            h.chamberGlowMat.opacity += (wantGlow - h.chamberGlowMat.opacity) * 0.14;
          }
        }

        // Expanding floor ripple wave upon click
        if (h.rippleProgress > 0) {
          h.rippleProgress += dt * 1.45;
          if (h.rippleProgress >= 1) {
            h.rippleProgress = 0;
            h.rippleMat.opacity = 0;
          } else {
            const ease = 1 - Math.pow(1 - h.rippleProgress, 3);
            const scale = 0.85 + ease * 1.65;
            h.rippleMesh.scale.set(scale, scale, 1);
            h.rippleMat.opacity = (1 - h.rippleProgress) * 0.85;
          }
        }

        // Infectious pulse or active beacon glow
        if (h.isolationRim.visible) {
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.0);
          h.ringMat.opacity = 0.45 + 0.55 * pulse;
          h.ledMat.emissiveIntensity = 1.0 + 1.2 * pulse;
        } else if (isActive) {
          h.ledMat.emissiveIntensity = 1.8 + 0.5 * Math.sin(elapsed * 5.0);
        }

        // Project crisp HTML badge
        const el = labelElsRef.current[h.slotId];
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

      // Project zone tags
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
          el.style.opacity = '0.94';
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
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      floorTex.dispose();
      infiniteGridTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="rounded-2xl bg-white border border-[#A5A5DF] p-8 text-center space-y-3">
        <p className="text-base font-semibold text-[#17172B]">
          Perangkat ini tidak mendukung WebGL 3D secara penuh.
        </p>
        <button
          onClick={onSwitchTo2D}
          className="px-5 py-2.5 rounded-full bg-[#34346A] text-white text-sm font-medium hover:bg-[#6565A8] transition cursor-pointer"
        >
          Buka Peta Bed & Chiller Mode 2D
        </button>
      </div>
    );
  }

  const activeMotionSlot = animatingSlotId || selectedSlotId;

  return (
    <div className="relative bg-transparent">
      {/* Floating Minimal Top Info Bar */}
      <div className="px-1 pb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#34346A] text-white font-semibold shadow-xs">
            <Lock className="w-3.5 h-3.5" />
            Peta 3D Infinity — POV Atas
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 backdrop-blur-sm text-cyan-800 border border-cyan-300/80 font-semibold">
            <Snowflake className="w-3.5 h-3.5" />
            4 Unit Chiller Aktif (1.8°C – 2.1°C)
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-[#6565A8]">
            <Sparkles className="w-3.5 h-3.5 text-[#6565A8]" />
            Klik Bed atau Chiller untuk melihat animasi fokus & detail
          </span>
        </div>

        <button
          onClick={() => setShowLabels((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold border transition cursor-pointer backdrop-blur-sm ${
            showLabels
              ? 'bg-[#D7D5FF]/90 text-[#17172B] border-[#6565A8]'
              : 'bg-white/80 text-[#6565A8] border-[#A5A5DF]'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          {showLabels ? 'Label Aktif' : 'Tampilkan Label'}
        </button>
      </div>

      {/* Seamless Infinity 3D Stage (Blends directly into #F5F2FF page background) */}
      <div className="relative w-full h-[500px] sm:h-[580px] overflow-hidden select-none bg-transparent">
        <div
          ref={mountRef}
          className="w-full h-full"
          style={{
            maskImage:
              'radial-gradient(ellipse 84% 82% at 50% 52%, rgba(0,0,0,1) 56%, rgba(0,0,0,0.82) 72%, rgba(0,0,0,0.28) 88%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 84% 82% at 50% 52%, rgba(0,0,0,1) 56%, rgba(0,0,0,0.82) 72%, rgba(0,0,0,0.28) 88%, rgba(0,0,0,0) 100%)',
          }}
        />

        {/* Live Motion Status Banner when a Bed/Chiller is clicked */}
        {activeMotionSlot && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-[#17172B]/90 text-white text-xs font-semibold shadow-xl border border-[#A5A5DF]/60 flex items-center gap-2 animate-pulse">
            <Sparkles className="w-3.5 h-3.5 text-[#D7D5FF]" />
            <span>
              Memfokuskan {formatSlotLabel(activeMotionSlot)} ({getSlotTemperature(activeMotionSlot)})...
            </span>
          </div>
        )}

        {/* Room Zone Header Tags */}
        <div
          ref={(el) => {
            zoneLabelElsRef.current.beds = el;
          }}
          className="pointer-events-none absolute top-0 left-0 px-3 py-1 rounded-full bg-[#34346A]/90 text-white text-[11px] font-semibold tracking-wide shadow-sm whitespace-nowrap"
          style={{ opacity: 0 }}
        >
          Zona 10 Bed Jenazah (B01 – B10)
        </div>
        <div
          ref={(el) => {
            zoneLabelElsRef.current.chiller = el;
          }}
          className="pointer-events-none absolute top-0 left-0 px-3 py-1 rounded-full bg-cyan-700/95 text-white text-[11px] font-semibold tracking-wide shadow-sm whitespace-nowrap flex items-center gap-1"
          style={{ opacity: 0 }}
        >
          <Snowflake className="w-3 h-3" />
          Unit Chiller Pendingin (2°C)
        </div>
        <div
          ref={(el) => {
            zoneLabelElsRef.current.pemulasaraan = el;
          }}
          className="pointer-events-none absolute top-0 left-0 px-2.5 py-0.5 rounded-full bg-[#17172B]/80 text-white text-[11px] font-medium whitespace-nowrap"
          style={{ opacity: 0 }}
        >
          Pemulasaraan
        </div>
        <div
          ref={(el) => {
            zoneLabelElsRef.current.petugas = el;
          }}
          className="pointer-events-none absolute top-0 left-0 px-2.5 py-0.5 rounded-full bg-[#17172B]/80 text-white text-[11px] font-medium whitespace-nowrap"
          style={{ opacity: 0 }}
        >
          Pos Petugas
        </div>

        {/* Floating Projected Clickable Pills for All 10 Beds + 4 Chillers */}
        {slotDataList.map(({ slotId, isChiller, occupant, palette, matchesFilter }) => {
          const isSelected = activeMotionSlot === slotId;
          const isHovered = hoveredSlotId === slotId;
          const shortName = occupant
            ? occupant.nama.replace(/^(Tn\.|Ny\.)\s*/i, '').split(' ')[0]
            : isChiller
              ? getSlotTemperature(slotId)
              : 'Kosong';

          return (
            <button
              key={slotId}
              ref={(el) => {
                labelElsRef.current[slotId] = el;
              }}
              onClick={() => triggerSlotClick(slotId)}
              onMouseEnter={() => {
                stateRef.current.hoveredSlotId = slotId;
                setHoveredSlotId(slotId);
              }}
              onMouseLeave={() => {
                stateRef.current.hoveredSlotId = null;
                setHoveredSlotId(null);
              }}
              className={`absolute top-0 left-0 px-2.5 py-1 rounded-full text-xs font-semibold shadow-md border flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all duration-150 ${
                isSelected
                  ? 'bg-[#34346A] text-white border-[#17172B] ring-2 ring-[#A5A5DF] scale-110 z-20'
                  : isHovered
                    ? 'bg-[#D7D5FF] text-[#17172B] border-[#6565A8] scale-105 z-10'
                    : isChiller
                      ? 'bg-cyan-50/95 text-cyan-950'
                      : 'bg-white/95 text-[#17172B]'
              } ${!matchesFilter ? 'opacity-35' : ''}`}
              style={{
                borderColor: isSelected ? '#17172B' : palette.pillBorder,
                opacity: 0,
              }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: palette.dotHex }}
              />
              <span>{slotId}</span>
              <span
                className={`hidden md:inline font-normal text-[11px] max-w-[72px] truncate ${
                  isSelected
                    ? 'text-[#D7D5FF]'
                    : isChiller
                      ? 'text-cyan-800'
                      : 'text-[#6565A8]'
                }`}
              >
                · {shortName}
              </span>
            </button>
          );
        })}
      </div>

      {/* Floating Translucent Legend Bar */}
      <div className="mt-1 px-4 py-2.5 rounded-2xl bg-white/75 backdrop-blur-md border border-[#D7D5FF]/70 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-[#17172B]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#A5A5DF] border border-[#6565A8]" />
            Bed Kosong
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#6565A8]" />
            Bed Terisi
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#0891B2]" />
            Chiller Pendingin (2°C)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#E11D48]" />
            Infeksius / Menular
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#D97706]" />
            Tunggu Kasir
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#059669]" />
            Lunas / Siap Pulang
          </span>
        </div>
        <span className="text-[#6565A8] font-medium">
          Tampilan Statis Terkunci · Klik langsung unit untuk interaksi
        </span>
      </div>
    </div>
  );
};
