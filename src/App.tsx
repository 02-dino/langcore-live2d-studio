import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Eye,
  EyeOff,
  Lock,
  Maximize2,
  PictureInPicture2,
  RotateCcw,
  Sparkles,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  createDefaultParams,
  EXPRESSION_PRESETS,
  STUDIO_CHARACTERS,
  type FaceTrackingConfig,
  type ParamId,
  type ParamValues,
  type PhysicsConfig,
  type RenderOptions,
  type RigManifest,
  type StudioCharacter,
  type TrackingMode,
  type TrackingTelemetry,
  type VowelPreset,
} from './types/live2d';
import type {
  PetBridgeMessage,
  PetCommandAction,
  PetRuntimeStatus,
  PetSyncState,
} from './types/petBridge';
import {
  fetchPetStatus,
  PetBridgeSocket,
  requestClosePet,
  requestOpenPet,
  requestPetCommand,
  UNAVAILABLE_PET_STATUS,
} from './bridge/petBridgeClient';
import {
  closeMiniStageWindow,
  isDocumentPipSupported,
  openMiniStageWindow,
  shouldShowMiniStageButton,
  syncMiniStageTheme,
} from './bridge/miniStagePip';
import { Live2DPhysicsEngine } from './engine/physics';
import { Live2DWebGLRenderer } from './engine/webglRenderer';
import { AudioLipSyncAnalyzer, WebcamFaceTracker } from './engine/faceTracker';
import { getSpeechEngine, type MouthShape } from './engine/speech';
import { TopToolbar } from './components/TopToolbar';
import { TrackingDock } from './components/TrackingDock';
import { InspectorPanel } from './components/InspectorPanel';
import { MiniStagePipView } from './components/MiniStagePipView';
import { MobileStudioChrome, type MobileSheetId } from './components/MobileStudioChrome';
import { useI18n } from './i18n/translations';

const IDLE_TELEMETRY: TrackingTelemetry = {
  active: false,
  fps: 0,
  faceDetected: false,
  confidence: 0,
  headYaw: 0,
  headPitch: 0,
  headRoll: 0,
  jawOpen: 0,
  eyeBlinkL: 0,
  eyeBlinkR: 0,
};

const speechEngine = getSpeechEngine();
const speechMouth: MouthShape = { open: 0, form: 0.25, funnel: 0, pucker: 0 };
const petSpeechMouth: MouthShape = { open: 0, form: 0.25, funnel: 0, pucker: 0 };

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getIsMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 1024;
}

