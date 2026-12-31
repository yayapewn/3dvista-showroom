import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  X,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Play,
  Pause,
  Compass,
  Loader2,
  Footprints,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import {
  CameraYawPitchState,
  CategoryId,
  HotspotDefinition,
  SHOWROOM_EXPERIENCES,
} from '../data/showroomData';

interface ThreeShowroomModalProps {
  categoryId: CategoryId;
  onClose: () => void;
}

const _projVec = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _floorHit = new THREE.Vector3();

function shortestAngleDiff(currentDeg: number, targetDeg: number): number {
  let diff = ((targetDeg - currentDeg + 180) % 360 + 360) % 360 - 180;
  if (diff < -180) diff += 360;
  return diff;
}

function yawPitchFromLookVector(dx: number, dy: number, dz: number): {
  yaw: number;
  pitch: number;
} {
  const horiz = Math.max(1e-6, Math.hypot(dx, dz));
  const yaw = (Math.atan2(dx, -dz) * 180) / Math.PI;
  const pitch = THREE.MathUtils.clamp((Math.atan2(dy, horiz) * 180) / Math.PI, -75, 75);
  return { yaw, pitch };
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

interface DefaultLighting {
  exposure: number;
  ambient: number;
  keyLight: number;
  fillLight: number;
  envIntensity: number;
  toneMode: THREE.ToneMapping;
}

function getDefaultLighting(hasGlb: boolean): DefaultLighting {
  return hasGlb
    ? {
        exposure: 1.42,
        ambient: 1.35,
        keyLight: 1.15,
        fillLight: 0.9,
        envIntensity: 0.65,
        toneMode: THREE.NeutralToneMapping,
      }
    : {
        exposure: 1.18,
        ambient: 1.0,
        keyLight: 1.75,
        fillLight: 0.95,
        envIntensity: 1.0,
        toneMode: THREE.ACESFilmicToneMapping,
      };
}

function disposeMaterial(mat: THREE.Material) {
  const rec = mat as unknown as Record<string, unknown>;
  for (const key of Object.keys(rec)) {
    const val = rec[key];
    if (val && typeof val === 'object' && 'isTexture' in val) {
      (val as THREE.Texture).dispose();
    }
  }
  mat.dispose();
}

export const ThreeShowroomModal: React.FC<ThreeShowroomModalProps> = ({
  categoryId,
  onClose,
}) => {
  const experience = SHOWROOM_EXPERIENCES[categoryId];
  const hasGlb = Boolean(
    experience.glbUrl ||
      (experience.glbChunks && experience.glbChunks.length > 0)
  );

  const defaultNavMode: 'walk' | 'orbit' =
    experience.mode === 'first-person-glb' ? 'walk' : 'orbit';

  const walkCfg = useMemo(
    () =>
      experience.walkConfig ?? {
        floorY: experience.initialFpCamera ? -15.878 : 0,
        eyeY: experience.initialFpCamera?.y ?? 1.72,
        minX: experience.initialFpCamera?.minX ?? -12,
        maxX: experience.initialFpCamera?.maxX ?? 12,
        minZ: experience.initialFpCamera?.minZ ?? -12,
        maxZ: experience.initialFpCamera?.maxZ ?? 12,
        speed: 3.6,
        reticleRadius: 0.28,
      },
    [experience]
  );

  const mountRef = useRef<HTMLDivElement | null>(null);
  const hotspotRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const floatingCardRef = useRef<HTMLAnchorElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const [navMode, setNavMode] = useState<'walk' | 'orbit'>(defaultNavMode);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [autoTour, setAutoTour] = useState(false);
  const [activeZoneId, setActiveZoneId] = useState<string>(
    experience.zones[0]?.id ?? ''
  );
  const [activeHotspot, setActiveHotspot] = useState<HotspotDefinition | null>(
    null
  );
  const [tourCard, setTourCard] = useState<{
    hotspot: HotspotDefinition;
    phase: 'enter' | 'exit';
    seq: number;
  } | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const requestClose = useCallback(() => {
    if (closeTimerRef.current !== null) return;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, 210);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const tourHotspots = useMemo(
    () => experience.hotspots.filter((h) => Boolean(h.callout)),
    [experience.hotspots]
  );

  const hotspotZoneIdMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const hs of tourHotspots) {
      if (hs.zoneId) {
        map.set(hs.id, hs.zoneId);
        continue;
      }
      let bestZoneId: string | undefined;
      let bestDist = Infinity;
      for (const z of experience.zones) {
        if (!z.orbitTarget) continue;
        const [lx, ly, lz] = z.orbitTarget.lookAt;
        const d = Math.hypot(
          hs.position[0] - lx,
          hs.position[1] - ly,
          hs.position[2] - lz
        );
        if (d < bestDist) {
          bestDist = d;
          bestZoneId = z.id;
        }
      }
      if (bestZoneId) {
        map.set(hs.id, bestZoneId);
      }
    }
    return map;
  }, [tourHotspots, experience.zones]);

  const { calloutGroupsMap, calloutIndexMap } = useMemo(() => {
    const groups = new Map<string, HotspotDefinition[]>();
    const indexMap = new Map<string, number>();

    for (const hs of experience.hotspots) {
      if (!hs.callout) continue;
      const key = hs.zoneId ?? '__default__';
      let list = groups.get(key);
      if (!list) {
        list = [];
        groups.set(key, list);
      }
      indexMap.set(hs.id, list.length);
      list.push(hs);
    }

    return { calloutGroupsMap: groups, calloutIndexMap: indexMap };
  }, [experience.hotspots]);

  const activeGroupKey = activeHotspot?.zoneId ?? '__default__';
  const activeGroupHotspots = calloutGroupsMap.get(activeGroupKey) ?? [];
  const activeCalloutIndex = activeHotspot
    ? calloutIndexMap.get(activeHotspot.id) ?? -1
    : -1;
  const [loadingModel, setLoadingModel] = useState(hasGlb);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [spriteFrame, setSpriteFrame] = useState(0);

  const navModeRef = useRef<'walk' | 'orbit'>(navMode);
  navModeRef.current = navMode;

  const autoTourRef = useRef(autoTour);
  autoTourRef.current = autoTour;

  const activeZoneIdRef = useRef(activeZoneId);
  activeZoneIdRef.current = activeZoneId;

  const activeHotspotRef = useRef<HotspotDefinition | null>(activeHotspot);
  activeHotspotRef.current = activeHotspot;

  const tourCardRef = useRef(tourCard);
  tourCardRef.current = tourCard;

  const tourTimersRef = useRef<number[]>([]);
  const tourSeqRef = useRef(0);
  const tourHotspotIdxRef = useRef(-1);

  const clearTourTimers = useCallback(() => {
    for (const id of tourTimersRef.current) {
      window.clearTimeout(id);
    }
    tourTimersRef.current = [];
  }, []);

  const dismissTourCardAnimated = useCallback(() => {
    clearTourTimers();
    if (tourCardRef.current?.phase === 'enter') {
      const activeSeq = tourCardRef.current.seq;
      setTourCard((prev) =>
        prev && prev.seq === activeSeq ? { ...prev, phase: 'exit' } : prev
      );
      const t = window.setTimeout(() => {
        setTourCard((prev) => (prev && prev.seq === activeSeq ? null : prev));
      }, 400);
      tourTimersRef.current.push(t);
    } else if (tourCardRef.current?.phase !== 'exit') {
      setTourCard(null);
    }
  }, [clearTourTimers]);

  const stopAutoTour = useCallback(() => {
    if (autoTourRef.current) {
      autoTourRef.current = false;
      setAutoTour(false);
      dismissTourCardAnimated();
    }
  }, [dismissTourCardAnimated]);

  useEffect(() => {
    return () => clearTourTimers();
  }, [clearTourTimers]);

  // Imperative refs to live Three.js objects for Walk <-> Orbit transitions
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const floorReticleRef = useRef<THREE.Group | null>(null);
  const destMarkerRef = useRef<THREE.Mesh | null>(null);

  // First-person walk state, velocity, click-to-walk target, and virtual D-pad input
  const initialFp = useMemo<CameraYawPitchState>(() => {
    if (experience.initialFpCamera) {
      return {
        x: experience.initialFpCamera.x,
        y: experience.initialFpCamera.y,
        z: experience.initialFpCamera.z,
        yaw: experience.initialFpCamera.yaw,
        pitch: experience.initialFpCamera.pitch,
        fov: experience.initialFpCamera.fov ?? 85,
      };
    }
    const orb = experience.initialOrbitCamera!;
    const dx = orb.lookAt[0] - orb.position[0];
    const dy = orb.lookAt[1] - orb.position[1];
    const dz = orb.lookAt[2] - orb.position[2];
    const { yaw, pitch } = yawPitchFromLookVector(dx, dy, dz);
    return {
      x: THREE.MathUtils.clamp(orb.position[0], walkCfg.minX, walkCfg.maxX),
      y: walkCfg.eyeY,
      z: THREE.MathUtils.clamp(orb.position[2], walkCfg.minZ, walkCfg.maxZ),
      yaw,
      pitch,
      fov: orb.fov,
    };
  }, [experience, walkCfg]);

  const fpStateRef = useRef<CameraYawPitchState>({ ...initialFp });
  const fpVelRef = useRef<{ vx: number; vz: number; bobPhase: number; bobOffset: number }>({
    vx: 0,
    vz: 0,
    bobPhase: 0,
    bobOffset: 0,
  });
  const walkTargetRef = useRef<{ x: number; z: number } | null>(null);
  const virtualMoveRef = useRef<{
    forward: boolean;
    back: boolean;
    left: boolean;
    right: boolean;
  }>({ forward: false, back: false, left: false, right: false });

  const fpTweenRef = useRef<{
    active: boolean;
    target: CameraYawPitchState;
  }>({
    active: false,
    target: { ...initialFp },
  });

  const orbitInit = experience.initialOrbitCamera ?? {
    position: [0, 3, 10] as [number, number, number],
    lookAt: [0, 1.5, 0] as [number, number, number],
    fov: 48,
  };

  const orbitTweenRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    lookAt: THREE.Vector3;
    fov: number;
  }>({
    active: false,
    pos: new THREE.Vector3(...orbitInit.position),
    lookAt: new THREE.Vector3(...orbitInit.lookAt),
    fov: orbitInit.fov,
  });

  // Reset UI & camera state when category changes
  useEffect(() => {
    const startMode: 'walk' | 'orbit' =
      experience.mode === 'first-person-glb' ? 'walk' : 'orbit';
    setNavMode(startMode);
    navModeRef.current = startMode;
    setActiveZoneId(experience.zones[0]?.id ?? '');
    setActiveHotspot(null);
    clearTourTimers();
    setTourCard(null);
    tourHotspotIdxRef.current = -1;
    setAutoTour(false);
    autoTourRef.current = false;
    setLoadingModel(
      Boolean(
        experience.glbUrl ||
          (experience.glbChunks && experience.glbChunks.length > 0)
      )
    );
    setLoadProgress(0);
    setLoadError(null);

    fpStateRef.current = { ...initialFp };
    fpVelRef.current = { vx: 0, vz: 0, bobPhase: 0, bobOffset: 0 };
    walkTargetRef.current = null;
    fpTweenRef.current = { active: false, target: { ...initialFp } };

    if (experience.initialOrbitCamera) {
      orbitTweenRef.current = {
        active: false,
        pos: new THREE.Vector3(...experience.initialOrbitCamera.position),
        lookAt: new THREE.Vector3(...experience.initialOrbitCamera.lookAt),
        fov: experience.initialOrbitCamera.fov,
      };
    }
  }, [experience, categoryId, hasGlb, initialFp]);

  // Animate 3DVista 24-frame waypoint / circle-arrow spritesheet (4 cols x 6 rows)
  const hasSpriteHotspot = useMemo(
    () =>
      experience.hotspots.some(
        (h) => h.kind === 'waypoint' || h.kind === 'circle-arrow'
      ),
    [experience.hotspots]
  );

  useEffect(() => {
    if (!hasSpriteHotspot) return;
    const timer = window.setInterval(() => {
      setSpriteFrame((prev) => (prev + 1) % 24);
    }, 42);
    return () => window.clearInterval(timer);
  }, [hasSpriteHotspot]);

  // Keyboard shortcuts: Escape closes callout or modal, H toggles dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeHotspot) {
          setActiveHotspot(null);
        } else {
          requestClose();
        }
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeHotspot, requestClose]);

  const toggleNavMode = useCallback(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const nextMode: 'walk' | 'orbit' =
      navModeRef.current === 'walk' ? 'orbit' : 'walk';

    walkTargetRef.current = null;
    if (destMarkerRef.current) destMarkerRef.current.visible = false;
    if (floorReticleRef.current) floorReticleRef.current.visible = false;
    fpTweenRef.current.active = false;
    orbitTweenRef.current.active = false;

    if (nextMode === 'walk' && camera && controls) {
      controls.enabled = false;
      camera.getWorldDirection(_forward);
      const { yaw, pitch } = yawPitchFromLookVector(
        _forward.x,
        _forward.y,
        _forward.z
      );
      const clampedX = THREE.MathUtils.clamp(
        camera.position.x,
        walkCfg.minX,
        walkCfg.maxX
      );
      const clampedZ = THREE.MathUtils.clamp(
        camera.position.z,
        walkCfg.minZ,
        walkCfg.maxZ
      );
      fpStateRef.current = {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
        yaw,
        pitch,
        fov: camera.fov,
      };
      fpTweenRef.current = {
        active: true,
        target: {
          x: clampedX,
          y: walkCfg.eyeY,
          z: clampedZ,
          yaw,
          pitch: THREE.MathUtils.clamp(pitch, -30, 30),
          fov: Math.min(85, Math.max(55, camera.fov)),
        },
      };
      stopAutoTour();
    } else if (nextMode === 'orbit' && camera && controls) {
      const fp = fpStateRef.current;
      const yawRad = (fp.yaw * Math.PI) / 180;
      const pitchRad = (fp.pitch * Math.PI) / 180;
      const lookDist = experience.mode === 'orbit-glb' ? 18 : 2.8;
      const tx = fp.x + Math.sin(yawRad) * Math.cos(pitchRad) * lookDist;
      const ty = fp.y + Math.sin(pitchRad) * lookDist;
      const tz = fp.z - Math.cos(yawRad) * Math.cos(pitchRad) * lookDist;

      controls.target.set(tx, ty, tz);
      controls.enabled = true;
      controls.update();
    }

    navModeRef.current = nextMode;
    setNavMode(nextMode);
  }, [experience.mode, walkCfg]);

  const flyToFp = useCallback(
    (target: CameraYawPitchState) => {
      walkTargetRef.current = null;
      if (destMarkerRef.current) destMarkerRef.current.visible = false;
      fpTweenRef.current = {
        active: true,
        target: {
          ...target,
          fov: target.fov ?? experience.initialFpCamera?.fov ?? 75,
        },
      };
    },
    [experience.initialFpCamera?.fov]
  );

  const flyToOrbit = useCallback(
    (
      position: [number, number, number],
      lookAt: [number, number, number],
      fov?: number
    ) => {
      orbitTweenRef.current = {
        active: true,
        pos: new THREE.Vector3(...position),
        lookAt: new THREE.Vector3(...lookAt),
        fov: fov ?? experience.initialOrbitCamera?.fov ?? 48,
      };
    },
    [experience.initialOrbitCamera?.fov]
  );

  const navigateToTarget = useCallback(
    (
      fpTarget?: CameraYawPitchState,
      orbitTarget?: {
        position: [number, number, number];
        lookAt: [number, number, number];
        fov?: number;
      },
      framing: 'zone' | 'closeup' | 'hotspot' = 'zone'
    ) => {
      const fpCap = framing === 'hotspot' ? 50 : framing === 'closeup' ? 62 : null;
      const orbitCap = framing === 'hotspot' ? 36 : framing === 'closeup' ? 40 : null;
      if (navModeRef.current === 'walk') {
        if (fpTarget) {
          flyToFp({
            ...fpTarget,
            fov: fpCap !== null ? Math.min(fpTarget.fov ?? 72, fpCap) : fpTarget.fov,
          });
        } else if (orbitTarget) {
          const dx = orbitTarget.lookAt[0] - orbitTarget.position[0];
          const dy = orbitTarget.lookAt[1] - orbitTarget.position[1];
          const dz = orbitTarget.lookAt[2] - orbitTarget.position[2];
          const { yaw, pitch } = yawPitchFromLookVector(dx, dy, dz);
          flyToFp({
            x: THREE.MathUtils.clamp(
              orbitTarget.position[0],
              walkCfg.minX,
              walkCfg.maxX
            ),
            y: walkCfg.eyeY,
            z: THREE.MathUtils.clamp(
              orbitTarget.position[2],
              walkCfg.minZ,
              walkCfg.maxZ
            ),
            yaw,
            pitch,
            fov:
              fpCap !== null
                ? Math.min(orbitTarget.fov ?? 68, fpCap)
                : orbitTarget.fov ?? 65,
          });
        }
      } else {
        if (orbitTarget) {
          flyToOrbit(
            orbitTarget.position,
            orbitTarget.lookAt,
            orbitCap !== null
              ? Math.min(orbitTarget.fov ?? 48, orbitCap)
              : orbitTarget.fov
          );
        } else if (fpTarget) {
          const yawRad = (fpTarget.yaw * Math.PI) / 180;
          const pitchRad = (fpTarget.pitch * Math.PI) / 180;
          const dist = framing === 'hotspot' ? 1.5 : framing === 'closeup' ? 1.85 : 2.2;
          flyToOrbit(
            [fpTarget.x, fpTarget.y, fpTarget.z],
            [
              fpTarget.x + Math.sin(yawRad) * Math.cos(pitchRad) * dist,
              fpTarget.y + Math.sin(pitchRad) * dist,
              fpTarget.z - Math.cos(yawRad) * Math.cos(pitchRad) * dist,
            ],
            framing === 'hotspot'
              ? Math.min(fpTarget.fov ?? 60, 46)
              : framing === 'closeup'
              ? Math.min(fpTarget.fov ?? 68, 56)
              : fpTarget.fov
          );
        }
      }
    },
    [flyToFp, flyToOrbit, walkCfg]
  );

  const handleZoneClick = useCallback(
    (zoneId: string) => {
      const z = experience.zones.find((item) => item.id === zoneId);
      if (!z) return;
      stopAutoTour();
      setActiveZoneId(z.id);
      setActiveHotspot(null);
      navigateToTarget(z.fpTarget, z.orbitTarget, 'zone');
    },
    [experience.zones, navigateToTarget, stopAutoTour]
  );

  const scheduleTourCardForHotspot = useCallback(
    (targetHs: HotspotDefinition) => {
      clearTourTimers();
      // Gracefully collapse any visible card immediately while camera glides to next viewpoint
      if (tourCardRef.current?.phase === 'enter') {
        const oldSeq = tourCardRef.current.seq;
        setTourCard((prev) =>
          prev && prev.seq === oldSeq ? { ...prev, phase: 'exit' } : prev
        );
        const clearOld = window.setTimeout(() => {
          setTourCard((prev) => (prev && prev.seq === oldSeq ? null : prev));
        }, 380);
        tourTimersRef.current.push(clearOld);
      } else {
        setTourCard(null);
      }

      if (!targetHs.callout) return;

      const enterTimer = window.setTimeout(() => {
        if (!autoTourRef.current) return;
        const seq = ++tourSeqRef.current;
        setTourCard({ hotspot: targetHs, phase: 'enter', seq });

        const exitTimer = window.setTimeout(() => {
          setTourCard((prev) =>
            prev && prev.seq === seq ? { ...prev, phase: 'exit' } : prev
          );
          const removeTimer = window.setTimeout(() => {
            setTourCard((prev) => (prev && prev.seq === seq ? null : prev));
          }, 420);
          tourTimersRef.current.push(removeTimer);
        }, 4330);
        tourTimersRef.current.push(exitTimer);
      }, 1050);

      tourTimersRef.current.push(enterTimer);
    },
    [clearTourTimers]
  );

  const advanceTourStep = useCallback(() => {
    if (tourHotspots.length === 0) return;
    const nextIdx =
      tourHotspotIdxRef.current >= 0
        ? (tourHotspotIdxRef.current + 1) % tourHotspots.length
        : 0;
    const nextHs = tourHotspots[nextIdx];
    if (!nextHs) return;
    tourHotspotIdxRef.current = nextIdx;

    const matchedZoneId = hotspotZoneIdMap.get(nextHs.id);
    if (matchedZoneId) {
      setActiveZoneId(matchedZoneId);
    }
    setActiveHotspot(null);
    // Use the exact camera viewpoint configured on the hotspot itself
    navigateToTarget(nextHs.fpTarget, nextHs.orbitTarget, 'zone');
    scheduleTourCardForHotspot(nextHs);
  }, [
    tourHotspots,
    hotspotZoneIdMap,
    navigateToTarget,
    scheduleTourCardForHotspot,
  ]);

  const toggleAutoTour = useCallback(() => {
    if (tourHotspots.length === 0) return;
    if (autoTourRef.current) {
      stopAutoTour();
      return;
    }
    autoTourRef.current = true;
    setAutoTour(true);
    advanceTourStep();
  }, [tourHotspots.length, stopAutoTour, advanceTourStep]);

  useEffect(() => {
    if (!autoTour || loadingModel || loadError || tourHotspots.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      advanceTourStep();
    }, 6000);
    return () => window.clearInterval(timer);
  }, [autoTour, loadingModel, loadError, tourHotspots.length, advanceTourStep]);

  const handleHotspotClick = useCallback(
    (hs: HotspotDefinition) => {
      if (hs.zoneId) {
        setActiveZoneId(hs.zoneId);
      }

      if (hs.callout) {
        const isClosing = activeHotspotRef.current?.id === hs.id;
        if (isClosing) {
          setActiveHotspot(null);
        } else {
          stopAutoTour();
          navigateToTarget(hs.fpTarget, hs.orbitTarget, 'hotspot');
          setActiveHotspot(hs);
        }
      } else {
        stopAutoTour();
        navigateToTarget(hs.fpTarget, hs.orbitTarget, 'zone');
        setActiveHotspot(null);
      }
    },
    [navigateToTarget, stopAutoTour]
  );

  const handleStepHotspot = useCallback(
    (delta: -1 | 1) => {
      if (activeGroupHotspots.length === 0) return;
      const baseIdx = activeCalloutIndex >= 0 ? activeCalloutIndex : 0;
      const nextIdx =
        (baseIdx + delta + activeGroupHotspots.length) %
        activeGroupHotspots.length;
      const target = activeGroupHotspots[nextIdx];
      if (!target) return;
      if (target.zoneId) {
        setActiveZoneId(target.zoneId);
      }
      stopAutoTour();
      navigateToTarget(target.fpTarget, target.orbitTarget, 'hotspot');
      setActiveHotspot(target);
    },
    [activeGroupHotspots, activeCalloutIndex, navigateToTarget, stopAutoTour]
  );

  // Main Three.js WebGL Setup & Render Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 720;

    const initLighting = getDefaultLighting(hasGlb);
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = initLighting.toneMode;
    renderer.toneMappingExposure = initLighting.exposure;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl && !hasGlb;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    canvas.style.cursor = navModeRef.current === 'walk' ? 'grab' : 'default';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090f1a);
    if (!hasGlb) {
      scene.fog = new THREE.FogExp2(0x090f1a, 0.017);
    }

    // Immediate studio reflection fallback (replaced by experience.envUrl if available)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    let envTex: THREE.Texture = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    scene.environment = envTex;
    let bgTex: THREE.Texture | null = null;

    // Neutral-balanced Showroom Lighting (preserves details on baked GLB textures)
    const ambientLight = new THREE.AmbientLight(
      0xffffff,
      initLighting.ambient * 0.65
    );
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(
      hasGlb ? 0xf8fafc : 0xdceeff,
      hasGlb ? 0x334155 : 0x111827,
      initLighting.ambient * 0.75
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      0xfffcf5,
      initLighting.keyLight
    );
    keyLight.position.set(14, 22, 16);
    if (!hasGlb && !isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -16;
      keyLight.shadow.camera.right = 16;
      keyLight.shadow.camera.top = 16;
      keyLight.shadow.camera.bottom = -16;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(
      hasGlb ? 0xf1f5f9 : 0x38a0ff,
      initLighting.fillLight
    );
    fillLight.position.set(-14, 10, -14);
    scene.add(fillLight);

    // 3D Floor Reticle (follows cursor on floor in Walk mode) & Destination Pulse Ring
    const r = walkCfg.reticleRadius;
    const floorReticle = new THREE.Group();
    floorReticle.rotation.x = -Math.PI / 2;
    floorReticle.visible = false;
    floorReticle.renderOrder = 6;

    const reticleOuterMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const reticleOuter = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.78, r, 40),
      reticleOuterMat
    );
    floorReticle.add(reticleOuter);

    const reticleInnerMat = new THREE.MeshBasicMaterial({
      color: 0x1478dc,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const reticleInner = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.24, r * 0.42, 28),
      reticleInnerMat
    );
    floorReticle.add(reticleInner);

    const reticleFillMat = new THREE.MeshBasicMaterial({
      color: 0x1478dc,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const reticleFill = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.78, 36),
      reticleFillMat
    );
    floorReticle.add(reticleFill);
    scene.add(floorReticle);
    floorReticleRef.current = floorReticle;

    const destMarkerMat = new THREE.MeshBasicMaterial({
      color: 0x38a0ff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const destMarker = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.55, r * 0.92, 40),
      destMarkerMat
    );
    destMarker.rotation.x = -Math.PI / 2;
    destMarker.visible = false;
    destMarker.renderOrder = 7;
    scene.add(destMarker);
    destMarkerRef.current = destMarker;

    const walkFloorPlane = new THREE.Plane(
      new THREE.Vector3(0, 1, 0),
      -walkCfg.floorY
    );

    // Camera & OrbitControls (always initialized; enabled only in Orbit mode)
    const startsInWalk = navModeRef.current === 'walk';
    const initFov = startsInWalk
      ? initialFp.fov ?? 85
      : experience.initialOrbitCamera?.fov ?? 48;

    const camera = new THREE.PerspectiveCamera(
      initFov,
      width / height,
      0.08,
      450
    );
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, canvas);
    controlsRef.current = controls;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle =
      experience.mode === 'orbit-glb' ? Math.PI * 0.85 : Math.PI * 0.485;
    controls.minPolarAngle = experience.mode === 'orbit-glb' ? 0.15 : 0.22;
    controls.minDistance = experience.initialOrbitCamera?.minDistance ?? 3.2;
    controls.maxDistance = experience.initialOrbitCamera?.maxDistance ?? 22;
    controls.autoRotateSpeed = 0.85;

    if (startsInWalk) {
      const fp = fpStateRef.current;
      camera.position.set(fp.x, fp.y, fp.z);
      const yawRad = (fp.yaw * Math.PI) / 180;
      const pitchRad = (fp.pitch * Math.PI) / 180;
      camera.lookAt(
        fp.x + Math.sin(yawRad) * Math.cos(pitchRad),
        fp.y + Math.sin(pitchRad),
        fp.z - Math.cos(yawRad) * Math.cos(pitchRad)
      );
      controls.enabled = false;
    } else {
      const orb = experience.initialOrbitCamera!;
      camera.position.set(...orb.position);
      controls.target.set(...orb.lookAt);
      controls.enabled = true;
      controls.update();
    }

    const cancelOrbitTween = () => {
      orbitTweenRef.current.active = false;
      stopAutoTour();
    };
    controls.addEventListener('start', cancelOrbitTween);

    // Helper: raycast cursor against showroom floor plane
    const raycastWalkableFloor = (clientX: number, clientY: number): boolean => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      _ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      _raycaster.setFromCamera(_ndc, camera);
      const hit = _raycaster.ray.intersectPlane(walkFloorPlane, _floorHit);
      if (!hit) return false;

      const dist = _floorHit.distanceTo(camera.position);
      const maxRange = experience.mode === 'orbit-glb' ? 95 : 26;
      if (dist < 0.45 || dist > maxRange) return false;

      return (
        _floorHit.x >= walkCfg.minX &&
        _floorHit.x <= walkCfg.maxX &&
        _floorHit.z >= walkCfg.minZ &&
        _floorHit.z <= walkCfg.maxZ
      );
    };

    // Walk look-around drag, floor reticle tracking, click-to-walk & wheel zoom
    let isDraggingFp = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastPointerPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastPointerPos = { x: e.clientX, y: e.clientY };
      if (navModeRef.current === 'walk' && e.button === 0) {
        isDraggingFp = true;
        fpTweenRef.current.active = false;
        floorReticle.visible = false;
        canvas.style.cursor = 'grabbing';
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (navModeRef.current !== 'walk') {
        floorReticle.visible = false;
        return;
      }

      if (isDraggingFp) {
        const dx = e.clientX - lastPointerPos.x;
        const dy = e.clientY - lastPointerPos.y;
        lastPointerPos = { x: e.clientX, y: e.clientY };

        if (Math.hypot(dx, dy) > 1.5) {
          stopAutoTour();
        }
        fpStateRef.current.yaw -= dx * 0.16;
        fpStateRef.current.pitch = THREE.MathUtils.clamp(
          fpStateRef.current.pitch + dy * 0.14,
          -75,
          75
        );
        floorReticle.visible = false;
      } else if (e.target === canvas) {
        if (raycastWalkableFloor(e.clientX, e.clientY)) {
          floorReticle.position.set(
            _floorHit.x,
            walkCfg.floorY + 0.015,
            _floorHit.z
          );
          floorReticle.visible = true;
          canvas.style.cursor = 'pointer';
        } else {
          floorReticle.visible = false;
          canvas.style.cursor = 'grab';
        }
      }
    };

    const onPointerLeave = () => {
      floorReticle.visible = false;
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasWalk = navModeRef.current === 'walk';
      if (isDraggingFp) {
        isDraggingFp = false;
        canvas.style.cursor = wasWalk ? 'grab' : 'default';
      }

      if (e.target === canvas) {
        const dist = Math.hypot(
          e.clientX - pointerDownPos.x,
          e.clientY - pointerDownPos.y
        );
        if (dist < 6) {
          if (activeHotspotRef.current) {
            setActiveHotspot(null);
          } else if (wasWalk && raycastWalkableFloor(e.clientX, e.clientY)) {
            stopAutoTour();
            fpTweenRef.current.active = false;
            walkTargetRef.current = { x: _floorHit.x, z: _floorHit.z };
            destMarker.position.set(
              _floorHit.x,
              walkCfg.floorY + 0.02,
              _floorHit.z
            );
            destMarker.visible = true;
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (navModeRef.current !== 'walk') return;
      e.preventDefault();
      stopAutoTour();
      fpTweenRef.current.active = false;
      const nextFov = THREE.MathUtils.clamp(
        (fpStateRef.current.fov ?? 85) + e.deltaY * 0.03,
        38,
        95
      );
      fpStateRef.current.fov = nextFov;
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    // Load real textures (envUrl / bgUrl) and GLB (single or chunked) OR procedural showroom
    let disposed = false;
    let animatedTargets: THREE.Object3D[] = [];
    let dracoLoader: DRACOLoader | null = null;
    const abortController = new AbortController();
    const textureLoader = new THREE.TextureLoader();

    if (experience.bgUrl) {
      textureLoader.load(experience.bgUrl, (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.mapping = THREE.EquirectangularReflectionMapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        scene.background = tex;
        bgTex = tex;
      });
    }

    if (experience.envUrl) {
      textureLoader.load(experience.envUrl, (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.mapping = THREE.EquirectangularReflectionMapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        const nextEnv = pmremGenerator.fromEquirectangular(tex).texture;
        tex.dispose();
        const oldEnv = envTex;
        envTex = nextEnv;
        scene.environment = nextEnv;
        oldEnv.dispose();
      });
    }

    const handleLoadedGltf = (gltf: { scene: THREE.Group }) => {
      if (disposed) return;
      const model = gltf.scene;
      model.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material) {
          const mats = Array.isArray(obj.material)
            ? obj.material
            : [obj.material];
          for (const m of mats) {
            if ('envMapIntensity' in m) {
              (m as THREE.MeshStandardMaterial).envMapIntensity =
                initLighting.envIntensity;
            }
          }
        }
      });
      scene.add(model);
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      setLoadProgress(100);
      setLoadingModel(false);
    };

    const handleGltfFailure = (err: unknown) => {
      if (disposed) return;
      if (err instanceof DOMException && err.name === 'AbortError') return;
      console.error('GLB load failed:', err);
      setLoadError('Failed to load the 3D scene model. Please check your connection and retry.');
      setLoadingModel(false);
    };

    if (experience.glbChunks && experience.glbChunks.length > 0) {
      dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath(import.meta.env.BASE_URL + '3dvista/draco/');
      dracoLoader.preload();

      const gltfLoader = new GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);

      const chunks = experience.glbChunks;
      const totalExpected = experience.glbTotalBytes ?? chunks.length * 8388608;
      const bytesPerChunk = new Array<number>(chunks.length).fill(0);

      (async () => {
        try {
          const partBuffers = await Promise.all(
            chunks.map(async (url, idx) => {
              const res = await fetch(url, { signal: abortController.signal });
              if (!res.ok) {
                throw new Error(`HTTP ${res.status} loading ${url}`);
              }
              if (!res.body) {
                const ab = await res.arrayBuffer();
                bytesPerChunk[idx] = ab.byteLength;
                const sum = bytesPerChunk.reduce((a, b) => a + b, 0);
                if (!disposed) {
                  setLoadProgress(
                    Math.min(96, Math.round((sum / totalExpected) * 96))
                  );
                }
                return new Uint8Array(ab);
              }
              const reader = res.body.getReader();
              const received: Uint8Array[] = [];
              let len = 0;
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value) {
                  received.push(value);
                  len += value.byteLength;
                  bytesPerChunk[idx] = len;
                  const sum = bytesPerChunk.reduce((a, b) => a + b, 0);
                  if (!disposed) {
                    setLoadProgress(
                      Math.min(96, Math.round((sum / totalExpected) * 96))
                    );
                  }
                }
              }
              const part = new Uint8Array(len);
              let pos = 0;
              for (const piece of received) {
                part.set(piece, pos);
                pos += piece.byteLength;
              }
              return part;
            })
          );

          if (disposed) return;
          setLoadProgress(98);

          const totalLen = partBuffers.reduce((acc, b) => acc + b.byteLength, 0);
          const merged = new Uint8Array(totalLen);
          let writeOffset = 0;
          for (const part of partBuffers) {
            merged.set(part, writeOffset);
            writeOffset += part.byteLength;
          }

          const baseUrl = chunks[0].slice(0, chunks[0].lastIndexOf('/') + 1);
          gltfLoader.parse(
            merged.buffer,
            baseUrl,
            handleLoadedGltf,
            handleGltfFailure
          );
        } catch (err) {
          handleGltfFailure(err);
        }
      })();
    } else if (experience.glbUrl) {
      dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath(import.meta.env.BASE_URL + '3dvista/draco/');
      dracoLoader.preload();

      const gltfLoader = new GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);

      gltfLoader.load(
        experience.glbUrl,
        handleLoadedGltf,
        (xhr) => {
          if (disposed) return;
          if (xhr.lengthComputable && xhr.total > 0) {
            setLoadProgress(
              Math.min(99, Math.round((xhr.loaded / xhr.total) * 100))
            );
          }
        },
        handleGltfFailure
      );
    } else {
      import('../three/showroomScenes').then(({ populateShowroomScene }) => {
        if (disposed) return;
        const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
        animatedTargets = populateShowroomScene(
          scene,
          experience,
          maxAnisotropy
        );
        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }
      });
    }

    // Keyboard WASD / Arrow / Shift walk
    const keysPressed = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => keysPressed.add(e.code);
    const onKeyUp = (e: KeyboardEvent) => keysPressed.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // ResizeObserver
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Project 3D hotspots + floatingCard onto viewport
    const updateHotspotProjections = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      for (const hs of experience.hotspots) {
        const el = hotspotRefs.current[hs.id];
        if (!el) continue;

        _projVec.set(hs.position[0], hs.position[1], hs.position[2]);
        _projVec.project(camera);

        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const sx = ((_projVec.x + 1) / 2) * w;
        const sy = ((-_projVec.y + 1) / 2) * h;

        if (sx < -60 || sx > w + 60 || sy < -60 || sy > h + 60) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
      }

      // Anchor futuristic HUD info card beside active or auto-tour hotspot pin
      const popEl = popoverRef.current;
      const displayedHs = activeHotspotRef.current?.callout
        ? activeHotspotRef.current
        : tourCardRef.current?.hotspot ?? null;
      if (popEl) {
        if (!displayedHs?.callout) {
          popEl.style.opacity = '0';
          popEl.style.pointerEvents = 'none';
        } else {
          _projVec.set(
            displayedHs.position[0],
            displayedHs.position[1],
            displayedHs.position[2]
          );
          _projVec.project(camera);

          if (_projVec.z > 1 || _projVec.z < -1) {
            popEl.style.opacity = '0';
            popEl.style.pointerEvents = 'none';
          } else {
            const sx = ((_projVec.x + 1) / 2) * w;
            const sy = ((-_projVec.y + 1) / 2) * h;
            const popW = popEl.offsetWidth || 248;
            const popH = popEl.offsetHeight || 168;
            const margin = 12;
            const gap = 18;

            // Prefer right side of pin; flip to left if overflowing right edge
            let px = sx + gap;
            if (px + popW > w - margin) {
              px = sx - gap - popW;
            }
            px = THREE.MathUtils.clamp(
              px,
              margin,
              Math.max(margin, w - popW - margin)
            );

            // Vertically align gently with pin while clearing top header & bottom stepper
            let py = sy - Math.min(24, popH * 0.18);
            py = THREE.MathUtils.clamp(
              py,
              68,
              Math.max(68, h - popH - 60)
            );

            popEl.style.opacity = '1';
            popEl.style.pointerEvents = 'auto';
            popEl.style.transform = `translate3d(${px}px, ${py}px, 0)`;
          }
        }
      }

      if (experience.floatingCard && floatingCardRef.current) {
        const cardEl = floatingCardRef.current;
        const [fx, fy, fz] = experience.floatingCard.position;
        _projVec.set(fx, fy, fz);
        const worldDist = camera.position.distanceTo(_projVec);
        _projVec.project(camera);

        if (_projVec.z > 1 || _projVec.z < -1 || worldDist > 12) {
          cardEl.style.opacity = '0';
          cardEl.style.pointerEvents = 'none';
        } else {
          const sx = ((_projVec.x + 1) / 2) * w;
          const sy = ((-_projVec.y + 1) / 2) * h;
          if (sx < -120 || sx > w + 120 || sy < -120 || sy > h + 120) {
            cardEl.style.opacity = '0';
            cardEl.style.pointerEvents = 'none';
          } else {
            const scale = THREE.MathUtils.clamp(
              2.2 / Math.max(worldDist, 1.2),
              0.55,
              1.1
            );
            cardEl.style.opacity = '1';
            cardEl.style.pointerEvents = 'auto';
            cardEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%) scale(${scale})`;
          }
        }
      }
    };

    // Render loop (software WebGL safe pacing)
    let frameId = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      for (let i = 0; i < animatedTargets.length; i++) {
        animatedTargets[i].rotation.y += dt * (0.28 + (i % 2) * 0.12);
      }

      const vMove = virtualMoveRef.current;
      const moveForward =
        keysPressed.has('KeyW') || keysPressed.has('ArrowUp') || vMove.forward;
      const moveBack =
        keysPressed.has('KeyS') || keysPressed.has('ArrowDown') || vMove.back;
      const moveLeft =
        keysPressed.has('KeyA') || keysPressed.has('ArrowLeft') || vMove.left;
      const moveRight =
        keysPressed.has('KeyD') || keysPressed.has('ArrowRight') || vMove.right;
      const sprint =
        keysPressed.has('ShiftLeft') || keysPressed.has('ShiftRight');

      if (navModeRef.current === 'walk') {
        controls.enabled = false;
        const fp = fpStateRef.current;
        const vel = fpVelRef.current;

        let desiredVx = 0;
        let desiredVz = 0;

        if (moveForward || moveBack || moveLeft || moveRight) {
          stopAutoTour();
          fpTweenRef.current.active = false;
          walkTargetRef.current = null;
          destMarker.visible = false;

          const yawRad = (fp.yaw * Math.PI) / 180;
          const fx = Math.sin(yawRad);
          const fz = -Math.cos(yawRad);
          const rx = Math.cos(yawRad);
          const rz = Math.sin(yawRad);

          let dirX = 0;
          let dirZ = 0;
          if (moveForward) {
            dirX += fx;
            dirZ += fz;
          }
          if (moveBack) {
            dirX -= fx;
            dirZ -= fz;
          }
          if (moveRight) {
            dirX += rx;
            dirZ += rz;
          }
          if (moveLeft) {
            dirX -= rx;
            dirZ -= rz;
          }
          const dirLen = Math.hypot(dirX, dirZ);
          if (dirLen > 0) {
            const speed = walkCfg.speed * (sprint ? 1.55 : 1.0);
            desiredVx = (dirX / dirLen) * speed;
            desiredVz = (dirZ / dirLen) * speed;
          }
        } else if (walkTargetRef.current && !fpTweenRef.current.active) {
          const dx = walkTargetRef.current.x - fp.x;
          const dz = walkTargetRef.current.z - fp.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.14) {
            walkTargetRef.current = null;
            destMarker.visible = false;
          } else {
            const targetSpeed = THREE.MathUtils.clamp(
              dist * 2.6,
              0.55,
              walkCfg.speed * 1.15
            );
            desiredVx = (dx / dist) * targetSpeed;
            desiredVz = (dz / dist) * targetSpeed;

            // Animate destination floor ring pulse
            const pulse = 0.85 + Math.sin(now * 0.008) * 0.18;
            destMarker.scale.setScalar(pulse);
            destMarkerMat.opacity = 0.65 + Math.sin(now * 0.008) * 0.25;
          }
        }

        // Smooth velocity inertia & boundary-clamped showroom walking
        vel.vx = THREE.MathUtils.damp(vel.vx, desiredVx, 9.5, dt);
        vel.vz = THREE.MathUtils.damp(vel.vz, desiredVz, 9.5, dt);

        if (Math.abs(vel.vx) > 0.002 || Math.abs(vel.vz) > 0.002) {
          fp.x = THREE.MathUtils.clamp(
            fp.x + vel.vx * dt,
            walkCfg.minX,
            walkCfg.maxX
          );
          fp.z = THREE.MathUtils.clamp(
            fp.z + vel.vz * dt,
            walkCfg.minZ,
            walkCfg.maxZ
          );
        }

        // Subtle natural footstep head-bob when actively walking
        const speedMag = Math.hypot(vel.vx, vel.vz);
        if (!isSoftwareGl && speedMag > 0.15 && !fpTweenRef.current.active) {
          const freq = 6.5 + (speedMag / walkCfg.speed) * 2.4;
          vel.bobPhase += dt * freq;
          const maxBob = walkCfg.reticleRadius * 0.068;
          const targetBob =
            Math.sin(vel.bobPhase) *
            maxBob *
            Math.min(1, speedMag / walkCfg.speed);
          vel.bobOffset = THREE.MathUtils.damp(vel.bobOffset, targetBob, 14, dt);
        } else {
          vel.bobOffset = THREE.MathUtils.damp(vel.bobOffset, 0, 10, dt);
        }

        if (fpTweenRef.current.active) {
          const tgt = fpTweenRef.current.target;
          const lambda = autoTourRef.current ? 2.8 : 4.8;
          fp.x = THREE.MathUtils.damp(fp.x, tgt.x, lambda, dt);
          fp.y = THREE.MathUtils.damp(fp.y, tgt.y, lambda, dt);
          fp.z = THREE.MathUtils.damp(fp.z, tgt.z, lambda, dt);

          const yawDiff = shortestAngleDiff(fp.yaw, tgt.yaw);
          fp.yaw = THREE.MathUtils.damp(fp.yaw, fp.yaw + yawDiff, lambda, dt);
          fp.pitch = THREE.MathUtils.damp(fp.pitch, tgt.pitch, lambda, dt);

          const targetFov = tgt.fov ?? 80;
          const curFov = fp.fov ?? 85;
          if (Math.abs(curFov - targetFov) > 0.05) {
            fp.fov = THREE.MathUtils.damp(curFov, targetFov, lambda, dt);
            camera.fov = fp.fov;
            camera.updateProjectionMatrix();
          }

          if (
            Math.hypot(fp.x - tgt.x, fp.y - tgt.y, fp.z - tgt.z) < 0.02 &&
            Math.abs(shortestAngleDiff(fp.yaw, tgt.yaw)) < 0.3 &&
            Math.abs(fp.pitch - tgt.pitch) < 0.3
          ) {
            fpTweenRef.current.active = false;
          }
        }

        camera.position.set(fp.x, fp.y + vel.bobOffset, fp.z);
        const yawRad = (fp.yaw * Math.PI) / 180;
        const pitchRad = (fp.pitch * Math.PI) / 180;
        camera.lookAt(
          fp.x + Math.sin(yawRad) * Math.cos(pitchRad),
          fp.y + vel.bobOffset + Math.sin(pitchRad),
          fp.z - Math.cos(yawRad) * Math.cos(pitchRad)
        );
      } else {
        controls.enabled = true;
        floorReticle.visible = false;
        destMarker.visible = false;

        if (moveForward || moveBack || moveLeft || moveRight) {
          stopAutoTour();
          orbitTweenRef.current.active = false;
          camera.getWorldDirection(_forward);
          _forward.y = 0;
          _forward.normalize();
          _right.crossVectors(_forward, _up).normalize();

          const moveSpeed = (experience.mode === 'orbit-glb' ? 14 : 5.5) * dt;
          const deltaMove = new THREE.Vector3();
          if (moveForward) deltaMove.addScaledVector(_forward, moveSpeed);
          if (moveBack) deltaMove.addScaledVector(_forward, -moveSpeed);
          if (moveRight) deltaMove.addScaledVector(_right, moveSpeed);
          if (moveLeft) deltaMove.addScaledVector(_right, -moveSpeed);

          camera.position.add(deltaMove);
          controls.target.add(deltaMove);
        }

        if (orbitTweenRef.current.active) {
          const lambda = autoTourRef.current ? 2.8 : 4.6;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            orbitTweenRef.current.pos.x,
            lambda,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            orbitTweenRef.current.pos.y,
            lambda,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            orbitTweenRef.current.pos.z,
            lambda,
            dt
          );

          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            orbitTweenRef.current.lookAt.x,
            lambda,
            dt
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            orbitTweenRef.current.lookAt.y,
            lambda,
            dt
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            orbitTweenRef.current.lookAt.z,
            lambda,
            dt
          );

          if (Math.abs(camera.fov - orbitTweenRef.current.fov) > 0.05) {
            camera.fov = THREE.MathUtils.damp(
              camera.fov,
              orbitTweenRef.current.fov,
              lambda,
              dt
            );
            camera.updateProjectionMatrix();
          }

          if (
            camera.position.distanceTo(orbitTweenRef.current.pos) < 0.06 &&
            controls.target.distanceTo(orbitTweenRef.current.lookAt) < 0.06
          ) {
            orbitTweenRef.current.active = false;
          }
        }

        controls.autoRotate = false;
        controls.update();
      }

      renderer.render(scene, camera);
      updateHotspotProjections();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      abortController.abort();
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      controls.removeEventListener('start', cancelOrbitTween);
      controls.dispose();
      cameraRef.current = null;
      controlsRef.current = null;
      floorReticleRef.current = null;
      destMarkerRef.current = null;
      dracoLoader?.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach(disposeMaterial);
          } else if (obj.material) {
            disposeMaterial(obj.material);
          }
        }
      });
      envTex.dispose();
      bgTex?.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [experience, hasGlb, initialFp, walkCfg, reloadKey, stopAutoTour]);

  const bindWalkPadButton = (dir: 'forward' | 'back' | 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      virtualMoveRef.current[dir] = true;
    },
    onPointerUp: () => {
      virtualMoveRef.current[dir] = false;
    },
    onPointerLeave: () => {
      virtualMoveRef.current[dir] = false;
    },
    onPointerCancel: () => {
      virtualMoveRef.current[dir] = false;
    },
  });

  // Compute CSS background position for 4x6 animated spritesheet
  const spriteCol = spriteFrame % 4;
  const spriteRow = Math.floor(spriteFrame / 4);
  const spriteBgPos = `${(spriteCol / 3) * 100}% ${(spriteRow / 5) * 100}%`;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          requestClose();
        }
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-3 md:p-5 cursor-pointer ${
        isClosing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={experience.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full h-full rounded-2xl md:rounded-[28px] bg-[#0c1118] ring-1 ring-[#7fc4ff]/18 shadow-[0_36px_100px_rgba(0,0,0,0.88),0_0_64px_-24px_rgba(20, 120, 220,0.32)] overflow-hidden cursor-default will-change-transform ${
          isClosing ? 'animate-modal-frame-out' : 'animate-modal-frame-in'
        }`}
      >
        {/* Dedicated Isolated Three.js Canvas Mount */}
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {/* Real GLB Loading Progress Overlay */}
        {loadingModel && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0c1118]/92 text-center p-6 pointer-events-none">
            <div className="relative px-10 py-8 rounded-2xl border border-white/10 bg-[#0d1522]/85 shadow-[0_24px_64px_rgba(0,0,0,0.65)] flex flex-col items-center">
              <span aria-hidden="true" className="absolute top-0 left-0 w-3.5 h-3.5 border-t border-l border-[#38a0ff]/75 rounded-tl-2xl" />
              <span aria-hidden="true" className="absolute top-0 right-0 w-3.5 h-3.5 border-t border-r border-[#38a0ff]/75 rounded-tr-2xl" />
              <span aria-hidden="true" className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b border-l border-[#38a0ff]/75 rounded-bl-2xl" />
              <span aria-hidden="true" className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b border-r border-[#38a0ff]/75 rounded-br-2xl" />

              <Loader2 className="w-7 h-7 text-[#38a0ff] animate-spin mb-3.5" />
              <p className="font-ui text-sm font-bold tracking-[0.14em] text-white uppercase">
                {experience.title}
              </p>
              <p className="text-xs text-slate-400 mt-1.5 mb-5">
                Initializing 3D showroom environment
              </p>
              <div className="relative w-56 h-[3px] bg-white/12 rounded-full overflow-hidden">
                <div
                  className="relative h-full rounded-full bg-gradient-to-r from-[#1478dc] via-[#38a0ff] to-[#7fc4ff] transition-all duration-200 overflow-hidden"
                  style={{ width: `${Math.max(8, loadProgress)}%` }}
                >
                  <span
                    aria-hidden="true"
                    className="animate-loading-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                  />
                </div>
              </div>
              <span className="text-[11px] font-ui font-semibold tracking-[0.1em] text-[#7fc4ff] tabular-nums mt-2.5">
                {loadProgress}%
              </span>
            </div>
          </div>
        )}

        {/* Load Error Overlay with Retry */}
        {loadError && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0c1118]/90 text-center p-6 pointer-events-auto">
            <p className="text-base font-bold text-white mb-2">
              {experience.title} Failed to Load
            </p>
            <p className="text-xs text-slate-300 mb-5">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setLoadError(null);
                setLoadProgress(0);
                setLoadingModel(true);
                setReloadKey((k) => k + 1);
              }}
              className="btn-showroom-primary px-4 py-2 rounded-lg text-xs font-bold tracking-wider uppercase"
            >
              Retry Loading Model
            </button>
          </div>
        )}

        {/* WebGL Context Lost Fallback */}
        {contextLost && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#090f1a] text-center p-6">
            <p className="text-lg font-bold text-white mb-2">
              3D Graphics Context Interrupted
            </p>
            <p className="text-sm text-slate-300">
              Reinitializing WebGL showroom renderer...
            </p>
          </div>
        )}

        {/* Top Header HUD (Solid/Translucent RGBA - no backdrop-blur over WebGL) */}
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 md:px-6 py-3.5 bg-[#0c1118]/84 border-b border-white/10 pointer-events-auto">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[12%] bottom-0 h-px bg-gradient-to-r from-transparent via-[#38a0ff]/42 to-transparent"
          />
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-[#1478dc]/22 border border-[#38a0ff]/45 text-[#7fc4ff] font-ui text-[10.5px] font-bold tracking-[0.12em] shrink-0">
              3D VIEW
            </span>
            <div className="flex items-baseline gap-2.5 truncate">
              <h2 className="font-ui text-sm md:text-base font-extrabold tracking-[0.06em] text-white uppercase truncate">
                {experience.title}
              </h2>
              <span className="hidden sm:inline text-xs text-slate-300/80 truncate">
                {experience.chineseTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden lg:inline-flex items-center gap-1.5 text-xs text-slate-300 mr-3">
              <Compass className="w-3.5 h-3.5 text-[#38a0ff]" />
              {navMode === 'walk'
                ? 'Click floor to move · Drag to look · WASD / Arrows to walk · Scroll to zoom'
                : 'Drag to orbit · Scroll to zoom · Switch to Walk to enter the showroom'}
            </span>
            <button
              type="button"
              onClick={requestClose}
              title="Close 3D showroom"
              aria-label="Close 3D showroom"
              className="btn-showroom-icon btn-showroom-icon-danger w-9 h-9 rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Virtual Showroom Walk Pad (unified rounded dark glass controls) */}
        {navMode === 'walk' &&
          !loadingModel &&
          !loadError &&
          !activeHotspot?.callout && (
          <div
            aria-label="Showroom movement controls"
            className="absolute bottom-24 left-4 md:bottom-20 md:left-6 z-20 flex flex-col items-center gap-1.5 pointer-events-auto select-none"
          >
            <div className="grid grid-cols-3 gap-1 p-1.5 rounded-2xl bg-[#0c1118]/84 border border-white/14 shadow-[0_14px_38px_rgba(0,0,0,0.62)]">
              <div />
              <button
                type="button"
                aria-label="Move forward"
                title="Forward (W / ↑)"
                {...bindWalkPadButton('forward')}
                className="btn-showroom-icon w-9 h-9 rounded-full"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Move left"
                title="Left (A / ←)"
                {...bindWalkPadButton('left')}
                className="btn-showroom-icon w-9 h-9 rounded-full"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="w-9 h-9 rounded-full bg-[#1478dc]/15 border border-[#38a0ff]/35 flex items-center justify-center text-[#38a0ff]">
                <Footprints className="w-4 h-4" />
              </div>
              <button
                type="button"
                aria-label="Move right"
                title="Right (D / →)"
                {...bindWalkPadButton('right')}
                className="btn-showroom-icon w-9 h-9 rounded-full"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Move backward"
                title="Back (S / ↓)"
                {...bindWalkPadButton('back')}
                className="btn-showroom-icon w-9 h-9 rounded-full"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <div />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#0c1118]/82 border border-white/12 text-[10px] font-ui text-slate-300/90 whitespace-nowrap">
              Click floor to move
            </span>
          </div>
        )}

        {/* Real-time Projected 3D Hotspots & Floating Card Layer */}
        <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
          {/* Floating 3D Product Card (e.g. 足球-懸浮卡01) */}
          {experience.floatingCard && (
            <a
              ref={floatingCardRef}
              href={experience.floatingCard.linkUrl}
              target="_blank"
              rel="noreferrer"
              style={{ opacity: 0 }}
              title={experience.floatingCard.label}
              className="absolute top-0 left-0 block rounded-2xl overflow-hidden border border-white/16 shadow-[0_18px_48px_rgba(0,0,0,0.78)] hover:border-[#38a0ff]/70 transition-colors cursor-pointer"
            >
              <img
                src={experience.floatingCard.imageUrl}
                alt={experience.floatingCard.label}
                className="w-36 md:w-44 h-auto object-cover block"
              />
            </a>
          )}

          {experience.hotspots.map((hs) => {
            const isSelected =
              activeHotspot?.id === hs.id ||
              (!activeHotspot?.callout &&
                tourCard?.phase === 'enter' &&
                tourCard.hotspot.id === hs.id);

            // Animated 24-frame 3DVista spritesheet for 'waypoint' and 'circle-arrow'
            if (hs.kind === 'waypoint' || hs.kind === 'circle-arrow') {
              return (
                <button
                  key={hs.id}
                  ref={(el) => {
                    hotspotRefs.current[hs.id] = el;
                  }}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleHotspotClick(hs);
                  }}
                  style={{ opacity: 0 }}
                  className="group absolute top-0 left-0 flex flex-col items-center gap-1 cursor-pointer focus-visible:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className="w-9 h-9 md:w-11 md:h-11 drop-shadow-[0_4px_12px_rgba(0,0,0,0.7)] group-hover:scale-110 transition-transform"
                    style={{
                      backgroundImage:
                        `url(${import.meta.env.BASE_URL}3dvista/media/res_AD118E76_B64A_F871_41E4_11AE2F9498A1_0.webp)`,
                      backgroundSize: '400% 600%',
                      backgroundPosition: spriteBgPos,
                      backgroundRepeat: 'no-repeat',
                    }}
                  />
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0c1118]/88 border border-white/18 text-white font-ui text-[10.5px] font-bold tracking-[0.04em] whitespace-nowrap shadow-[0_6px_18px_rgba(0,0,0,0.65)] group-hover:bg-[#1478dc] group-hover:border-white/75 transition-colors">
                    {hs.label}
                  </span>
                </button>
              );
            }

            // Sketchfab-style compact numbered pin for 'anchor' (產品說明錨點)
            const hsOrderIdx = calloutIndexMap.get(hs.id);
            const hasNumber = typeof hsOrderIdx === 'number';
            const displayNumber = hasNumber ? hsOrderIdx + 1 : null;

            return (
              <button
                key={hs.id}
                ref={(el) => {
                  hotspotRefs.current[hs.id] = el;
                }}
                type="button"
                aria-label={
                  displayNumber ? `${displayNumber}. ${hs.label}` : hs.label
                }
                aria-pressed={isSelected}
                onClick={(e) => {
                  e.stopPropagation();
                  handleHotspotClick(hs);
                }}
                style={{ opacity: 0 }}
                className="group absolute top-0 left-0 flex items-center justify-center min-w-[34px] min-h-[34px] cursor-pointer focus-visible:outline-none"
              >
                <span className="relative flex items-center justify-center">
                  {isSelected && (
                    <span className="absolute -inset-1 rounded-full border-[1.5px] border-[#38a0ff] animate-hotspot-ring pointer-events-none" />
                  )}
                  <span
                    className={`flex items-center justify-center w-[20px] h-[20px] md:w-[22px] md:h-[22px] rounded-full border-[1.5px] font-ui text-[10px] leading-none font-bold tabular-nums shadow-[0_3px_10px_rgba(0,0,0,0.72)] transition-all duration-180 ${
                      isSelected
                        ? 'bg-[#1478dc] border-white text-white scale-115 shadow-[0_0_16px_rgba(20, 120, 220,0.65)]'
                        : 'bg-[#0c1118]/88 border-white/85 text-white group-hover:bg-[#1478dc] group-hover:border-white group-hover:scale-115'
                    }`}
                  >
                    {displayNumber ?? '•'}
                  </span>
                </span>

                {/* Desktop hover tooltip only (zero clutter on mobile & idle views) */}
                <span
                  className={`hidden md:block pointer-events-none absolute left-1/2 -translate-x-1/2 -top-8 px-2.5 py-0.5 rounded-full text-[10.5px] font-ui font-semibold whitespace-nowrap border shadow-[0_8px_22px_rgba(0,0,0,0.7)] transition-opacity duration-150 ${
                    isSelected
                      ? 'opacity-0'
                      : 'opacity-0 group-hover:opacity-100 bg-[#0c1118]/92 border-white/18 text-white'
                  }`}
                >
                  {hs.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Futuristic HUD Info Card Anchored Beside Active or Touring Hotspot */}
        {(() => {
          const isManual = Boolean(activeHotspot?.callout);
          const hudHotspot = isManual
            ? activeHotspot
            : tourCard?.hotspot ?? null;
          if (!hudHotspot?.callout) return null;
          const isExiting = !isManual && tourCard?.phase === 'exit';
          const cardKey = isManual
            ? `manual-${hudHotspot.id}`
            : `tour-${tourCard?.seq ?? 0}-${tourCard?.phase ?? 'enter'}`;

          return (
            <div
              ref={popoverRef}
              role="dialog"
              aria-label={hudHotspot.callout.title}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                if (!isManual && hudHotspot) {
                  clearTourTimers();
                  setTourCard(null);
                  autoTourRef.current = false;
                  setAutoTour(false);
                  setActiveHotspot(hudHotspot);
                }
              }}
              style={{ opacity: 0, pointerEvents: 'none' }}
              className="absolute top-0 left-0 z-30 w-[238px] sm:w-[272px] will-change-transform"
            >
              <div
                key={cardKey}
                className={`relative overflow-hidden rounded-2xl bg-[#0c1118]/92 border border-[#38a0ff]/35 shadow-[0_18px_52px_rgba(0,0,0,0.82),0_0_24px_rgba(20, 120, 220,0.18)] p-3.5 text-left ${
                  isExiting ? 'animate-hud-exit' : 'animate-hud-enter'
                } ${!isManual ? 'cursor-pointer' : ''}`}
              >
                {/* Tech corner brackets */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[#38a0ff]/85 rounded-tl-2xl"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[#38a0ff]/85 rounded-tr-2xl"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[#38a0ff]/85 rounded-bl-2xl"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[#38a0ff]/85 rounded-br-2xl"
                />

                {/* One-shot cyan laser scan sweep on materialization */}
                {!isExiting && (
                  <span
                    aria-hidden="true"
                    className="animate-hud-sweep pointer-events-none absolute inset-x-0 h-14 bg-gradient-to-b from-transparent via-[#38a0ff]/22 to-transparent"
                  />
                )}

                <div className="relative z-10 max-h-[min(48dvh,300px)] overflow-y-auto no-scrollbar">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 font-ui text-[9.5px] font-bold tracking-[0.14em] uppercase text-[#7fc4ff]">
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-[#38a0ff] shadow-[0_0_8px_#38a0ff] animate-hud-live-dot"
                      />
                      {hudHotspot.callout.code}
                    </span>
                    {!isManual && (
                      <span className="font-ui text-[9px] font-semibold tracking-[0.12em] uppercase text-slate-400">
                        Auto Tour
                      </span>
                    )}
                  </div>

                  <h3 className="text-[13px] font-bold text-white leading-snug pb-2 mb-2 border-b border-white/12">
                    {hudHotspot.callout.title}
                  </h3>
                  <p className="text-xs text-slate-200 leading-relaxed mb-2.5">
                    {hudHotspot.callout.description}
                  </p>
                  {hudHotspot.callout.specs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400 tabular-nums mb-2.5">
                      {hudHotspot.callout.specs.map((spec, idx) => (
                        <React.Fragment key={spec.label}>
                          {idx > 0 && <span aria-hidden="true">·</span>}
                          <span>
                            {spec.label}{' '}
                            <strong className="text-slate-100 font-semibold">
                              {spec.value}
                            </strong>
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                  <a
                    href={hudHotspot.callout.linkUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="group/link inline-flex items-center gap-1.5 text-xs font-medium text-[#38a0ff] hover:text-[#7fc4ff] hover:underline break-all transition-colors"
                  >
                    <span>{hudHotspot.callout.linkLabel}</span>
                    <ExternalLink className="w-3 h-3 shrink-0 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                  </a>
                </div>

                {/* Live dwell progress bar during auto-tour */}
                {!isManual && !isExiting && (
                  <div
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/10"
                  >
                    <div className="hud-progress-track h-full w-full bg-gradient-to-r from-[#1478dc] via-[#38a0ff] to-[#7fc4ff] shadow-[0_0_8px_#38a0ff]" />
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Slim Sketchfab-Exact Bottom Annotation Stepper Pill (<  Title  >) */}
        {activeHotspot?.callout && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-pop absolute bottom-4 left-1/2 -translate-x-1/2 z-30 h-10 px-2 rounded-full bg-[#0c1118]/90 border border-white/16 shadow-[0_12px_32px_rgba(0,0,0,0.7)] flex items-center gap-1.5 max-w-[min(86vw,320px)] pointer-events-auto"
          >
            {activeGroupHotspots.length > 1 && (
              <button
                type="button"
                aria-label="Previous hotspot"
                title="Previous hotspot"
                onClick={() => handleStepHotspot(-1)}
                className="w-6 h-6 rounded flex items-center justify-center text-slate-200 hover:bg-white/14 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            <span className="inline-flex items-center justify-center w-[18px] h-[18px] rounded-full bg-[#1478dc] text-white font-ui text-[10px] font-bold leading-none tabular-nums shrink-0">
              {activeCalloutIndex >= 0 ? activeCalloutIndex + 1 : '•'}
            </span>
            <span className="text-[11px] font-semibold text-white truncate px-0.5 min-w-0">
              {activeHotspot.callout.title}
            </span>
            {activeGroupHotspots.length > 1 && (
              <button
                type="button"
                aria-label="Next hotspot"
                title="Next hotspot"
                onClick={() => handleStepHotspot(1)}
                className="w-6 h-6 rounded flex items-center justify-center text-slate-200 hover:bg-white/14 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Collapsible Bottom Control Dock (smoothly collapses to zero height so nothing peeks out) */}
        <div
          className={`absolute bottom-0 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-all duration-300 ${
            activeHotspot?.callout
              ? 'opacity-0 translate-y-6 pointer-events-none'
              : 'pointer-events-auto'
          }`}
          style={{ maxWidth: 'min(920px, 94vw)' }}
        >
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            aria-expanded={!dockCollapsed}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-xl bg-[#0c1118]/88 border border-white/14 border-b-0 text-[11px] font-ui font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-[#38a0ff]" />
                <span>Expand Controls (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-[#38a0ff]" />
                <span>Hide Controls (H)</span>
              </>
            )}
          </button>

          <div
            aria-hidden={dockCollapsed}
            className={`w-full grid transition-[grid-template-rows,opacity,margin] duration-300 ease-out ${
              dockCollapsed
                ? 'grid-rows-[0fr] opacity-0 mb-0 pointer-events-none'
                : 'grid-rows-[1fr] opacity-100 mb-4 pointer-events-auto'
            }`}
          >
            <div className={dockCollapsed ? 'overflow-hidden' : 'overflow-visible'}>
              <div className="relative w-full flex items-center justify-between gap-2 md:gap-3 px-3 md:px-4 py-2 rounded-2xl bg-[#0c1118]/90 border border-white/14 shadow-[0_20px_54px_rgba(0,0,0,0.78)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[10%] top-0 h-px bg-gradient-to-r from-transparent via-[#7fc4ff]/38 to-transparent"
                />
                {/* Group 1: Theme / Zone Navigation (matches main page underline nav style) */}
                <div
                  role="tablist"
                  aria-label="Showroom zones"
                  className="flex items-center gap-0.5 md:gap-1.5 overflow-x-auto no-scrollbar py-0.5"
                >
                  {experience.zones.map((zone) => {
                    const isCurrent = activeZoneId === zone.id;
                    return (
                      <button
                        key={zone.id}
                        role="tab"
                        aria-selected={isCurrent}
                        tabIndex={dockCollapsed ? -1 : 0}
                        type="button"
                        onClick={() => handleZoneClick(zone.id)}
                        className={`btn-showroom-nav font-ui text-[11px] md:text-xs font-bold tracking-[0.07em] uppercase whitespace-nowrap shrink-0 px-2.5 py-1.5 ${
                          isCurrent ? 'is-open' : ''
                        }`}
                      >
                        {zone.shortLabel}
                      </button>
                    );
                  })}
                </div>

                {/* Crisp divider clearly separating Theme Tabs from Viewer Controls */}
                <span aria-hidden="true" className="h-5 w-px bg-white/16 shrink-0" />

                {/* Group 2: Viewer Mode Controls (matches main page glass button style) */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    tabIndex={dockCollapsed ? -1 : 0}
                    onClick={toggleNavMode}
                    aria-pressed={navMode === 'walk'}
                    title={navMode === 'walk' ? 'Switch to Orbit view' : 'Switch to Walk mode'}
                    className={`btn-showroom-icon h-9 px-3 rounded-full gap-1.5 text-[11px] font-ui font-semibold whitespace-nowrap ${
                      navMode === 'walk' ? 'is-active' : ''
                    }`}
                  >
                    {navMode === 'walk' ? (
                      <>
                        <Footprints className="w-3.5 h-3.5 shrink-0" />
                        <span className="hidden sm:inline">Walk</span>
                      </>
                    ) : (
                      <>
                        <Compass className="w-3.5 h-3.5 shrink-0" />
                        <span className="hidden sm:inline">Orbit</span>
                      </>
                    )}
                  </button>

                  {tourHotspots.length > 1 && (
                    <button
                      type="button"
                      tabIndex={dockCollapsed ? -1 : 0}
                      onClick={toggleAutoTour}
                      aria-pressed={autoTour}
                      aria-label={autoTour ? 'Pause hotspot tour' : 'Start hotspot tour'}
                      title={autoTour ? 'Pause hotspot tour' : 'Auto-tour hotspots'}
                      className={`btn-showroom-icon h-9 px-3 rounded-full gap-1.5 text-[11px] font-ui font-semibold whitespace-nowrap shrink-0 ${
                        autoTour ? 'is-active' : ''
                      }`}
                    >
                      {autoTour ? (
                        <>
                          <Pause className="w-3.5 h-3.5 shrink-0 text-[#7fc4ff]" />
                          <span className="hidden sm:inline">Tour</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 shrink-0" />
                          <span className="hidden sm:inline">Tour</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
