import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Play, Pause, ChevronDown, ChevronUp, Gauge, Layers, X } from 'lucide-react';
import type { SalesDashboardData } from '../types/sales';
import {
  buildOfficeScene,
  DIVISION_CAMERA_PRESETS,
  getCommodityForFocus,
  stepOfficeActors,
  type OfficeFocusId,
  type OfficeSceneBundle,
} from '../three/officeBuilder';

interface Office3DTabProps {
  data: SalesDashboardData;
  isDark: boolean;
  onGoToCommodity: () => void;
}

const CAMERA_PRESET_ORDER: OfficeFocusId[] = ['ALL', 'BB01', 'BB02', 'BB04', 'BB05', 'SMT'];
const STATION_CYCLE_ORDER: Array<Exclude<OfficeFocusId, 'ALL'>> = [
  'BB01',
  'BB02',
  'BB04',
  'BB05',
  'SMT',
];

const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

export function Office3DTab({ data, isDark, onGoToCommodity }: Office3DTabProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const bundleRef = useRef<OfficeSceneBundle | null>(null);

  const [focusId, setFocusId] = useState<OfficeFocusId>('ALL');
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speedScale, setSpeedScale] = useState<1 | 2>(1);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Mutable refs read inside animation & pointer handlers without tearing down WebGL
  const isPlayingRef = useRef(isPlaying);
  const speedScaleRef = useRef(speedScale);
  const dataRef = useRef(data);
  const isDarkRef = useRef(isDark);
  const focusIdRef = useRef<OfficeFocusId>(focusId);

  const cameraTransitionRef = useRef<{
    active: boolean;
    targetLookAt: THREE.Vector3;
    targetPos: THREE.Vector3;
    targetZoom: number;
  }>({
    active: false,
    targetLookAt: DIVISION_CAMERA_PRESETS.ALL.anchor.clone(),
    targetPos: DIVISION_CAMERA_PRESETS.ALL.anchor
      .clone()
      .add(DIVISION_CAMERA_PRESETS.ALL.cameraOffset),
    targetZoom: DIVISION_CAMERA_PRESETS.ALL.zoom,
  });

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedScaleRef.current = speedScale;
  }, [speedScale]);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  const applyCameraFocus = useCallback((id: OfficeFocusId, personName: string | null = null) => {
    const preset = DIVISION_CAMERA_PRESETS[id];
    focusIdRef.current = id;
    setFocusId(id);
    setSelectedPerson(personName || (id === 'ALL' ? null : preset.agentName));

    cameraTransitionRef.current = {
      active: true,
      targetLookAt: preset.anchor.clone(),
      targetPos: preset.anchor.clone().add(preset.cameraOffset),
      targetZoom: preset.zoom,
    };

    const bundle = bundleRef.current;
    if (bundle) {
      if (id === 'ALL') {
        bundle.selectionRing.visible = false;
      } else {
        bundle.selectionRing.position.set(preset.holoOrigin.x, 0.03, preset.holoOrigin.z);
        (bundle.selectionRing.material as THREE.MeshBasicMaterial).color.set(preset.accentHex);
        bundle.selectionRing.visible = true;
      }
      bundle.setHoloTarget(id, dataRef.current, isDarkRef.current);
    }
  }, []);

  const applyCameraFocusRef = useRef(applyCameraFocus);
  useEffect(() => {
    applyCameraFocusRef.current = applyCameraFocus;
  }, [applyCameraFocus]);

  // Mount WebGLRenderer once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const testBundleProbe =
        document.createElement('canvas').getContext('webgl2') ||
        document.createElement('canvas').getContext('webgl');
      if (!testBundleProbe) {
        setWebglError('Peramban tidak mendukung WebGL untuk menampilkan kantor 3D.');
        return;
      }

      const probeCanvas = document.createElement('canvas');
      const glProbe = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      let isSoftware = false;
      if (glProbe) {
        const ext = glProbe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : glProbe.RENDERER;
        const gpu = String(glProbe.getParameter(param) || '');
        isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        glProbe.getExtension('WEBGL_lose_context')?.loseContext();
      }

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftware,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftware;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.appendChild(renderer.domElement);
    } catch {
      setWebglError('Gagal menginisialisasi konteks WebGL.');
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;
    renderer.setSize(width, height, false);

    const frustumSize = 15.5;
    const aspect = width / height;
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      120
    );

    const initPreset = DIVISION_CAMERA_PRESETS.ALL;
    camera.position.copy(initPreset.anchor).add(initPreset.cameraOffset);
    camera.zoom = initPreset.zoom;
    camera.updateProjectionMatrix();

    const bundle = buildOfficeScene(renderer, isDarkRef.current, dataRef.current);
    bundleRef.current = bundle;

    if (!bundle.isSoftwareGl) {
      renderer.compile(bundle.scene, camera);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initPreset.anchor);
    controls.enableDamping = !bundle.isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minZoom = 0.65;
    controls.maxZoom = 2.4;
    controls.minPolarAngle = 0.42;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.update();

    const onControlStart = () => {
      cameraTransitionRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Raycaster for 3D floating hologram buttons + division badges + agents
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;

    const updatePointerNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      updatePointerNdc(e);
      raycaster.setFromCamera(pointer, camera);

      const holoHit =
        bundle.isHoloVisible() && raycaster.intersectObjects(bundle.holoClickables, false).length > 0;
      const stationHit =
        holoHit || raycaster.intersectObjects(bundle.clickables, false).length > 0;
      renderer.domElement.style.cursor = stationHit ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 8) return; // Ignore orbit drag
      updatePointerNdc(e);
      raycaster.setFromCamera(pointer, camera);

      // 1. Check floating 3D hologram screen buttons first (Close [X], Prev [<], Next [>])
      if (bundle.isHoloVisible()) {
        const holoHits = raycaster.intersectObjects(bundle.holoClickables, false);
        if (holoHits.length > 0) {
          const action = holoHits[0].object.userData.holoAction as 'close' | 'prev' | 'next' | undefined;
          if (action === 'close') {
            applyCameraFocusRef.current('ALL', null);
            return;
          }
          if (action === 'prev' || action === 'next') {
            const cur = focusIdRef.current;
            const curIdx = STATION_CYCLE_ORDER.indexOf(
              (cur === 'ALL' ? 'BB01' : cur) as Exclude<OfficeFocusId, 'ALL'>
            );
            const delta = action === 'next' ? 1 : -1;
            const nextIdx =
              (curIdx + delta + STATION_CYCLE_ORDER.length) % STATION_CYCLE_ORDER.length;
            const nextId = STATION_CYCLE_ORDER[nextIdx];
            applyCameraFocusRef.current(nextId, DIVISION_CAMERA_PRESETS[nextId].agentName);
            return;
          }
        }
      }

      // 2. Check division badges, agents, desks, and SMT hub
      const hits = raycaster.intersectObjects(bundle.clickables, false);
      if (hits.length > 0) {
        const divId = hits[0].object.userData.divisionId as OfficeFocusId | undefined;
        const actorName = (hits[0].object.userData.actorName as string | undefined) || null;
        if (divId) {
          applyCameraFocusRef.current(divId, actorName);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError('Konteks 3D terhenti sementara. Muat ulang tab untuk memulihkan.');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 560;
      const a = w / h;
      camera.left = (-frustumSize * a) / 2;
      camera.right = (frustumSize * a) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation loop with Software-WebGL pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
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

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;

      if (isPlayingRef.current) {
        stepOfficeActors(bundle.actors, dt, elapsed, speedScaleRef.current);
      }

      bundle.stepHoloDisplay(camera, dt, elapsed);

      // Smooth camera transition damping
      const tr = cameraTransitionRef.current;
      if (tr.active) {
        controls.target.lerp(_desiredTarget.copy(tr.targetLookAt), 1 - Math.exp(-6 * dt));
        camera.position.lerp(_desiredCamPos.copy(tr.targetPos), 1 - Math.exp(-6 * dt));
        camera.zoom = THREE.MathUtils.damp(camera.zoom, tr.targetZoom, 6, dt);
        camera.updateProjectionMatrix();

        if (
          controls.target.distanceTo(tr.targetLookAt) < 0.03 &&
          camera.position.distanceTo(tr.targetPos) < 0.05 &&
          Math.abs(camera.zoom - tr.targetZoom) < 0.01
        ) {
          tr.active = false;
        }
      }

      controls.update();
      renderer.render(bundle.scene, camera);

      if (bundle.isSoftwareGl) {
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
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      bundle.dispose();
      bundleRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync theme & live KPI / Commodity / SMT textures when props update
  useEffect(() => {
    const bundle = bundleRef.current;
    if (!bundle) return;
    bundle.setTheme(isDark, data);
  }, [isDark, data]);

  const activeInfo = getCommodityForFocus(data, focusId);
  const presetMeta = DIVISION_CAMERA_PRESETS[focusId];

  return (
    <div className="relative w-full h-[calc(100vh-140px)] min-h-[540px] max-h-[780px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
      {/* Isolated WebGL Container (No sibling HUD inside) */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-100 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 max-w-md">
            {webglError}
          </p>
          <button
            type="button"
            onClick={onGoToCommodity}
            className="mt-4 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            Buka Ringkasan Komoditas
          </button>
        </div>
      )}

      {/* Minimal Top-Left Scene Label (No backdrop-blur over WebGL, no pulsing dots) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 max-w-[85%] sm:max-w-md">
        <div className="pointer-events-auto inline-flex flex-col px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Kantor 3D · Killua, Gon, Kurapika &amp; Leorio
          </div>
          <div className="text-sm font-bold font-display text-slate-900 dark:text-slate-100 mt-0.5">
            {selectedPerson && focusId !== 'ALL'
              ? `${selectedPerson} · ${presetMeta.title}`
              : presetMeta.title}
          </div>
        </div>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[min(940px,95%)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 shadow-xs cursor-pointer"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'Tampilkan Kontrol 3D' : 'Sembunyikan Kontrol'}</span>
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 shadow-lg p-3 sm:p-4 space-y-3">
            {/* Live Selected Division Readout + Playback Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {activeInfo.label}
                </div>
                <div className="text-sm sm:text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 truncate">
                  {activeInfo.value}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 truncate">
                  {activeInfo.sub}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                {focusId !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => applyCameraFocus('ALL', null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-xs font-semibold text-rose-700 dark:text-rose-300 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Tutup Layar 3D</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Jeda' : 'Jalan'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSpeedScale((s) => (s === 1 ? 2 : 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-mono font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                >
                  <Gauge className="w-3.5 h-3.5" />
                  <span>{speedScale}x</span>
                </button>
                <button
                  type="button"
                  onClick={onGoToCommodity}
                  className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Detail Komoditas</span>
                  <span className="sm:hidden">Detail</span>
                </button>
              </div>
            </div>

            {/* Camera & Floating 3D Screen Presets */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {CAMERA_PRESET_ORDER.map((id) => {
                const active = focusId === id;
                const preset = DIVISION_CAMERA_PRESETS[id];
                const label =
                  id === 'ALL'
                    ? 'Semua Area'
                    : id === 'SMT'
                    ? `Tim SMT (${data.smt.total})`
                    : `${id} · ${preset.agentName}`;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => applyCameraFocus(id, id === 'ALL' ? null : preset.agentName)}
                    className={`px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      active
                        ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