export function App() {
  const { t } = useI18n();
  const [activeCharacterId, setActiveCharacterId] = useState<StudioCharacter['id']>(
    STUDIO_CHARACTERS[0]?.id ?? 'langcore'
  );
  const [isMobile, setIsMobile] = useState<boolean>(getIsMobileViewport);
  const [mobileSheet, setMobileSheet] = useState<MobileSheetId>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [manifest, setManifest] = useState<RigManifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [trackingMode, setTrackingMode] = useState<TrackingMode>('cursor');
  const [activeExpressionId, setActiveExpressionId] = useState<string>('default');
  const [activeVowelId, setActiveVowelId] = useState<VowelPreset['id'] | null>('REST');
  const [renderOptions, setRenderOptions] = useState<RenderOptions>(() => ({
    showMeshWireframe: false,
    showPivots: false,
    showBounds: false,
    backgroundStyle: 'studio',
    zoom: getIsMobileViewport() ? 1.18 : 0.88,
    panX: 0,
    panY: getIsMobileViewport() ? -0.02 : -0.06,
  }));

  const [physicsConfig, setPhysicsConfig] = useState<PhysicsConfig>({
    enabled: true,
    hairStiffness: 1.0,
    hairDamping: 0.72,
    eyeJellyIntensity: 1.15,
    clothIntensity: 1.15,
    earBounce: 1.1,
    breathEnabled: true,
    breathSpeed: 1.0,
    breathAmp: 1.0,
    autoBlink: true,
    blinkInterval: 3.4,
    ledPulse: true,
  });

  const [trackingConfig, setTrackingConfig] = useState<FaceTrackingConfig>({
    mode: 'cursor',
    mirror: true,
    privacyMode: false,
    smoothing: 0.35,
    headSensitivity: 1.15,
    eyeSensitivity: 1.15,
    mouthSensitivity: 1.15,
    showLandmarks: true,
    audioLipSync: false,
  });

  const [partStates, setPartStates] = useState<Record<string, { visible: boolean; opacity: number }>>({});
  const [uiParams, setUiParams] = useState<ParamValues>(() => createDefaultParams());
  const [renderFps, setRenderFps] = useState(60);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [audioActive, setAudioActive] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [telemetry, setTelemetry] = useState<TrackingTelemetry>(IDLE_TELEMETRY);
  const [petStatus, setPetStatus] = useState<PetRuntimeStatus>(UNAVAILABLE_PET_STATUS);
  const [petBridgeChecked, setPetBridgeChecked] = useState(false);
  const [petBusy, setPetBusy] = useState(false);
  const [pipSupported] = useState<boolean>(() => isDocumentPipSupported());
  const [pipWindow, setPipWindow] = useState<Window | null>(null);
  const [miniStageBusy, setMiniStageBusy] = useState(false);

  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pipWindowRef = useRef<Window | null>(null);
  pipWindowRef.current = pipWindow;
  const miniStageOpen = pipWindow !== null;
  const miniStageOpenRef = useRef(miniStageOpen);
  miniStageOpenRef.current = miniStageOpen;
  const miniStageRenderRef = useRef<((params: ParamValues) => void) | null>(null);
  const miniStageCleanupRef = useRef<(() => void) | null>(null);

  const rendererRef = useRef<Live2DWebGLRenderer | null>(null);
  const physicsRef = useRef<Live2DPhysicsEngine>(new Live2DPhysicsEngine());
  const trackerRef = useRef<WebcamFaceTracker>(new WebcamFaceTracker());
  const cameraStartRef = useRef<Promise<void> | null>(null);
  const audioRef = useRef<AudioLipSyncAnalyzer>(new AudioLipSyncAnalyzer());
  const petSocketRef = useRef<PetBridgeSocket | null>(null);

  const manualParamsRef = useRef<ParamValues>(createDefaultParams());
  const targetExprRef = useRef<Partial<ParamValues> | null>(null);
  const liveParamsRef = useRef<ParamValues>(createDefaultParams());
  const cursorTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cursorSmoothRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const touchGestureRef = useRef<{
    mode: 'none' | 'single' | 'pinch';
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    startDist: number;
    startZoom: number;
    lastTapTime: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    startDist: 1,
    startZoom: 1,
    lastTapTime: 0,
  });

  const sheetAutoOffsetRef = useRef({ panY: 0, zoomAdd: 0 });
  const mockTrackingRef = useRef<{
    enabled: boolean;
    params: Partial<ParamValues>;
    telemetry: TrackingTelemetry;
    landmarks: Array<{ x: number; y: number; z: number }>;
  } | null>(null);

  const isMobileRef = useRef(isMobile);
  isMobileRef.current = isMobile;
  const mobileSheetRef = useRef(mobileSheet);
  mobileSheetRef.current = mobileSheet;
  const trackingModeRef = useRef(trackingMode);
  trackingModeRef.current = trackingMode;
  const physicsConfigRef = useRef(physicsConfig);
  physicsConfigRef.current = physicsConfig;
  const trackingConfigRef = useRef(trackingConfig);
  trackingConfigRef.current = trackingConfig;
  const renderOptionsRef = useRef(renderOptions);
  renderOptionsRef.current = renderOptions;
  const activeCharacterIdRef = useRef(activeCharacterId);
  activeCharacterIdRef.current = activeCharacterId;
  const audioActiveRef = useRef(audioActive);
  audioActiveRef.current = audioActive;
  const petStatusRef = useRef(petStatus);
  petStatusRef.current = petStatus;
  const petOpenRef = useRef(petStatus.open);
  petOpenRef.current = petStatus.open;
  const suppressNextCharSyncRef = useRef(false);
  const prevPetOpenForSyncRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  const buildPetSyncState = useCallback(
    (overrides?: Partial<PetSyncState>): PetSyncState => ({
      characterId: activeCharacterId,
      characters: STUDIO_CHARACTERS.map((c) => ({
        id: c.id,
        name: t.charNames[c.id]?.name ?? c.name,
        rigUrl: c.rigUrl,
      })),
      trackingMode,
      activeExpressionId,
      trackingConfig,
      physicsConfig,
      partStates,
      manualParams: { ...manualParamsRef.current },
      ...overrides,
    }),
    [
      activeCharacterId,
      activeExpressionId,
      partStates,
      physicsConfig,
      t.charNames,
      trackingConfig,
      trackingMode,
    ]
  );

  // Probe local desktop pet bridge (kept alive across viewport resizes/half-screen snaps; inert on static deploys)
  useEffect(() => {
    let cancelled = false;

    void fetchPetStatus().then((status) => {
      if (cancelled || !status.available) return;
      setPetStatus(status);
      if (status.open) {
        const matched = STUDIO_CHARACTERS.find((c) => c.id === status.characterId);
        if (matched && matched.id !== activeCharacterIdRef.current) {
          suppressNextCharSyncRef.current = true;
          setActiveCharacterId(matched.id);
        }
        if (status.webcamActive) {
          setTrackingMode('webcam');
        }
      }

      const sock = new PetBridgeSocket('studio', (msg: PetBridgeMessage) => {
        if (msg.type === 'pet:status') {
          const prev = petStatusRef.current;
          setPetStatus(msg.status);
          if (prev.open && !msg.status.open) {
            setTelemetry(IDLE_TELEMETRY);
          } else if (msg.status.open && prev.webcamActive !== msg.status.webcamActive) {
            if (msg.status.webcamActive) {
              setTrackingMode('webcam');
            } else {
              setTelemetry(IDLE_TELEMETRY);
              if (trackingModeRef.current === 'webcam') {
                setTrackingMode('cursor');
              }
            }
          }
        } else if (msg.type === 'pet:character-changed') {
          const matched = STUDIO_CHARACTERS.find((c) => c.id === msg.characterId);
          if (matched && matched.id !== activeCharacterIdRef.current) {
            suppressNextCharSyncRef.current = true;
            setActiveCharacterId(matched.id);
          }
        } else if (msg.type === 'pet:telemetry') {
          if (petOpenRef.current) {
            setTelemetry(msg.telemetry);
          }
        }
      });
      petSocketRef.current = sock;
    }).finally(() => {
      if (!cancelled) {
        setPetBridgeChecked(true);
      }
    });

    return () => {
      cancelled = true;
      petSocketRef.current?.dispose();
      petSocketRef.current = null;
    };
  }, []);

  // Push discrete state changes to running desktop pet (skip the initial open edge so boot handoff & running pet aren't clobbered)
  useEffect(() => {
    const wasOpen = prevPetOpenForSyncRef.current;
    prevPetOpenForSyncRef.current = petStatus.open;
    if (!petStatus.open || !wasOpen || !petSocketRef.current) return;
    if (suppressNextCharSyncRef.current) {
      suppressNextCharSyncRef.current = false;
      return;
    }
    petSocketRef.current.send({
      type: 'state:sync',
      state: buildPetSyncState(),
    });
  }, [
    activeCharacterId,
    activeExpressionId,
    buildPetSyncState,
    partStates,
    petStatus.open,
    physicsConfig,
    trackingConfig,
    trackingMode,
  ]);

  // Background-safe 30Hz TTS speech mouth sync while desktop pet is running
  useEffect(() => {
    if (!petStatus.open) return;
    let lastTs = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min((now - lastTs) / 1000, 0.08);
      lastTs = now;
      if (speechEngine.sampleMouth(petSpeechMouth, dt)) {
        petSocketRef.current?.send({
          type: 'frame:params',
          frame: {
            source: 'speech',
            mouthOnly: true,
            params: {
              ParamMouthOpenY: petSpeechMouth.open,
              ParamMouthForm: petSpeechMouth.form,
              ParamMouthFunnel: petSpeechMouth.funnel,
              ParamMouthPucker: petSpeechMouth.pucker,
            },
            ts: Date.now(),
          },
        });
      }
    }, 33);
    return () => window.clearInterval(timer);
  }, [petStatus.open]);

  // Responsive breakpoint listener (switches cleanly between desktop >=1024px & mobile <1024px)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const onChange = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches);
      setRenderOptions((p) => ({
        ...p,
        zoom: e.matches ? 1.18 : 0.88,
        panX: 0,
        panY: e.matches ? -0.02 : -0.06,
      }));
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (pipWindow && !pipWindow.closed) {
      syncMiniStageTheme(pipWindow, theme, document.documentElement.lang);
    }
  }, [theme, pipWindow]);

  // Keep browser document.title (and open Mini Stage title/lang) synced with active character & locale
  useEffect(() => {
    document.title = t.charNames[activeCharacterId].studioTitle;
    if (pipWindow && !pipWindow.closed) {
      pipWindow.document.title = `${t.charNames[activeCharacterId].studioTitle} · ${t.miniStageMode}`;
      syncMiniStageTheme(pipWindow, theme, document.documentElement.lang);
    }
  }, [activeCharacterId, pipWindow, t, theme]);

  // Ensure open Mini Stage is cleanly closed if main tab reloads or unmounts
  useEffect(() => {
    const onBeforeUnload = () => {
      closeMiniStageWindow(pipWindowRef.current);
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      closeMiniStageWindow(pipWindowRef.current);
    };
  }, []);

  // Initialize persistent WebGL2 renderer once
  useEffect(() => {
    if (canvasRef.current && !rendererRef.current) {
      try {
        rendererRef.current = new Live2DWebGLRenderer(canvasRef.current);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      }
    }
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
      cameraStartRef.current = null;
      trackerRef.current.stop();
      audioRef.current.stop();
      speechEngine.stop();
    };
  }, []);

  // Load or hot-swap active Live2D character rig
  useEffect(() => {
    let cancelled = false;
    const activeChar = STUDIO_CHARACTERS.find((c) => c.id === activeCharacterId) ?? STUDIO_CHARACTERS[0];

    async function loadCharacter() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch(activeChar.rigUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: RigManifest = await res.json();
        if (cancelled) return;

        setManifest(data);
        const initialParts: Record<string, { visible: boolean; opacity: number }> = {};
        for (const p of data.parts) {
          initialParts[p.id] = { visible: p.visible, opacity: p.opacity };
        }
        setPartStates(initialParts);
        physicsRef.current.reset();

        if (rendererRef.current) {
          await rendererRef.current.loadRig(data);
        }
        if (!cancelled) {
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      }
    }
    void loadCharacter();
    return () => {
      cancelled = true;
    };
  }, [activeCharacterId]);

  useEffect(() => {
    rendererRef.current?.updatePartState(partStates);
  }, [partStates]);

  // Mouse pointer look-at on desktop (touch devices drive cursorTarget directly from canvas touch handlers)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -((e.clientY / window.innerHeight) * 2 - 1);
      cursorTargetRef.current = {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      };
    };
    window.addEventListener('pointermove', onPointerMove);
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  // Optional showcase demo bridge (inert unless explicitly invoked)
  useEffect(() => {
    const win = window as unknown as Record<string, unknown>;
    win.__studioDemo = {
      setMockTracking: (
        payload: {
          enabled: boolean;
          params?: Partial<ParamValues>;
          telemetry?: TrackingTelemetry;
          landmarks?: Array<{ x: number; y: number; z: number }>;
        } | null
      ) => {
        if (!payload || !payload.enabled) {
          mockTrackingRef.current = null;
          setTelemetry((prev) => ({ ...prev, active: false, faceDetected: false, fps: 0 }));
          return;
        }
        mockTrackingRef.current = {
          enabled: true,
          params: payload.params ?? {},
          telemetry: payload.telemetry ?? {
            active: true,
            fps: 30,
            faceDetected: true,
            confidence: 0.98,
            headYaw: 0,
            headPitch: 0,
            headRoll: 0,
            jawOpen: 0,
            eyeBlinkL: 0,
            eyeBlinkR: 0,
          },
          landmarks: payload.landmarks ?? [],
        };
        setTrackingMode('webcam');
        setTrackingConfig((c) => ({ ...c, privacyMode: true, showLandmarks: true }));
      },
      setRenderView: (zoom: number, panX = 0, panY = -0.06) => {
        setRenderOptions((p) => ({ ...p, zoom, panX, panY }));
      },
      setCursorTarget: (x: number, y: number) => {
        cursorTargetRef.current = { x, y };
      },
    };
    return () => {
      delete win.__studioDemo;
    };
  }, []);

  const drawLandmarksOverlay = useCallback(
    (landmarks: Array<{ x: number; y: number; z: number }>, privacyMode: boolean) => {
      const cv = overlayCanvasRef.current;
      if (!cv) return;
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (!landmarks.length) return;

      const drawContour = (indices: number[], color: string, lineWidth: number, closed = false) => {
        ctx.beginPath();
        let started = false;
        for (const idx of indices) {
          const lm = landmarks[idx];
          if (!lm) continue;
          const x = lm.x * cv.width;
          const y = lm.y * cv.height;
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        if (closed) ctx.closePath();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      };

      if (privacyMode) {
        const faceOval = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
        const leftEye = [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7];
        const rightEye = [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382];
        const leftBrow = [70, 63, 105, 66, 107];
        const rightBrow = [300, 293, 334, 296, 336];
        const outerLip = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
        const noseBridge = [168, 6, 197, 195, 5, 4, 1];

        drawContour(faceOval, 'rgba(95, 211, 243, 0.45)', 1.2, true);
        drawContour(leftBrow, 'rgba(118, 204, 248, 0.85)', 1.5, false);
        drawContour(rightBrow, 'rgba(118, 204, 248, 0.85)', 1.5, false);
        drawContour(leftEye, 'rgba(110, 242, 76, 0.92)', 1.4, true);
        drawContour(rightEye, 'rgba(110, 242, 76, 0.92)', 1.4, true);
        drawContour(outerLip, 'rgba(95, 211, 243, 0.9)', 1.4, true);
        drawContour(noseBridge, 'rgba(95, 211, 243, 0.55)', 1.1, false);
      }

      ctx.fillStyle = privacyMode ? 'rgba(95, 211, 243, 0.5)' : 'rgba(95, 211, 243, 0.78)';
      const step = privacyMode ? 4 : 3;
      for (let i = 0; i < landmarks.length; i += step) {
        const lm = landmarks[i];
        ctx.beginPath();
        ctx.arc(lm.x * cv.width, lm.y * cv.height, privacyMode ? 1.1 : 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6EF24C';
      const keyIndices = [33, 133, 159, 145, 362, 263, 386, 374, 13, 14, 61, 291, 1, 468, 473];
      for (const idx of keyIndices) {
        const lm = landmarks[idx];
        if (!lm) continue;
        ctx.beginPath();
        ctx.arc(lm.x * cv.width, lm.y * cv.height, privacyMode ? 2.4 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    []
  );

  useEffect(() => {
    const activeWin = pipWindow && !pipWindow.closed ? pipWindow : window;
    let rafId = 0;
    let lastTime = activeWin.performance.now();
    let uiSyncAccum = 0;
    let lastDetectedState = false;
    let fpsFrames = 0;
    let fpsTimer = activeWin.performance.now();

    const frame = (now: number) => {
      rafId = activeWin.requestAnimationFrame(frame);
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      fpsFrames++;
      if (now - fpsTimer >= 600) {
        setRenderFps(Math.round((fpsFrames * 1000) / (now - fpsTimer)));
        fpsFrames = 0;
        fpsTimer = now;
      }

      if (targetExprRef.current) {
        const alpha = 1 - Math.exp(-11 * dt);
        let maxDiff = 0;
        for (const [k, targetVal] of Object.entries(targetExprRef.current)) {
          const id = k as ParamId;
          const cur = manualParamsRef.current[id];
          const next = lerp(cur, targetVal as number, alpha);
          manualParamsRef.current[id] = next;
          maxDiff = Math.max(maxDiff, Math.abs(next - (targetVal as number)));
        }
        if (maxDiff < 0.004) {
          for (const [k, targetVal] of Object.entries(targetExprRef.current)) {
            manualParamsRef.current[k as ParamId] = targetVal as number;
          }
          targetExprRef.current = null;
        }
      }

      const mode = trackingModeRef.current;
      const working: ParamValues = { ...manualParamsRef.current };
      let allowAutoBlink = true;

      if (mode === 'cursor') {
        const cAlpha = 1 - Math.exp(-8.5 * dt);
        cursorSmoothRef.current.x = lerp(cursorSmoothRef.current.x, cursorTargetRef.current.x, cAlpha);
        cursorSmoothRef.current.y = lerp(cursorSmoothRef.current.y, cursorTargetRef.current.y, cAlpha);
        const cx = cursorSmoothRef.current.x;
        const cy = cursorSmoothRef.current.y;

        working.ParamAngleX = cx * 24;
        working.ParamAngleY = cy * 18;
        working.ParamAngleZ = cx * -7.5;
        working.ParamBodyAngleX = cx * 9.5;
        working.ParamBodyAngleY = cy * 4.5;
        working.ParamBodyAngleZ = cx * -5.5;
        working.ParamEyeBallX = cx * 0.88;
        working.ParamEyeBallY = cy * 0.75;
        working.ParamArmL = -cx * 0.14 + cy * 0.08;
        working.ParamArmR = cx * 0.14 + cy * 0.08;
      } else if (mode === 'demo') {
        const t = now / 1000;
        working.ParamAngleX = Math.sin(t * 0.92) * 16 + Math.sin(t * 0.37) * 4;
        working.ParamAngleY = Math.sin(t * 1.2) * 8;
        working.ParamAngleZ = Math.cos(t * 0.78) * 7.5;
        working.ParamBodyAngleX = Math.sin(t * 0.92 - 0.35) * 7.5;
        working.ParamBodyAngleY = Math.sin(t * 1.2 - 0.4) * 3.5;
        working.ParamBodyAngleZ = Math.cos(t * 0.78 - 0.32) * 5.2;
        working.ParamArmL = Math.sin(t * 1.15) * 0.2;
        working.ParamArmR = Math.sin(t * 1.15 + 0.6) * 0.2;
        working.ParamEyeBallX = Math.sin(t * 1.35) * 0.7;
        working.ParamEyeBallY = Math.sin(t * 0.85) * 0.32;
        const talkGate = Math.max(0, Math.sin(t * 0.85));
        const syllable = Math.max(0, Math.sin(t * 5.2) * 0.5 + 0.5) * talkGate;
        working.ParamMouthOpenY = Math.max(working.ParamMouthOpenY, syllable * 0.68);
        working.ParamMouthFunnel = Math.max(working.ParamMouthFunnel, Math.max(0, Math.cos(t * 2.1)) * 0.4 * talkGate);
        working.ParamMouthForm = lerp(working.ParamMouthForm, 0.35 + Math.sin(t * 1.7) * 0.5, talkGate * 0.6);
      }

      let latestTelemetry: TrackingTelemetry | null = null;
      if (mode === 'webcam' && mockTrackingRef.current?.enabled) {
        const mock = mockTrackingRef.current;
        latestTelemetry = mock.telemetry;
        allowAutoBlink = false;
        Object.assign(working, mock.params);
        drawLandmarksOverlay(mock.landmarks, trackingConfigRef.current.privacyMode);
      } else if (mode === 'webcam' && trackerRef.current.isRunning()) {
        const { params: tracked, telemetry: tel } = trackerRef.current.step(
          trackingConfigRef.current,
          miniStageOpenRef.current ? { petEyeCompensation: true } : undefined
        );
        latestTelemetry = tel;
        if (tracked && tel.faceDetected) {
          allowAutoBlink = false;
          Object.assign(working, tracked);
        }
        drawLandmarksOverlay(
          trackerRef.current.getLandmarks(),
          trackingConfigRef.current.privacyMode
        );
      }

      if (audioActiveRef.current) {
        const lip = audioRef.current.getMouthOpen();
        if (lip > 0.03) {
          working.ParamMouthOpenY = Math.max(working.ParamMouthOpenY, lip);
        }
      }

      const isPetOpen = petOpenRef.current;

      // 语音朗读时嘴部完全由语音时间轴驱动（优先级高于面捕/音捕/手动）
      if (!isPetOpen && speechEngine.sampleMouth(speechMouth, dt)) {
        working.ParamMouthOpenY = speechMouth.open;
        working.ParamMouthForm = speechMouth.form;
        working.ParamMouthFunnel = speechMouth.funnel;
        working.ParamMouthPucker = speechMouth.pucker;
      }

      if (isPetOpen) {
        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.08) {
          uiSyncAccum = 0;
          setUiParams({ ...manualParamsRef.current });
        }
        return;
      }

      const finalParams = physicsRef.current.update(
        dt,
        working,
        physicsConfigRef.current,
        allowAutoBlink
      );
      liveParamsRef.current = finalParams;

      // Smart mobile auto-framing: gently lifts character above open bottom sheet while keeping cat ears clear of top bar
      const sheetOpen = isMobileRef.current && mobileSheetRef.current !== null;
      const targetPanYOffset = sheetOpen
        ? mobileSheetRef.current === 'expr' || mobileSheetRef.current === 'params'
          ? 0.1
          : 0.08
        : 0;
      const targetZoomAdd = 0;
      const camAlpha = 1 - Math.exp(-9 * dt);
      sheetAutoOffsetRef.current.panY = lerp(sheetAutoOffsetRef.current.panY, targetPanYOffset, camAlpha);
      sheetAutoOffsetRef.current.zoomAdd = lerp(sheetAutoOffsetRef.current.zoomAdd, targetZoomAdd, camAlpha);

      const baseOpts = renderOptionsRef.current;
      const effectiveOpts: RenderOptions = sheetOpen || Math.abs(sheetAutoOffsetRef.current.panY) > 0.002
        ? {
            ...baseOpts,
            zoom: baseOpts.zoom + sheetAutoOffsetRef.current.zoomAdd,
            panY: baseOpts.panY + sheetAutoOffsetRef.current.panY,
          }
        : baseOpts;

      if (miniStageOpenRef.current) {
        miniStageRenderRef.current?.(finalParams);
      } else {
        rendererRef.current?.render(finalParams, effectiveOpts);
      }

      uiSyncAccum += dt;
      const detectedChanged =
        latestTelemetry !== null && latestTelemetry.faceDetected !== lastDetectedState;
      if (uiSyncAccum >= 0.066 || detectedChanged) {
        if (uiSyncAccum >= 0.066) {
          uiSyncAccum = 0;
          setUiParams({ ...finalParams });
        }
        if (latestTelemetry) {
          lastDetectedState = latestTelemetry.faceDetected;
          setTelemetry(latestTelemetry);
        }
      }
    };

    rafId = activeWin.requestAnimationFrame(frame);
    return () => {
      try {
        activeWin.cancelAnimationFrame(rafId);
      } catch {
        // Ignore if PiP window was already torn down
      }
    };
  }, [drawLandmarksOverlay, pipWindow]);

  const clearCamera = useCallback(() => {
    cameraStartRef.current = null;
    trackerRef.current.stop();
    setCameraStarting(false);
  }, []);

  const showCameraError = useCallback((err: unknown) => {
    const error = err instanceof Error ? err.message : t.toastCameraFailed;
    setTelemetry({ ...IDLE_TELEMETRY, error });
    showToast(t.toastCameraFailed);
  }, [showToast, t.toastCameraFailed]);

  useEffect(() => {
    const video = miniStageOpen ? (pipVideoRef.current ?? videoRef.current) : videoRef.current;
    const tracker = trackerRef.current;
    if (!video || (!tracker.isRunning() && !cameraStartRef.current)) return;
    void tracker.attachVideo(video).catch((err: unknown) => {
      const currentTarget = miniStageOpenRef.current
        ? (pipVideoRef.current ?? videoRef.current)
        : videoRef.current;
      if (currentTarget !== video) return;
      clearCamera();
      showCameraError(err);
    });
  }, [isMobile, miniStageOpen, clearCamera, showCameraError]);

  const startWebcam = useCallback(async () => {
    const video = miniStageOpenRef.current
      ? (pipVideoRef.current ?? videoRef.current)
      : videoRef.current;
    if (!video || cameraStartRef.current) return;
    const tracker = trackerRef.current;
    const start = tracker.start(video, t.cameraUnsupported);
    cameraStartRef.current = start;
    setCameraStarting(true);
    setTelemetry((prev) => ({ ...prev, error: undefined }));
    try {
      await start;
      if (cameraStartRef.current !== start || !tracker.isRunning()) return;
      setTrackingMode('webcam');
      setTelemetry((prev) => ({ ...prev, active: true, error: undefined }));
      showToast(t.toastTrackingOn);
    } catch (err) {
      if (cameraStartRef.current === start) showCameraError(err);
    } finally {
      if (cameraStartRef.current === start) {
        cameraStartRef.current = null;
        setCameraStarting(false);
      }
    }
  }, [showCameraError, showToast, t.cameraUnsupported, t.toastTrackingOn]);

  const stopWebcam = useCallback((nextMode: TrackingMode = 'cursor') => {
    clearCamera();
    setTelemetry(IDLE_TELEMETRY);
    setTrackingMode(nextMode);
    showToast(t.toastTrackingOff);
  }, [clearCamera, showToast, t.toastTrackingOff]);

  const handleToggleCamera = useCallback(() => {
    if (petOpenRef.current) {
      const nextStop = petStatusRef.current.webcamActive;
      petSocketRef.current?.send({
        type: 'tracking:command',
        action: nextStop ? 'stop-webcam' : 'start-webcam',
      });
      if (!nextStop) {
        setTrackingMode('webcam');
      } else if (trackingModeRef.current === 'webcam') {
        setTrackingMode('cursor');
      }
      return;
    }
    if (trackerRef.current.isRunning()) {
      stopWebcam();
    } else {
      void startWebcam();
    }
  }, [startWebcam, stopWebcam]);

  const handleChangeMode = useCallback(
    (mode: TrackingMode) => {
      if (petOpenRef.current) {
        setTrackingMode(mode);
        if (mode === 'webcam' && !petStatusRef.current.webcamActive) {
          petSocketRef.current?.send({ type: 'tracking:command', action: 'start-webcam' });
        } else if (mode !== 'webcam' && petStatusRef.current.webcamActive) {
          petSocketRef.current?.send({ type: 'tracking:command', action: 'stop-webcam' });
        }
        return;
      }
      if (mode !== 'webcam' && (trackerRef.current.isRunning() || cameraStartRef.current)) {
        stopWebcam(mode);
        return;
      }
      setTrackingMode(mode);
      if (mode === 'webcam' && !trackerRef.current.isRunning()) {
        if (isMobileRef.current) {
          setMobileSheet('tracking');
        }
        void startWebcam();
      }
    },
    [startWebcam, stopWebcam]
  );

  const handleSelectExpression = useCallback((id: string) => {
    setActiveExpressionId(id);
    setActiveVowelId(null);
    const preset = EXPRESSION_PRESETS.find((e) => e.id === id);
    if (preset) {
      targetExprRef.current = { ...preset.params };
      if (petOpenRef.current) {
        for (const [k, v] of Object.entries(preset.params)) {
          if (typeof v === 'number') manualParamsRef.current[k as ParamId] = v;
        }
        petSocketRef.current?.send({
          type: 'state:sync',
          state: buildPetSyncState({
            activeExpressionId: id,
            manualParams: { ...manualParamsRef.current },
          }),
        });
      }
    }
  }, [buildPetSyncState]);

  const handleSelectVowel = useCallback((vowel: VowelPreset) => {
    setActiveVowelId(vowel.id);
    targetExprRef.current = { ...vowel.params };
    if (petOpenRef.current) {
      for (const [k, v] of Object.entries(vowel.params)) {
        if (typeof v === 'number') manualParamsRef.current[k as ParamId] = v;
      }
      petSocketRef.current?.send({
        type: 'state:sync',
        state: buildPetSyncState({
          manualParams: { ...manualParamsRef.current },
        }),
      });
    }
  }, [buildPetSyncState]);

  const handleChangeParam = useCallback((id: ParamId, value: number) => {
    targetExprRef.current = null;
    manualParamsRef.current[id] = value;
    setUiParams((prev) => ({ ...prev, [id]: value }));
    if (petOpenRef.current) {
      petSocketRef.current?.send({
        type: 'frame:params',
        frame: {
          source: 'manual',
          mouthOnly: false,
          params: { [id]: value },
          ts: Date.now(),
        },
      });
    }
    if (
      (trackingModeRef.current === 'cursor' || trackingModeRef.current === 'demo') &&
      (id.startsWith('ParamAngle') ||
        id.startsWith('ParamBody') ||
        id.startsWith('ParamEyeBall') ||
        id.startsWith('ParamArm'))
    ) {
      handleChangeMode('manual');
    }
  }, [handleChangeMode]);

  const handleResetParams = useCallback(() => {
    const def = createDefaultParams();
    manualParamsRef.current = def;
    targetExprRef.current = null;
    physicsRef.current.reset();
    setActiveExpressionId('default');
    setActiveVowelId('REST');
    setUiParams(def);
    if (petOpenRef.current) {
      petSocketRef.current?.send({
        type: 'state:sync',
        state: buildPetSyncState({
          activeExpressionId: 'default',
          manualParams: def,
        }),
      });
    }
    showToast(t.toastParamsReset);
  }, [buildPetSyncState, showToast, t.toastParamsReset]);

  const handleResetView = useCallback(() => {
    setRenderOptions((p) => ({
      ...p,
      zoom: isMobileRef.current ? 1.18 : 0.88,
      panX: 0,
      panY: isMobileRef.current ? -0.02 : -0.06,
    }));
  }, []);

  const handleToggleAudioLipSync = useCallback(async () => {
    if (petOpenRef.current) {
      const nextStop = petStatusRef.current.audioActive;
      petSocketRef.current?.send({
        type: 'tracking:command',
        action: nextStop ? 'stop-audio' : 'start-audio',
      });
      return;
    }
    if (audioActive) {
      audioRef.current.stop();
      setAudioActive(false);
      showToast(t.toastAudioOff);
    } else {
      try {
        await audioRef.current.start();
        setAudioActive(true);
        showToast(t.toastAudioOn);
      } catch {
        showToast(t.toastMicDenied);
      }
    }
  }, [audioActive, showToast, t.toastAudioOff, t.toastAudioOn, t.toastMicDenied]);

  const handleCalibrate = useCallback(() => {
    if (petOpenRef.current) {
      petSocketRef.current?.send({ type: 'tracking:command', action: 'calibrate' });
      showToast(t.toastCalibrated);
      return;
    }
    trackerRef.current.calibrateNeutral();
    showToast(t.toastCalibrated);
  }, [showToast, t.toastCalibrated]);

  const handleTogglePet = useCallback(async () => {
    if (petBusy || !petStatusRef.current.available) return;
    setPetBusy(true);
    try {
      if (petStatusRef.current.open) {
        const res = await requestClosePet();
        if (res.status) setPetStatus(res.status);
        setTelemetry(IDLE_TELEMETRY);
        showToast(t.toastPetClosed);
      } else {
        // Release browser camera & mic BEFORE handing off to Electron pet to prevent Windows capture conflicts
        const hadWebcam = trackerRef.current.isRunning() || Boolean(cameraStartRef.current);
        const hadAudio = audioActiveRef.current;
        if (hadWebcam) {
          clearCamera();
        }
        if (hadAudio) {
          audioRef.current.stop();
          setAudioActive(false);
        }
        const initialState = buildPetSyncState({
          webcamEnabled: hadWebcam,
          audioLipSyncEnabled: hadAudio,
        });
        const res = await requestOpenPet(initialState);
        if (res.ok && res.status) {
          setPetStatus(res.status);
          showToast(t.toastPetOpened);
        } else {
          if (hadWebcam) setTelemetry(IDLE_TELEMETRY);
          if (res.error?.includes('ELECTRON_NOT_INSTALLED')) {
            showToast(t.toastPetElectronMissing);
          } else {
            showToast(t.toastPetFailed);
          }
        }
      }
    } finally {
      setPetBusy(false);
    }
  }, [
    buildPetSyncState,
    clearCamera,
    petBusy,
    showToast,
    t.toastPetClosed,
    t.toastPetElectronMissing,
    t.toastPetFailed,
    t.toastPetOpened,
  ]);

  const handlePetCommand = useCallback(async (action: PetCommandAction) => {
    const res = await requestPetCommand(action);
    if (res.status) {
      setPetStatus(res.status);
    }
  }, []);

  const handleRecallMiniStage = useCallback(() => {
    if (miniStageCleanupRef.current) {
      miniStageCleanupRef.current();
    } else if (pipWindowRef.current) {
      closeMiniStageWindow(pipWindowRef.current);
      setPipWindow(null);
      showToast(t.toastMiniStageClosed);
    }
  }, [showToast, t.toastMiniStageClosed]);

  const handleToggleMiniStage = useCallback(async () => {
    if (miniStageBusy || petStatusRef.current.available) return;
    if (pipWindowRef.current) {
      handleRecallMiniStage();
      return;
    }
    if (!isDocumentPipSupported(window)) return;

    setMiniStageBusy(true);
    try {
      const win = await openMiniStageWindow({
        title: `${t.charNames[activeCharacterIdRef.current].studioTitle} · ${t.miniStageMode}`,
        theme,
        lang: document.documentElement.lang,
      });

      let cleaned = false;
      const finalizeClose = (notify: boolean) => {
        if (cleaned) return;
        cleaned = true;
        win.removeEventListener('pagehide', onPageHide);
        if (miniStageCleanupRef.current === closeAndNotify) {
          miniStageCleanupRef.current = null;
        }
        setPipWindow((cur) => (cur === win ? null : cur));
        if (notify) {
          showToast(t.toastMiniStageClosed);
        }
      };
      const onPageHide = () => finalizeClose(true);
      const closeAndNotify = () => {
        closeMiniStageWindow(win);
        finalizeClose(true);
      };

      win.addEventListener('pagehide', onPageHide);
      miniStageCleanupRef.current = closeAndNotify;
      setPipWindow(win);
      showToast(t.toastMiniStageOpened);
    } catch {
      showToast(t.toastMiniStageFailed);
    } finally {
      setMiniStageBusy(false);
    }
  }, [
    handleRecallMiniStage,
    miniStageBusy,
    showToast,
    t.charNames,
    t.miniStageMode,
    t.toastMiniStageClosed,
    t.toastMiniStageFailed,
    t.toastMiniStageOpened,
    theme,
  ]);

  const handleMiniStageLookAt = useCallback((nx: number, ny: number) => {
    cursorTargetRef.current = { x: nx, y: ny };
  }, []);

  const handleSnapshot = useCallback(() => {
    const dataUrl = rendererRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `langcore-live2d-${Date.now()}.png`;
    a.click();
    showToast(t.toastSnapshotSaved);
  }, [showToast, t.toastSnapshotSaved]);

  const handleExportRigJson = useCallback(() => {
    if (!manifest) return;
    const payload = {
      ...manifest,
      currentParams: liveParamsRef.current,
      physicsConfig,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'langcore-live2d-rig.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast(t.toastExported);
  }, [manifest, physicsConfig, showToast, t.toastExported]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.07 : 0.93;
      setRenderOptions((prev) => ({
        ...prev,
        zoom: Math.max(0.55, Math.min(2.6, prev.zoom * factor)),
      }));
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, []);

  // Desktop drag pan
  const handleStageMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    isDraggingRef.current = true;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: renderOptions.panX,
      panY: renderOptions.panY,
    };
  };

  const handleStageMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    const dx = ((e.clientX - dragStartRef.current.x) / window.innerWidth) * 2;
    const dy = -((e.clientY - dragStartRef.current.y) / window.innerHeight) * 2;
    setRenderOptions((prev) => ({
      ...prev,
      panX: Math.max(-0.8, Math.min(0.8, dragStartRef.current.panX + dx)),
      panY: Math.max(-0.8, Math.min(0.8, dragStartRef.current.panY + dy)),
    }));
  };

  const handleStageMouseUp = () => {
    isDraggingRef.current = false;
  };

  // Mobile native multi-touch gestures: 1-finger follow/pan, 2-finger pinch-zoom & pan, double-tap reset
  const handleStageTouchStart = (e: React.TouchEvent) => {
    const g = touchGestureRef.current;
    if (e.touches.length === 1) {
      const t = e.touches[0];
      const now = Date.now();
      if (now - g.lastTapTime < 280) {
        handleResetView();
        g.lastTapTime = 0;
        g.mode = 'none';
        return;
      }
      g.lastTapTime = now;
      g.mode = 'single';
      g.startX = t.clientX;
      g.startY = t.clientY;
      g.startPanX = renderOptionsRef.current.panX;
      g.startPanY = renderOptionsRef.current.panY;

      if (trackingModeRef.current === 'cursor') {
        const nx = (t.clientX / window.innerWidth) * 2 - 1;
        const ny = -((t.clientY / window.innerHeight) * 2 - 1);
        cursorTargetRef.current = {
          x: Math.max(-1, Math.min(1, nx)),
          y: Math.max(-1, Math.min(1, ny)),
        };
      }
    } else if (e.touches.length === 2) {
      const [t0, t1] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      g.mode = 'pinch';
      g.startDist = Math.max(10, dist);
      g.startZoom = renderOptionsRef.current.zoom;
      g.startX = (t0.clientX + t1.clientX) * 0.5;
      g.startY = (t0.clientY + t1.clientY) * 0.5;
      g.startPanX = renderOptionsRef.current.panX;
      g.startPanY = renderOptionsRef.current.panY;
    }
  };

  const handleStageTouchMove = (e: React.TouchEvent) => {
    const g = touchGestureRef.current;
    if (g.mode === 'single' && e.touches.length === 1) {
      const t = e.touches[0];
      if (trackingModeRef.current === 'cursor') {
        const nx = (t.clientX / window.innerWidth) * 2 - 1;
        const ny = -((t.clientY / window.innerHeight) * 2 - 1);
        cursorTargetRef.current = {
          x: Math.max(-1, Math.min(1, nx)),
          y: Math.max(-1, Math.min(1, ny)),
        };
      } else {
        const dx = ((t.clientX - g.startX) / window.innerWidth) * 2;
        const dy = -((t.clientY - g.startY) / window.innerHeight) * 2;
        setRenderOptions((prev) => ({
          ...prev,
          panX: Math.max(-0.85, Math.min(0.85, g.startPanX + dx)),
          panY: Math.max(-0.85, Math.min(0.85, g.startPanY + dy)),
        }));
      }
    } else if (g.mode === 'pinch' && e.touches.length === 2) {
      const [t0, t1] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      const midX = (t0.clientX + t1.clientX) * 0.5;
      const midY = (t0.clientY + t1.clientY) * 0.5;
      const nextZoom = Math.max(0.55, Math.min(2.6, g.startZoom * (dist / g.startDist)));
      const dx = ((midX - g.startX) / window.innerWidth) * 2;
      const dy = -((midY - g.startY) / window.innerHeight) * 2;
      setRenderOptions((prev) => ({
        ...prev,
        zoom: nextZoom,
        panX: Math.max(-0.85, Math.min(0.85, g.startPanX + dx)),
        panY: Math.max(-0.85, Math.min(0.85, g.startPanY + dy)),
      }));
    }
  };

  const handleStageTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length === 0) {
      touchGestureRef.current.mode = 'none';
    }
  };

  const stageBgClass =
    renderOptions.backgroundStyle === 'transparent'
      ? 'checker-backdrop'
      : renderOptions.backgroundStyle === 'studio'
        ? 'studio-stage-grid'
        : '';

  const stageBgStyle: React.CSSProperties =
    renderOptions.backgroundStyle === 'dark'
      ? { background: 'radial-gradient(circle at 50% 40%, #17223a 0%, #090d16 100%)' }
      : renderOptions.backgroundStyle === 'chroma'
        ? { background: '#00b140' }
        : {};

  const miniStageAvailable = shouldShowMiniStageButton({
    petBridgeAvailable: petStatus.available,
    petBridgeChecked,
    isMobile,
    pipSupported,
  });

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden select-none">
      {/* Desktop Chrome (>= 1024px) */}
      {!isMobile && (
        <>
          <TopToolbar
            activeCharacterId={activeCharacterId}
            onSelectCharacter={setActiveCharacterId}
            trackingMode={trackingMode}
            onChangeMode={handleChangeMode}
            renderOptions={renderOptions}
            onChangeRenderOptions={(patch) => setRenderOptions((p) => ({ ...p, ...patch }))}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            onSnapshot={handleSnapshot}
            faceDetected={telemetry.faceDetected}
            petBridgeAvailable={petStatus.available}
            petOpen={petStatus.open}
            petBusy={petBusy}
            onTogglePet={() => void handleTogglePet()}
            miniStageAvailable={miniStageAvailable}
            miniStageOpen={miniStageOpen}
            miniStageBusy={miniStageBusy}
            onToggleMiniStage={() => void handleToggleMiniStage()}
          />

          <TrackingDock
            activeExpressionId={activeExpressionId}
            onSelectExpression={handleSelectExpression}
            activeVowelId={activeVowelId}
            onSelectVowel={handleSelectVowel}
            trackingConfig={trackingConfig}
            onChangeTrackingConfig={(patch) => setTrackingConfig((c) => ({ ...c, ...patch }))}
            telemetry={telemetry}
            cameraStarting={cameraStarting}
            onToggleCamera={handleToggleCamera}
            onCalibrate={handleCalibrate}
            onToggleAudioLipSync={() => void handleToggleAudioLipSync()}
            audioActive={petStatus.open ? petStatus.audioActive : audioActive}
            videoRef={videoRef}
            overlayCanvasRef={overlayCanvasRef}
          />

          <InspectorPanel
            params={uiParams}
            onChangeParam={handleChangeParam}
            onResetParams={handleResetParams}
            manifest={manifest}
            partStates={partStates}
            onChangePartState={(id, patch) =>
              setPartStates((prev) => ({
                ...prev,
                [id]: { ...(prev[id] ?? { visible: true, opacity: 1 }), ...patch },
              }))
            }
            physicsConfig={physicsConfig}
            onChangePhysics={(patch) => setPhysicsConfig((p) => ({ ...p, ...patch }))}
            onExportRigJson={handleExportRigJson}
          />
        </>
      )}

      {/* Mobile & Compact Tablet Chrome (< 1024px) */}
      {isMobile && (
        <MobileStudioChrome
          activeCharacterId={activeCharacterId}
          onSelectCharacter={setActiveCharacterId}
          activeSheet={mobileSheet}
          onChangeSheet={setMobileSheet}
          trackingMode={trackingMode}
          onChangeMode={handleChangeMode}
          renderOptions={renderOptions}
          onChangeRenderOptions={(patch) => setRenderOptions((p) => ({ ...p, ...patch }))}
          onResetView={handleResetView}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          onSnapshot={handleSnapshot}
          renderFps={renderFps}
          activeExpressionId={activeExpressionId}
          onSelectExpression={handleSelectExpression}
          activeVowelId={activeVowelId}
          onSelectVowel={handleSelectVowel}
          trackingConfig={trackingConfig}
          onChangeTrackingConfig={(patch) => setTrackingConfig((c) => ({ ...c, ...patch }))}
          telemetry={telemetry}
          cameraStarting={cameraStarting}
          onToggleCamera={handleToggleCamera}
          onCalibrate={handleCalibrate}
          onToggleAudioLipSync={() => void handleToggleAudioLipSync()}
          audioActive={petStatus.open ? petStatus.audioActive : audioActive}
          videoRef={videoRef}
          overlayCanvasRef={overlayCanvasRef}
          params={uiParams}
          onChangeParam={handleChangeParam}
          onResetParams={handleResetParams}
          manifest={manifest}
          partStates={partStates}
          onChangePartState={(id, patch) =>
            setPartStates((prev) => ({
              ...prev,
              [id]: { ...(prev[id] ?? { visible: true, opacity: 1 }), ...patch },
            }))
          }
          physicsConfig={physicsConfig}
          onChangePhysics={(patch) => setPhysicsConfig((p) => ({ ...p, ...patch }))}
          onExportRigJson={handleExportRigJson}
        />
      )}

      {/* Full-Bleed Live2D WebGL2 Stage (Mouse + Multi-Touch Pinch/Pan/Follow) */}
      <main
        ref={stageRef}
        className={`relative w-full h-full flex items-center justify-center touch-none cursor-grab active:cursor-grabbing ${stageBgClass}`}
        style={stageBgStyle}
        onMouseDown={handleStageMouseDown}
        onMouseMove={handleStageMouseMove}
        onMouseUp={handleStageMouseUp}
        onMouseLeave={handleStageMouseUp}
        onDoubleClick={handleResetView}
        onTouchStart={handleStageTouchStart}
        onTouchMove={handleStageTouchMove}
        onTouchEnd={handleStageTouchEnd}
        onTouchCancel={handleStageTouchEnd}
      >
        <canvas
          ref={canvasRef}
          className={`w-full h-full block relative z-10 transition-opacity duration-200 ${
            petStatus.open || miniStageOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        />

        {!petStatus.open && miniStageOpen && (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            className="absolute z-20 w-[372px] max-w-[90vw] rounded-[24px] hig-material-elevated p-6 flex flex-col items-center text-center gap-4"
          >
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{
                background: 'var(--md-sys-color-primary-container)',
                color: 'var(--md-sys-color-on-primary-container)',
              }}
            >
              <PictureInPicture2 className="w-6 h-6" />
            </div>

            <div className="flex flex-col gap-1.5">
              <h2 className="text-[16px] font-semibold text-[var(--md-sys-color-on-surface)]">
                {t.miniStageStageTitle}
              </h2>
              <p className="text-[12.5px] leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                {t.miniStageStageDesc}
              </p>
              <p
                className="text-[11.5px] leading-relaxed rounded-xl px-3 py-2 mt-1"
                style={{
                  background: 'var(--md-sys-color-surface-container)',
                  color: 'var(--md-sys-color-on-surface-variant)',
                }}
              >
                {t.miniStageLimitNote}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                style={{
                  background: 'var(--md-sys-color-secondary-container)',
                  color: 'var(--md-sys-color-on-secondary-container)',
                }}
              >
                {t.charNames[activeCharacterId]?.name ?? activeCharacterId}
              </span>
              {trackingMode === 'webcam' && telemetry.active && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                  style={{
                    background: 'var(--md-sys-color-tertiary-container)',
                    color: 'var(--md-sys-color-on-tertiary-container)',
                  }}
                >
                  {t.liveTracking}
                </span>
              )}
            </div>

            <div className="w-full pt-1">
              <button
                type="button"
                onClick={handleRecallMiniStage}
                className="md3-interactive w-full h-9 rounded-full text-[13px] font-medium cursor-pointer"
                style={{
                  background: 'var(--md-sys-color-primary)',
                  color: 'var(--md-sys-color-on-primary)',
                }}
              >
                {t.miniStageRecall}
              </button>
            </div>
          </div>
        )}

        {petStatus.open && (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute z-20 w-[360px] max-w-[90vw] rounded-[24px] hig-material-elevated p-6 flex flex-col items-center text-center gap-4"
          >
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{
                background: 'var(--md-sys-color-primary-container)',
                color: 'var(--md-sys-color-on-primary-container)',
              }}
            >
              <PictureInPicture2 className="w-6 h-6" />
            </div>

            <div className="flex flex-col gap-1.5">
              <h2 className="text-[16px] font-semibold text-[var(--md-sys-color-on-surface)]">
                {t.petStageTitle}
              </h2>
              <p className="text-[12.5px] leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                {t.petStageDesc}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                style={{
                  background: 'var(--md-sys-color-secondary-container)',
                  color: 'var(--md-sys-color-on-secondary-container)',
                }}
              >
                {t.charNames[activeCharacterId]?.name ?? activeCharacterId}
              </span>
              {petStatus.webcamActive && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                  style={{
                    background: 'var(--md-sys-color-tertiary-container)',
                    color: 'var(--md-sys-color-on-tertiary-container)',
                  }}
                >
                  {t.petTrackingActive}
                </span>
              )}
              {petStatus.clickThroughLocked && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                  style={{
                    background: 'var(--md-sys-color-surface-container-highest)',
                    color: 'var(--md-sys-color-on-surface)',
                  }}
                >
                  {t.petLockedBadge}
                </span>
              )}
              {!petStatus.visible && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                  style={{
                    background: 'var(--md-sys-color-error-container)',
                    color: 'var(--md-sys-color-on-error-container)',
                  }}
                >
                  {t.petHiddenBadge}
                </span>
              )}
            </div>

            <div className="w-full flex flex-col gap-2 pt-1">
              <button
                type="button"
                disabled={petBusy}
                onClick={() => void handleTogglePet()}
                className="md3-interactive w-full h-9 rounded-full text-[13px] font-medium cursor-pointer disabled:opacity-60"
                style={{
                  background: 'var(--md-sys-color-primary)',
                  color: 'var(--md-sys-color-on-primary)',
                }}
              >
                {t.petRecall}
              </button>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => void handlePetCommand('toggle-visible')}
                  className="md3-interactive h-8 px-2 rounded-full text-[11.5px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                  style={{
                    background: 'var(--md-sys-color-surface-container)',
                    color: 'var(--md-sys-color-on-surface)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                  }}
                >
                  {petStatus.visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span className="truncate">{petStatus.visible ? t.petHide : t.petShow}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handlePetCommand('toggle-lock')}
                  className="md3-interactive h-8 px-2 rounded-full text-[11.5px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                  style={{
                    background: petStatus.clickThroughLocked
                      ? 'var(--md-sys-color-secondary-container)'
                      : 'var(--md-sys-color-surface-container)',
                    color: petStatus.clickThroughLocked
                      ? 'var(--md-sys-color-on-secondary-container)'
                      : 'var(--md-sys-color-on-surface)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                  }}
                >
                  {petStatus.clickThroughLocked ? (
                    <Unlock className="w-3.5 h-3.5" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                  <span className="truncate">
                    {petStatus.clickThroughLocked ? t.petUnlock : t.petLock}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handlePetCommand('reset-bounds')}
                  className="md3-interactive h-8 px-2 rounded-full text-[11.5px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                  style={{
                    background: 'var(--md-sys-color-surface-container)',
                    color: 'var(--md-sys-color-on-surface)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="truncate">{t.reset}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {loading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-full border-[3px] border-[var(--md-sys-color-primary)] border-t-transparent animate-spin" />
            <p className="text-[13px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
              {t.loadingModel}
            </p>
          </div>
        )}

        {loadError && (
          <div
            className="absolute z-20 px-4 py-3 rounded-[16px] text-[13px] font-medium"
            style={{
              background: 'var(--md-sys-color-error-container)',
              color: 'var(--md-sys-color-on-error-container)',
            }}
          >
            {t.loadFailed}: {loadError}
          </div>
        )}

        {/* Desktop Floating Bottom Stage HUD Pill */}
        {!isMobile && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 h-10 px-2 rounded-full hig-material flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setRenderOptions((p) => ({ ...p, zoom: Math.max(0.55, p.zoom - 0.12) }))
              }
              className="md3-interactive w-7 h-7 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
              title={t.zoomOut}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>

            <span className="font-mono-num text-[11px] font-semibold w-11 text-center">
              {Math.round(renderOptions.zoom * 100)}%
            </span>

            <button
              type="button"
              onClick={() =>
                setRenderOptions((p) => ({ ...p, zoom: Math.min(2.6, p.zoom + 0.12) }))
              }
              className="md3-interactive w-7 h-7 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
              title={t.zoomIn}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-4 mx-1" style={{ background: 'var(--hig-separator)' }} />

            <button
              type="button"
              onClick={handleResetView}
              className="md3-interactive px-2 h-7 rounded-full text-[11px] font-medium flex items-center gap-1 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
              title={t.recenter}
            >
              <Maximize2 className="w-3 h-3" />
              <span>{t.recenter}</span>
            </button>

            <div className="w-px h-4 mx-1" style={{ background: 'var(--hig-separator)' }} />

            <div className="flex items-center gap-1.5 px-2 text-[11px] font-mono-num text-[var(--md-sys-color-on-surface-variant)]">
              <span className="w-2 h-2 rounded-full" style={{ background: '#49C936' }} />
              <span>{renderFps} FPS</span>
            </div>
          </div>
        )}
      </main>

      {/* Adaptive Toast Notification (Top on mobile so never blocked by sheets, bottom on desktop) */}
      {toastMsg && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full hig-material-elevated flex items-center gap-2 text-[12px] font-medium whitespace-nowrap"
          style={{
            color: 'var(--md-sys-color-on-surface)',
            ...(isMobile
              ? { top: 'calc(max(8px, env(safe-area-inset-top)) + 58px)' }
              : { bottom: '64px' }),
          }}
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--md-sys-color-primary)]" />
          <span>{toastMsg}</span>
        </div>
      )}
      {/* Document Picture-in-Picture Mini Stage Portal */}
      {pipWindow &&
        !pipWindow.closed &&
        createPortal(
          <MiniStagePipView
            pipWindow={pipWindow}
            manifest={manifest}
            partStates={partStates}
            showMeshWireframe={renderOptions.showMeshWireframe}
            webcamActive={trackingMode === 'webcam' && (telemetry.active || cameraStarting)}
            cameraStarting={cameraStarting}
            faceDetected={telemetry.faceDetected}
            renderHookRef={miniStageRenderRef}
            pipVideoRef={pipVideoRef}
            onToggleCamera={handleToggleCamera}
            onCalibrate={handleCalibrate}
            onRecall={handleRecallMiniStage}
            onPointerLookAt={handleMiniStageLookAt}
          />,
          pipWindow.document.body
        )}
    </div>
  );
}

export default App;
