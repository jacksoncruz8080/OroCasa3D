import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { 
  RotateCcw, 
  Play, 
  Pause, 
  Maximize2, 
  Minimize2, 
  Palette, 
  Sparkles, 
  AlertTriangle,
  RefreshCw,
  X,
  Check,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { 
  LUXURY_FINISH_PRESETS, 
  FinishCategory,
  FinishPreset, 
  createMaterialFromPreset 
} from './materials.ts';
import { createProceduralFurniture } from './proceduralModels.ts';
import { getModelFile } from './modelStore.ts';

interface FurnitureViewer3DProps {
  modelUrl?: string;
  modelFormat?: 'glb' | 'gltf' | 'procedural';
  productId?: string;
  productName: string;
  productCategory?: string;
  initialFinishName?: string;
  availableFinishes?: string[];
  onFinishChange?: (finishName: string) => void;
  className?: string;
  allowFinishCustomization?: boolean;
}

const _zoomOffset = new THREE.Vector3();

export const FurnitureViewer3D: React.FC<FurnitureViewer3DProps> = ({
  modelUrl,
  modelFormat = 'procedural',
  productId,
  productName,
  productCategory = 'sofas-poltronas',
  initialFinishName,
  availableFinishes,
  onFinishChange,
  className = '',
  allowFinishCustomization = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);

  // States
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadingProgress, setLoadingProgress] = useState<number>(10);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isFinishDrawerOpen, setIsFinishDrawerOpen] = useState<boolean>(false);
  const [reloadTrigger, setReloadTrigger] = useState<number>(0);
  const [isOriginalFinish, setIsOriginalFinish] = useState<boolean>(true);
  const [activeFinishTab, setActiveFinishTab] = useState<'all' | 'fabric' | 'leather' | 'wood_lacquer' | 'marble' | 'metal'>('all');

  const initialFinishNameRef = useRef<string | undefined>(initialFinishName);
  initialFinishNameRef.current = initialFinishName;
  const availableFinishesRef = useRef<string[] | undefined>(availableFinishes);
  availableFinishesRef.current = availableFinishes;
  const onFinishChangeRef = useRef<((finishName: string) => void) | undefined>(onFinishChange);
  onFinishChangeRef.current = onFinishChange;

  const resolveInitialPreset = useCallback((): FinishPreset => {
    const initName = initialFinishNameRef.current;
    if (initName) {
      const match = LUXURY_FINISH_PRESETS.find(
        (p) =>
          p.name.toLowerCase().includes(initName.toLowerCase()) ||
          initName.toLowerCase().includes(p.name.toLowerCase())
      );
      if (match) return match;
    }
    if (productCategory.includes('aparador') || productCategory.includes('complementos')) {
      return LUXURY_FINISH_PRESETS.find((p) => p.id === 'nogueira-natural') || LUXURY_FINISH_PRESETS[0];
    }
    if (productCategory.includes('mesa')) {
      return LUXURY_FINISH_PRESETS.find((p) => p.id === 'calacatta-vagli') || LUXURY_FINISH_PRESETS[0];
    }
    return LUXURY_FINISH_PRESETS[0];
  }, [productCategory]);

  const [selectedFinishPreset, setSelectedFinishPreset] = useState<FinishPreset | null>(null);

  // Three.js mutable references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const currentModelGroupRef = useRef<THREE.Group | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const isSoftwareGlRef = useRef<boolean>(false);
  const isExternalModelRef = useRef<boolean>(false);
  const originalMaterialsRef = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(new Map());
  const appliedOverrideMatsRef = useRef<THREE.Material[]>([]);

  // Default camera target & position for reset
  const defaultCameraPos = useRef<THREE.Vector3>(new THREE.Vector3(1.8, 1.2, 2.2));
  const defaultTarget = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.45, 0));

  // Snapshot original materials right after model load (never overwrite originals)
  const snapshotOriginalMaterials = useCallback((group: THREE.Group) => {
    originalMaterialsRef.current.clear();
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        originalMaterialsRef.current.set(mesh, mesh.material);
      }
    });
  }, []);

  // Helper to detect transparent glass in external models
  const isGlassMaterial = (mat: THREE.Material | THREE.Material[]): boolean => {
    const mats = Array.isArray(mat) ? mat : [mat];
    return mats.some((m) => {
      const phys = m as THREE.MeshPhysicalMaterial;
      const nameLower = (m.name || '').toLowerCase();
      return (
        nameLower.includes('glass') ||
        nameLower.includes('vidro') ||
        (m.transparent && m.opacity < 0.85) ||
        (typeof phys.transmission === 'number' && phys.transmission > 0.3)
      );
    });
  };

  // Update material on meshes (semantic part-role matching for procedural loose furniture, safe full-apply for GLBs)
  const applyMaterialToModel = useCallback((group: THREE.Group, preset: FinishPreset) => {
    const newMat = createMaterialFromPreset(preset);
    appliedOverrideMatsRef.current.push(newMat);

    const meshes: THREE.Mesh[] = [];
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        meshes.push(child as THREE.Mesh);
      }
    });

    if (!isExternalModelRef.current) {
      // Map finish category to procedural part roles
      let targetRoles: string[] = [];
      if (preset.category === 'fabric' || preset.category === 'leather') {
        targetRoles = ['upholstery'];
      } else if (preset.category === 'wood' || preset.category === 'lacquer') {
        targetRoles = ['wood'];
      } else if (preset.category === 'marble') {
        targetRoles = ['marble'];
      } else if (preset.category === 'metal') {
        targetRoles = ['metal'];
      }

      let matched = meshes.filter((m) => targetRoles.includes(m.userData.partRole));

      // Fallback: if furniture lacks wood/marble/upholstery role (e.g., marble applied to a sofa, or wood applied to a marble table), update primary hero surfaces
      if (matched.length === 0) {
        matched = meshes.filter((m) => Boolean(m.userData.isPrimary));
      }
      if (matched.length === 0) {
        matched = meshes;
      }

      matched.forEach((mesh) => {
        mesh.material = newMat;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      });
      return;
    }

    // External GLB / GLTF model: keep original glass untouched and apply to solid surfaces
    const solidMeshes = meshes.filter((mesh) => {
      const origMat = originalMaterialsRef.current.get(mesh) ?? mesh.material;
      return !isGlassMaterial(origMat);
    });

    const targetMeshes = solidMeshes.length > 0 ? solidMeshes : meshes;
    targetMeshes.forEach((mesh) => {
      if (preset.category !== 'metal') {
        const nameLower = mesh.name.toLowerCase();
        if (nameLower.includes('brass') || nameLower.includes('bolt')) {
          return;
        }
      }
      mesh.material = newMat;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
  }, []);

  // Handle finish selection by user
  const handleSelectFinish = (preset: FinishPreset) => {
    setIsOriginalFinish(false);
    setSelectedFinishPreset(preset);
    if (currentModelGroupRef.current) {
      applyMaterialToModel(currentModelGroupRef.current, preset);
    }
    if (onFinishChangeRef.current) {
      onFinishChangeRef.current(preset.name);
    }
    setIsFinishDrawerOpen(false);
  };

  // Restore original materials (both external GLB/GLTF textures and original procedural multi-material finish)
  const handleRestoreOriginalFinish = useCallback(() => {
    const group = currentModelGroupRef.current;
    if (group) {
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          const origMat = originalMaterialsRef.current.get(mesh);
          if (origMat) {
            mesh.material = origMat;
            if (Array.isArray(origMat)) {
              origMat.forEach((m) => (m.needsUpdate = true));
            } else {
              origMat.needsUpdate = true;
            }
          }
        }
      });
    }

    appliedOverrideMatsRef.current.forEach((mat) => mat.dispose());
    appliedOverrideMatsRef.current = [];

    setIsOriginalFinish(true);
    setSelectedFinishPreset(null);
    if (onFinishChangeRef.current) {
      onFinishChangeRef.current(availableFinishesRef.current?.[0] || 'Original');
    }
    setIsFinishDrawerOpen(false);
  }, []);

  // Reset Camera View
  const handleResetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.copy(defaultCameraPos.current);
      controlsRef.current.target.copy(defaultTarget.current);
      controlsRef.current.update();
    }
  };

  // Explicit Zoom In / Zoom Out Controls
  const handleZoomStep = (direction: 'in' | 'out') => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    _zoomOffset.subVectors(camera.position, controls.target);
    const currentDistance = _zoomOffset.length();
    if (currentDistance === 0) return;
    const factor = direction === 'in' ? 0.8 : 1.25;
    const minD = controls.minDistance ?? 0.8;
    const maxD = controls.maxDistance ?? 6.0;
    const nextDistance = THREE.MathUtils.clamp(currentDistance * factor, minD, maxD);
    _zoomOffset.setLength(nextDistance);
    camera.position.copy(controls.target).add(_zoomOffset);
    controls.update();
  };

  // Toggle Auto-Rotation
  const handleToggleAutoRotate = () => {
    const next = !isAutoRotating;
    setIsAutoRotating(next);
    if (controlsRef.current) {
      controlsRef.current.autoRotate = next;
    }
  };

  // Toggle Fullscreen
  const handleToggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.warn('Fullscreen request failed:', err);
    }
  };

  // Listen to fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
      if (rendererRef.current && cameraRef.current && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        cameraRef.current.aspect = rect.width / rect.height;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(rect.width, rect.height);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Main Scene Setup & Lifecycle
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    setIsLoading(true);
    setErrorMessage(null);
    setLoadingProgress(15);

    // 1. Detect Software WebGL
    const isSoftware = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();
    isSoftwareGlRef.current = isSoftware;

    // 2. Initialize Three.js Scene & Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color('#F7F6F2');
    scene.fog = new THREE.FogExp2('#F7F6F2', 0.08);

    const width = mountEl.clientWidth || 800;
    const height = mountEl.clientHeight || 560;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.copy(defaultCameraPos.current);
    cameraRef.current = camera;

    // 3. WebGLRenderer with high-end color grading
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftware,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftware;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Studio Environment Reflections (RoomEnvironment)
    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      pmremGenerator.compileEquirectangularShader();
      const roomEnv = new RoomEnvironment();
      scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
      pmremGenerator.dispose();
    } catch (envErr) {
      console.warn('RoomEnvironment fallback:', envErr);
    }

    // 5. Studio 3-Point Architectural Lighting Rig
    const keyLight = new THREE.DirectionalLight('#FFF7EB', 2.6);
    keyLight.position.set(3.5, 5.0, 3.0);
    keyLight.castShadow = !isSoftware;
    if (keyLight.shadow) {
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 15;
      const d = 2.2;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight('#FFFBF5', '#E3DDD3', 1.2);
    hemiLight.position.set(0, 10, 0);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight('#FAF8F5', 1.4);
    rimLight.position.set(-3.0, 3.5, -3.0);
    scene.add(rimLight);

    const frontFill = new THREE.DirectionalLight('#FFFFFF', 0.8);
    frontFill.position.set(0, 2.5, 4.0);
    scene.add(frontFill);

    // 6. Ground Contact Shadow Plane
    const shadowPlaneGeo = new THREE.PlaneGeometry(6, 6);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d')!;
    const grad = sCtx.createRadialGradient(128, 128, 10, 128, 128, 120);
    grad.addColorStop(0, 'rgba(36, 36, 36, 0.45)');
    grad.addColorStop(0.5, 'rgba(36, 36, 36, 0.18)');
    grad.addColorStop(1, 'rgba(36, 36, 36, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 256, 256);
    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);

    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.002;
    shadowMesh.receiveShadow = true;
    scene.add(shadowMesh);

    // Architectural gallery floor grid
    const gridHelper = new THREE.GridHelper(5, 10, '#D9D1C5', '#ECE7DE');
    gridHelper.position.y = 0;
    scene.add(gridHelper);

    // 7. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftware;
    controls.dampingFactor = 0.05;
    controls.minDistance = 0.8;
    controls.maxDistance = 6.0;
    controls.maxPolarAngle = Math.PI / 2 + 0.03;
    controls.target.copy(defaultTarget.current);
    controls.autoRotate = isAutoRotating;
    controls.autoRotateSpeed = 0.9;
    controlsRef.current = controls;

    // 8. Robust Model Loading (Uploaded File, ArrayBuffer, Blob, DataURL, Remote GLB, or Procedural)
    let isDisposed = false;

    const setupModelInScene = (modelGroup: THREE.Group, isExternal: boolean = false) => {
      if (isDisposed) return;
      if (currentModelGroupRef.current) {
        scene.remove(currentModelGroupRef.current);
      }

      appliedOverrideMatsRef.current.forEach((mat) => mat.dispose());
      appliedOverrideMatsRef.current = [];

      currentModelGroupRef.current = modelGroup;
      isExternalModelRef.current = isExternal;
      scene.add(modelGroup);

      // Snapshot authentic initial materials before any user customization
      snapshotOriginalMaterials(modelGroup);
      setIsOriginalFinish(true);
      setSelectedFinishPreset(null);

      setIsLoading(false);
      setLoadingProgress(100);
      setErrorMessage(null);
    };

    const loadProceduralFallback = (reason?: string) => {
      if (reason) console.info('Visualizador 3D: Carregando modelo procedural ORO CASA:', reason);
      const proceduralModel = createProceduralFurniture(
        productName.toLowerCase() + '_' + productCategory.toLowerCase(),
        resolveInitialPreset()
      );
      setupModelInScene(proceduralModel, false);
    };

    // Helper to process a loaded GLTF scene
    const processLoadedGltfScene = (gltf: any) => {
      if (isDisposed) return;
      const loadedScene: THREE.Group = gltf.scene || gltf.scenes[0];

      // Remove embedded extraneous cameras or overwhelming lights from the imported model
      const toRemove: THREE.Object3D[] = [];
      loadedScene.traverse((child) => {
        if ((child as THREE.Camera).isCamera || (child as THREE.Light).isLight) {
          toRemove.push(child);
        }
      });
      toRemove.forEach((obj) => obj.parent?.remove(obj));

      // Calculate Bounding Box
      const box = new THREE.Box3().setFromObject(loadedScene);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());

      const maxDim = Math.max(size.x, size.y, size.z) || 1.0;
      const targetScale = 1.4 / maxDim;

      // Pivot group: Ground bottom flush at Y=0 and center horizontally at X=0, Z=0
      const pivotGroup = new THREE.Group();
      loadedScene.position.set(-center.x, -box.min.y, -center.z);
      pivotGroup.add(loadedScene);
      pivotGroup.scale.setScalar(targetScale);

      // Materials and shadows configuration
      loadedScene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = !isSoftware;
          mesh.receiveShadow = true;

          if (mesh.material) {
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            materials.forEach((mat) => {
              // Double-sided rendering prevents invisible faces on CAD/SketchUp exports
              mat.side = THREE.DoubleSide;
              const anyMat = mat as any;
              if (anyMat.map && typeof anyMat.map === 'object') {
                anyMat.map.colorSpace = THREE.SRGBColorSpace;
                anyMat.map.needsUpdate = true;
              }
              mat.needsUpdate = true;
            });
          }
        }
      });

      // Frame camera comfortably
      if (cameraRef.current && controlsRef.current) {
        cameraRef.current.position.set(1.8, 1.2, 2.2);
        controlsRef.current.target.set(0, 0.45, 0);
        controlsRef.current.update();
      }

      setupModelInScene(pivotGroup, true);
    };

    // Initialize GLTFLoader
    const loader = new GLTFLoader();
    try {
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
      loader.setDRACOLoader(dracoLoader);
    } catch (dracoErr) {
      console.warn('DRACOLoader not available:', dracoErr);
    }

    // Check if modelUrl explicitly points to a .skp file
    const isSkpUrl = Boolean(
      modelUrl && (
        modelUrl.toLowerCase().endsWith('.skp') || 
        modelUrl.toLowerCase().includes('.skp?') ||
        modelUrl.toLowerCase().includes('_skp')
      )
    );

    if (isSkpUrl) {
      setErrorMessage('Arquivo SketchUp (.skp) registrado. Utilize o Conversor SKP → GLB no painel para gerar a versão 3D interativa.');
      loadProceduralFallback('Arquivo técnico .skp');
      return;
    }

    // Helper to safely inspect buffer before passing to GLTFLoader
    const validateGltfBuffer = (buffer: ArrayBuffer): { valid: boolean; isSkp: boolean; reason?: string } => {
      if (!buffer || buffer.byteLength < 4) {
        return { valid: false, isSkp: false, reason: 'Arquivo vazio ou truncado' };
      }

      const view = new DataView(buffer);
      const magicLE = view.getUint32(0, true);
      // Binary glTF (GLB) magic is 0x46546C67 ('glTF')
      if (magicLE === 0x46546C67) {
        return { valid: true, isSkp: false };
      }

      // Check for SketchUp file headers (.skp)
      const sampleLength = Math.min(256, buffer.byteLength);
      const sampleBytes = new Uint8Array(buffer.slice(0, sampleLength));
      let ascii = '';
      for (let i = 0; i < sampleLength; i++) {
        const c = sampleBytes[i];
        if (c >= 32 && c <= 126) ascii += String.fromCharCode(c);
      }

      const hasSkpSignature = 
        ascii.includes('SketchUp') || 
        ascii.includes('Sketch') || 
        (sampleBytes[0] === 0x50 && sampleBytes[1] === 0x4B && ascii.includes('.skp'));

      if (hasSkpSignature) {
        return {
          valid: false,
          isSkp: true,
          reason: 'Arquivo SketchUp (.skp)'
        };
      }

      // Check for JSON text glTF
      try {
        const decoded = new TextDecoder('utf-8', { fatal: false }).decode(sampleBytes).trim();
        if (decoded.startsWith('{')) {
          return { valid: true, isSkp: false };
        }
      } catch {
        // ignore
      }

      return { valid: false, isSkp: false, reason: 'Formato não reconhecido como glTF/GLB' };
    };

    const safeParseGltfBuffer = (buffer: ArrayBuffer, context: string) => {
      const validation = validateGltfBuffer(buffer);
      if (!validation.valid) {
        if (validation.isSkp) {
          console.info(`Visualizador 3D [${context}]: Arquivo SketchUp (.skp) detectado. O formato .skp precisa ser convertido para .glb no Conversor 3D.`);
          setErrorMessage('Arquivo SketchUp (.skp) detectado. Utilize o Conversor SKP → GLB no painel para habilitar a visualização 3D.');
        } else {
          console.warn(`Visualizador 3D [${context}]: O arquivo não é um binário glTF/GLB válido (${validation.reason}).`);
          setErrorMessage('O arquivo fornecido não é um modelo .GLB válido. Exibindo modelo de referência.');
        }
        loadProceduralFallback(validation.isSkp ? 'Arquivo .skp detectado' : 'Formato incompatível');
        return;
      }

      try {
        loader.parse(
          buffer,
          '',
          (gltf) => processLoadedGltfScene(gltf),
          (err) => {
            console.error(`Erro ao interpretar modelo 3D [${context}]:`, err);
            setErrorMessage('O arquivo 3D enviado possui geometria ou texturas incompatíveis. Exibindo modelo de referência.');
            loadProceduralFallback('Erro no callback do GLTFLoader');
          }
        );
      } catch (syncParseErr) {
        console.warn(`Exceção síncrona capturada ao analisar modelo 3D [${context}]:`, syncParseErr);
        setErrorMessage('Não foi possível interpretar a estrutura do arquivo 3D. Exibindo modelo de referência.');
        loadProceduralFallback('Exceção no parse do GLB');
      }
    };

    // Check if we have an in-memory cached file for this URL or ProductId
    const cachedFile = (modelUrl ? getModelFile(modelUrl) : undefined) || 
                       (productId ? getModelFile(productId) : undefined);

    const isGlbOrGltf = Boolean(
      cachedFile ||
      modelFormat === 'glb' ||
      modelFormat === 'gltf' ||
      (modelUrl && (
        modelUrl.startsWith('blob:') ||
        modelUrl.startsWith('data:') ||
        modelUrl.startsWith('http://') ||
        modelUrl.startsWith('https://') ||
        modelUrl.startsWith('/') ||
        modelUrl.toLowerCase().includes('.glb') ||
        modelUrl.toLowerCase().includes('.gltf')
      ))
    );

    if (isGlbOrGltf && modelFormat !== 'procedural') {
      if (cachedFile) {
        // Load directly from ArrayBuffer or File (Instant, Zero Network, Zero CORS)
        setLoadingProgress(40);
        const handleBuffer = (buffer: ArrayBuffer) => {
          setLoadingProgress(70);
          safeParseGltfBuffer(buffer, 'Memória local');
        };

        if (cachedFile instanceof ArrayBuffer) {
          handleBuffer(cachedFile);
        } else if (cachedFile instanceof Blob) {
          cachedFile.arrayBuffer()
            .then(handleBuffer)
            .catch((err) => {
              console.error('Erro ao ler buffer do arquivo:', err);
              loadProceduralFallback('Erro ao ler blob');
            });
        }
      } else if (modelUrl) {
        // Load from URL (blob:, data:, relative /models/..., or remote http/https)
        setLoadingProgress(30);

        // Determine effective fetch URL: if remote http/https, route via server proxy to prevent browser CORS
        const isRemoteHttp = modelUrl.startsWith('http://') || modelUrl.startsWith('https://');
        const effectiveUrl = isRemoteHttp 
          ? `/api/proxy-glb?url=${encodeURIComponent(modelUrl)}` 
          : modelUrl;

        fetch(effectiveUrl)
          .then((res) => {
            if (!res.ok) throw new Error(`Falha ao obter arquivo 3D (HTTP ${res.status})`);
            return res.arrayBuffer();
          })
          .then((buffer) => {
            setLoadingProgress(75);
            safeParseGltfBuffer(buffer, 'Fetch de URL');
          })
          .catch((fetchErr) => {
            console.warn('Aviso ao carregar modelo 3D remoto:', fetchErr?.message || fetchErr);
            // If proxy failed and it was a remote URL, try direct fetch as fallback
            if (isRemoteHttp) {
              fetch(modelUrl)
                .then((r) => {
                  if (!r.ok) throw new Error('HTTP ' + r.status);
                  return r.arrayBuffer();
                })
                .then((buf) => {
                  safeParseGltfBuffer(buf, 'Fetch fallback direto');
                })
                .catch(() => {
                  setErrorMessage('O arquivo 3D remoto não pôde ser baixado. Exibindo modelo de referência.');
                  loadProceduralFallback('Falha de rede');
                });
            } else {
              setErrorMessage('Não foi possível carregar o arquivo .GLB especificado. Exibindo modelo de referência.');
              loadProceduralFallback('Falha de rede local');
            }
          });
      } else {
        loadProceduralFallback('Nenhum arquivo ou URL informado');
      }
    } else {
      loadProceduralFallback('Modelo configurado como procedural');
    }

    // 9. Resize Handler
    const handleResize = () => {
      if (!mountEl || !renderer || !camera) return;
      const w = mountEl.clientWidth;
      const h = mountEl.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // 10. Animation Render Loop
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 11. Cleanup on Unmount
    return () => {
      isDisposed = true;
      window.removeEventListener('resize', handleResize);

      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }

      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });

      shadowTexture.dispose();
      appliedOverrideMatsRef.current.forEach((mat) => mat.dispose());
      appliedOverrideMatsRef.current = [];
      originalMaterialsRef.current.clear();
      renderer.dispose();
      if (mountEl.contains(renderer.domElement)) {
        mountEl.removeChild(renderer.domElement);
      }
    };
  }, [modelUrl, modelFormat, productId, productName, productCategory, reloadTrigger]);

  return (
    <div 
      ref={containerRef}
      className={`relative w-full ${/\bh-/.test(className) ? '' : 'h-[520px] lg:h-[620px]'} bg-[#F7F6F2] rounded overflow-hidden select-none border border-[#D9D1C5]/60 flex flex-col items-center justify-center ${className}`}
    >
      {/* 3D Canvas Mount Point */}
      <div 
        ref={canvasMountRef} 
        className="w-full h-full cursor-grab active:cursor-grabbing outline-none"
        title="Arraste para rotacionar · Scroll para aproximar"
      />

      {/* Top Header Badge & Spec Summary (Minimal, Clean) */}
      <div className="absolute top-4 left-4 z-20 pointer-events-none flex items-center gap-2">
        <div className="bg-[#242424]/95 text-white px-3 py-1.5 rounded text-xs font-medium tracking-wider uppercase flex items-center gap-2 border border-white/10 shadow-sm pointer-events-auto">
          <Sparkles className="w-3.5 h-3.5 text-[#D9B982]" />
          <span>Visualização 3D Interativa</span>
        </div>
      </div>

      {/* Top-Right Helper Hint */}
      <div className="absolute top-4 right-4 z-20 pointer-events-none hidden sm:flex items-center gap-2">
        <div className="bg-white/95 text-[#242424] px-3 py-1.5 rounded text-xs font-medium border border-[#D9D1C5]/80 shadow-xs">
          <span>Arraste para girar · Use + e - ou o mouse para aproximar</span>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-30 bg-[#F7F6F2]/95 flex flex-col items-center justify-center space-y-3">
          <div className="w-10 h-10 border-2 border-[#A58A60] border-t-transparent rounded-full animate-spin" />
          <div className="text-center space-y-1">
            <p className="font-serif text-lg text-[#242424] font-medium">
              Preparando Modelo 3D
            </p>
            <p className="text-sm text-[#5A5752]">
              Carregando peça, iluminação e materiais ({loadingProgress}%)
            </p>
          </div>
        </div>
      )}

      {/* Error Boundary Banner (Non-blocking, with retry) */}
      {errorMessage && (
        <div className="absolute top-14 inset-x-4 z-30 max-w-lg mx-auto bg-amber-50/95 border border-amber-300 text-amber-900 p-3 rounded-lg shadow-lg flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <p className="line-clamp-2">{errorMessage}</p>
          </div>
          <button
            onClick={() => setReloadTrigger((prev) => prev + 1)}
            className="px-3 py-1.5 bg-amber-800 text-white rounded text-xs uppercase font-medium hover:bg-amber-900 shrink-0 flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Recarregar</span>
          </button>
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Ergonomic, Zero Viewport Occlusion) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-auto max-w-[94vw]">
        <div className="bg-[#242424]/95 text-white px-3.5 py-2 rounded-2xl sm:rounded-full border border-white/10 shadow-xl flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-xs">
          {/* Explicit Zoom Out & Zoom In Buttons */}
          <div className="flex items-center gap-1 bg-white/10 rounded-full p-0.5">
            <button
              type="button"
              onClick={() => handleZoomStep('out')}
              className="px-2 py-1 hover:bg-white/15 rounded-full transition-colors text-white/95 hover:text-white cursor-pointer flex items-center gap-1 font-medium"
              title="Afastar câmera (Zoom -)"
              aria-label="Afastar câmera"
            >
              <ZoomOut className="w-3.5 h-3.5" />
              <span>-</span>
            </button>
            <button
              type="button"
              onClick={() => handleZoomStep('in')}
              className="px-2 py-1 hover:bg-white/15 rounded-full transition-colors text-white/95 hover:text-white cursor-pointer flex items-center gap-1 font-medium"
              title="Aproximar câmera (Zoom +)"
              aria-label="Aproximar câmera"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span>+</span>
            </button>
          </div>

          {/* Labeled Reset Camera View */}
          <button
            type="button"
            onClick={handleResetCamera}
            className="px-2.5 py-1.5 hover:bg-white/10 rounded-full transition-colors text-white/95 hover:text-white cursor-pointer flex items-center gap-1.5 font-medium text-xs"
            title="Centralizar móvel na tela"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Centralizar</span>
          </button>

          {/* Toggle Auto Rotation */}
          <button
            type="button"
            onClick={handleToggleAutoRotate}
            className={`px-3 py-1.5 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer font-medium text-xs ${
              isAutoRotating ? 'bg-[#A58A60] text-white' : 'hover:bg-white/10 text-white/90'
            }`}
            title="Girar móvel sozinho"
          >
            {isAutoRotating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isAutoRotating ? 'Pausar Giro' : 'Girar Auto'}</span>
          </button>

          <div className="w-[1px] h-4 bg-white/20" />

          {/* Finish & Material Switcher Trigger */}
          {allowFinishCustomization && (
            <>
              <button
                onClick={() => setIsFinishDrawerOpen(!isFinishDrawerOpen)}
                className={`px-3 py-1.5 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer font-medium text-xs ${
                  isFinishDrawerOpen ? 'bg-[#A58A60] text-white' : 'hover:bg-white/10 text-white/95'
                }`}
                title="Trocar tecido, madeira, mármore ou cor"
              >
                <Palette className="w-4 h-4" />
                <span className="hidden sm:inline">Acabamento:</span>
                <span className="font-semibold text-[#EAE4DA] max-w-[140px] truncate">
                  {isOriginalFinish ? 'Original' : selectedFinishPreset?.name || 'Personalizado'}
                </span>
              </button>

              {!isOriginalFinish && (
                <button
                  onClick={handleRestoreOriginalFinish}
                  className="px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-[#A58A60] text-white transition-colors flex items-center gap-1 cursor-pointer text-xs font-medium shrink-0"
                  title="Voltar para o acabamento original da peça"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Original</span>
                </button>
              )}
            </>
          )}

          <div className="w-[1px] h-4 bg-white/20" />

          {/* Fullscreen Button */}
          <button
            onClick={handleToggleFullscreen}
            className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/95 hover:text-white cursor-pointer"
            title={isFullscreen ? 'Sair da Tela Cheia' : 'Ampliar em Tela Cheia'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Interactive Finishes Drawer Overlay */}
      {isFinishDrawerOpen && (
        <div className="absolute inset-x-3 sm:inset-x-4 bottom-18 sm:bottom-20 z-30 max-w-2xl mx-auto max-h-[72%] flex flex-col bg-white rounded-xl p-4 sm:p-5 border border-[#D9D1C5] shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-start justify-between pb-3 mb-3 border-b border-[#F7F6F2] shrink-0 gap-2">
            <div className="space-y-0.5">
              <h4 className="font-serif text-lg text-[#242424] font-medium flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#A58A60]" />
                <span>Trocar Tecido, Madeira ou Cor ({LUXURY_FINISH_PRESETS.length} opções)</span>
              </h4>
              <p className="text-xs text-[#5A5752]">
                Clique em qualquer material abaixo para aplicar no móvel em 3D ou restaure o original.
              </p>
            </div>
            <button
              onClick={() => setIsFinishDrawerOpen(false)}
              className="p-1.5 hover:bg-[#F7F6F2] text-[#5A5752] hover:text-[#242424] rounded-full cursor-pointer shrink-0"
              aria-label="Fechar acabamentos"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Original Finish Reset Bar + Category Filter Tabs */}
          <div className="space-y-2.5 mb-3 shrink-0">
            <button
              type="button"
              onClick={handleRestoreOriginalFinish}
              className={`w-full px-3 py-2.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                isOriginalFinish
                  ? 'border-[#A58A60] bg-[#F7F6F2] text-[#242424] shadow-xs'
                  : 'border-[#D9D1C5] bg-white hover:border-[#242424] text-[#242424]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <RotateCcw className={`w-4 h-4 shrink-0 ${isOriginalFinish ? 'text-[#A58A60]' : 'text-[#242424]'}`} />
                <div className="min-w-0">
                  <div className="text-xs sm:text-[13px] font-semibold truncate">
                    Acabamento Original (Padrão da Peça)
                  </div>
                  <div className="text-xs text-[#5A5752] truncate">
                    {isOriginalFinish
                      ? 'Mostrando a cor e o material originais desta peça'
                      : 'Clique aqui para voltar ao acabamento original'}
                  </div>
                </div>
              </div>
              {isOriginalFinish ? (
                <span className="text-xs uppercase tracking-wider font-semibold text-[#8C734B] flex items-center gap-1 shrink-0">
                  <Check className="w-3.5 h-3.5" />
                  <span>Ativo</span>
                </span>
              ) : (
                <span className="px-2.5 py-1 bg-[#242424] text-white rounded text-xs uppercase tracking-wider font-medium shrink-0">
                  Restaurar
                </span>
              )}
            </button>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'fabric', label: 'Tecidos & Bouclés' },
                  { id: 'leather', label: 'Couros & Camurças' },
                  { id: 'wood_lacquer', label: 'Madeiras & Lacas' },
                  { id: 'marble', label: 'Mármores' },
                  { id: 'metal', label: 'Metais' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFinishTab(tab.id)}
                  className={`px-3 py-1.5 rounded border transition-colors whitespace-nowrap cursor-pointer ${
                    activeFinishTab === tab.id
                      ? 'bg-[#242424] text-white border-[#242424] font-medium'
                      : 'bg-[#F7F6F2] text-[#5A5752] border-[#D9D1C5]/80 hover:text-[#242424]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 overflow-y-auto pr-1 flex-1 min-h-0">
            {(
              [
                {
                  key: 'fabric',
                  title: 'Tecidos, Linhões & Veludos',
                  categories: ['fabric'] as FinishCategory[],
                  visible: activeFinishTab === 'all' || activeFinishTab === 'fabric',
                },
                {
                  key: 'leather',
                  title: 'Couros Naturais & Camurças',
                  categories: ['leather'] as FinishCategory[],
                  visible: activeFinishTab === 'all' || activeFinishTab === 'leather',
                },
                {
                  key: 'wood_lacquer',
                  title: 'Madeiras Maciças & Lacas',
                  categories: ['wood', 'lacquer'] as FinishCategory[],
                  visible: activeFinishTab === 'all' || activeFinishTab === 'wood_lacquer',
                },
                {
                  key: 'marble',
                  title: 'Mármores & Pedras Naturais',
                  categories: ['marble'] as FinishCategory[],
                  visible: activeFinishTab === 'all' || activeFinishTab === 'marble',
                },
                {
                  key: 'metal',
                  title: 'Metais Arquitetônicos',
                  categories: ['metal'] as FinishCategory[],
                  visible: activeFinishTab === 'all' || activeFinishTab === 'metal',
                },
              ]
            )
              .filter((section) => section.visible)
              .map((section) => {
                const sectionPresets = LUXURY_FINISH_PRESETS.filter((p) =>
                  section.categories.includes(p.category)
                );
                return (
                  <div key={section.key} className="space-y-2">
                    <span className="text-xs uppercase tracking-wider text-[#8C734B] font-semibold block">
                      {section.title}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {sectionPresets.map((preset) => {
                        const isSelected = !isOriginalFinish && selectedFinishPreset?.id === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleSelectFinish(preset)}
                            className={`p-2.5 rounded text-left border flex items-center gap-2 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-[#A58A60] bg-[#F7F6F2] shadow-xs'
                                : 'border-[#D9D1C5]/80 hover:border-[#242424]'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-black/15 shrink-0 shadow-xs"
                              style={{ backgroundColor: preset.color }}
                            />
                            <span className="text-xs sm:text-[13px] text-[#242424] truncate flex-1">{preset.name}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-[#A58A60] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
};
