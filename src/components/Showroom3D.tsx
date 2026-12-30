import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import {
  buildVehicleModel,
  createShowroomStage,
  SHOWROOM_PAINTS,
  type ShowroomBodyType,
  type ShowroomBuildResult,
} from '../three/vehicleModels.ts';

type CameraPreset = 'threeQuarter' | 'front' | 'side' | 'rear';

const CAMERA_PRESETS: Record<CameraPreset, { label: string; pos: [number, number, number]; target: [number, number, number] }> = {
  threeQuarter: { label: 'نمای سه‌رخ', pos: [4.6, 2.05, 4.9], target: [0, 0.72, 0] },
  front: { label: 'روبه‌رو', pos: [0, 1.35, 6.2], target: [0, 0.72, 0] },
  side: { label: 'پهلو', pos: [6.4, 1.45, 0], target: [0, 0.72, 0] },
  rear: { label: 'نمای عقب', pos: [-4.5, 1.95, -4.8], target: [0, 0.72, 0] },
};

const BODY_LABELS: Array<{ id: ShowroomBodyType; label: string }> = [
  { id: 'SEDAN', label: 'سدان لوکس' },
  { id: 'SUV', label: 'شاسی‌بلند' },
  { id: 'SPORTS', label: 'اسپرت کوپه' },
];

// Reusable module-scope math objects (zero allocations in frame loop)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface Showroom3DProps {
  initialBodyType?: ShowroomBodyType;
  heightClass?: string;
  compact?: boolean;
}

export function Showroom3D({
  initialBodyType = 'SEDAN',
  heightClass = 'h-screen w-screen',
  compact = false,
}: Showroom3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [bodyType, setBodyType] = useState<ShowroomBodyType>(initialBodyType);
  const [paintId, setPaintId] = useState<string>(SHOWROOM_PAINTS[0].id);
  const [preset, setPreset] = useState<CameraPreset>('threeQuarter');
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const sceneApiRef = useRef<{
    setBody: (b: ShowroomBodyType) => void;
    setPaint: (id: string) => void;
    setCameraPreset: (p: CameraPreset) => void;
    resetView: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 720;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x18191a);
    scene.fog = new THREE.FogExp2(0x18191a, 0.032);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.threeQuarter.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Studio environment reflection (always active on every device)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Warm/cool 3-point automotive lighting rig
    const keyLight = new THREE.DirectionalLight(0xffdfb8, 2.3);
    keyLight.position.set(5.5, 7.5, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiFill = new THREE.HemisphereLight(0x88a4c4, 0x1e1f22, 0.9);
    scene.add(hemiFill);

    const rimLight = new THREE.DirectionalLight(0xff8c32, 1.45);
    rimLight.position.set(-6.5, 3.2, -5.5);
    scene.add(rimLight);

    const warmUnderGlow = new THREE.PointLight(0xff8c32, 2.2, 12, 2);
    warmUnderGlow.position.set(0, 0.9, -4.4);
    scene.add(warmUnderGlow);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xfff4e6, 3.2, 7.5, 2.4);
      softbox.position.set(0, 5.2, 1.2);
      softbox.lookAt(0, 0.5, 0);
      scene.add(softbox);
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const stage = createShowroomStage(maxAniso);
    scene.add(stage.group);

    let currentPaint = SHOWROOM_PAINTS[0];
    let currentVehicle: ShowroomBuildResult = buildVehicleModel(initialBodyType, currentPaint);
    scene.add(currentVehicle.group);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.threeQuarter.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 3.2;
    controls.maxDistance = 12.5;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.enablePan = false;
    controls.update();

    let transitionActive = false;
    let lastTime = performance.now();
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (transitionActive) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 7, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 7, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 7, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 7, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 7, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 7, dt);

          const remaining =
            camera.position.distanceTo(_targetPos) + controls.target.distanceTo(_targetLook);
          if (remaining < 0.025 || isSoftwareGl) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            transitionActive = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      transitionActive = false;
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Initial render
    requestRender();

    const handleResize = () => {
      if (disposed) return;
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 720;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    sceneApiRef.current = {
      setBody: (nextBody: ShowroomBodyType) => {
        scene.remove(currentVehicle.group);
        currentVehicle.dispose();
        currentVehicle = buildVehicleModel(nextBody, currentPaint);
        scene.add(currentVehicle.group);
        requestRender();
      },
      setPaint: (nextPaintId: string) => {
        const found = SHOWROOM_PAINTS.find((p) => p.id === nextPaintId);
        if (!found) return;
        currentPaint = found;
        currentVehicle.paintMaterial.color.setHex(found.hex);
        currentVehicle.paintMaterial.metalness = found.metalness;
        currentVehicle.paintMaterial.roughness = found.roughness;
        currentVehicle.paintMaterial.clearcoat = found.clearcoat;
        currentVehicle.paintMaterial.needsUpdate = true;
        requestRender();
      },
      setCameraPreset: (p: CameraPreset) => {
        const cfg = CAMERA_PRESETS[p];
        _targetPos.set(...cfg.pos);
        _targetLook.set(...cfg.target);
        if (isSoftwareGl) {
          camera.position.copy(_targetPos);
          controls.target.copy(_targetLook);
          transitionActive = false;
        } else {
          transitionActive = true;
        }
        requestRender();
      },
      resetView: () => {
        const cfg = CAMERA_PRESETS.threeQuarter;
        _targetPos.set(...cfg.pos);
        _targetLook.set(...cfg.target);
        transitionActive = !isSoftwareGl;
        if (isSoftwareGl) {
          camera.position.copy(_targetPos);
          controls.target.copy(_targetLook);
        }
        requestRender();
      },
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      currentVehicle.dispose();
      stage.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
  }, [initialBodyType]);

  const handleSelectBody = (b: ShowroomBodyType) => {
    setBodyType(b);
    sceneApiRef.current?.setBody(b);
  };

  const handleSelectPaint = (id: string) => {
    setPaintId(id);
    sceneApiRef.current?.setPaint(id);
  };

  const handleSelectPreset = (p: CameraPreset) => {
    setPreset(p);
    sceneApiRef.current?.setCameraPreset(p);
  };

  const handleReset = () => {
    setPreset('threeQuarter');
    sceneApiRef.current?.resetView();
  };

  return (
    <div
      className={`relative overflow-hidden bg-[#18191A] ${heightClass}`}
      data-testid="showroom-3d-root"
      data-body-type={bodyType}
      data-paint={paintId}
    >
      {/* Dedicated empty mount div outside React UI overlays */}
      <div ref={mountRef} className="h-full w-full" data-testid="showroom-3d-canvas" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#18191A] text-white">
          <div className="rounded-xl border border-[#383838] bg-[#262729] p-6 text-center">
            <p className="text-base font-semibold">نمایشگر سه‌بعدی موقتاً متوقف شد</p>
            <p className="mt-2 text-sm text-[#BDBDBD]">در حال بازیابی بافت گرافیکی...</p>
          </div>
        </div>
      )}

      {/* Minimal top-right title badge (RTL) */}
      {!compact && (
        <div className="pointer-events-none absolute top-20 right-6 z-10 rounded-lg border border-[#383838] bg-[#18191A]/90 px-4 py-2.5">
          <p className="font-brand text-sm font-bold text-[#FF8C32]">caroz 3D STUDIO</p>
          <p className="text-xs text-[#BDBDBD]">چرخش با درگ موس · زوم با اسکرول</p>
        </div>
      )}

      {/* Unified collapsible bottom control dock — solid rgba surface (no backdrop-filter over WebGL) */}
      <div
        className={`absolute bottom-4 left-1/2 z-20 w-[min(920px,94vw)] -translate-x-1/2 transition-transform duration-300 ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-36px)]'
        }`}
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockOpen((prev) => !prev)}
            aria-expanded={dockOpen}
            className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#383838] bg-[rgba(35,35,35,0.95)] px-4 py-1.5 text-xs font-medium text-[#BDBDBD] transition-colors hover:text-white"
          >
            {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            <span>{dockOpen ? 'مخفی کردن کنترل‌ها' : 'نمایش کنترل‌های استودیو'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#383838] bg-[rgba(28,29,31,0.94)] px-4 py-3">
          {/* Body Type Selector */}
          <div className="flex items-center gap-1.5" role="group" aria-label="انتخاب کلاس بدنه">
            {BODY_LABELS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectBody(item.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  bodyType === item.id
                    ? 'bg-[#FF8C32] text-[#18191A]'
                    : 'bg-[#262729] text-[#BDBDBD] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Paint Swatches */}
          <div className="flex items-center gap-2" role="group" aria-label="انتخاب رنگ بدنه">
            {SHOWROOM_PAINTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPaint(p.id)}
                title={p.label}
                aria-label={`رنگ ${p.label}`}
                aria-pressed={paintId === p.id}
                className={`h-6 w-6 rounded-full border-2 transition-transform ${
                  paintId === p.id ? 'scale-110 border-[#FF8C32]' : 'border-[#383838] hover:scale-105'
                }`}
                style={{ backgroundColor: `#${p.hex.toString(16).padStart(6, '0')}` }}
              />
            ))}
          </div>

          {/* Camera Views + Reset */}
          <div className="flex items-center gap-1.5" role="group" aria-label="زوایای دوربین">
            {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectPreset(key)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  preset === key
                    ? 'bg-[#383838] text-[#FFD580]'
                    : 'text-[#BDBDBD] hover:bg-[#262729] hover:text-white'
                }`}
              >
                {CAMERA_PRESETS[key].label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleReset}
              aria-label="بازنشانی دوربین"
              className="rounded-md p-1.5 text-[#BDBDBD] transition-colors hover:bg-[#262729] hover:text-[#FF8C32]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
