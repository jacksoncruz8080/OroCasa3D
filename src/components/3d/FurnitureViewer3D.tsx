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
  Check
} from 'lucide-react';
import { 
  LUXURY_FINISH_PRESETS, 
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
  const [selectedFinishPreset, setSelectedFinishPreset] = useState<FinishPreset>(() => {
    if (initialFinishName) {
      const match = LUXURY_FINISH_PRESETS.find(
        (p) => p.name.toLowerCase().includes(initialFinishName.toLowerCase()) || 
               initialFinishName.toLowerCase().includes(p.name.toLowerCase())
      );
      if (match) return match;
    }
    if (productCategory.includes('aparador') || productCategory.includes('complementos')) {
      return LUXURY_FINISH_PRESETS[6]; // Nogueira
    }
    if (productCategory.includes('mesa')) {
      return LUXURY_FINISH_PRESETS[9]; // Calacatta
    }
    return LUXURY_FINISH_PRESETS[0]; // Bouclé
  });

  // Three.js mutable references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const currentModelGroupRef = useRef<THREE.Group | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const isSoftwareGlRef = useRef<boolean>(false);
  const isExternalModelRef = useRef<boolean>(false);

  // Default camera target & position for reset
  const defaultCameraPos = useRef<THREE.Vector3>(new THREE.Vector3(1.8, 1.2, 2.2));
  const defaultTarget = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.45, 0));

  // Update material on meshes
  const applyMaterialToModel = useCallback((group: THREE.Group, preset: FinishPreset) => {
    const newMat = createMaterialFromPreset(preset);
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.name.toLowerCase().includes('brass') || mesh.name.toLowerCase().includes('bolt')) {
          return;
        }
        mesh.material = newMat;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }, []);

  // Handle finish selection by user
  const handleSelectFinish = (preset: FinishPreset) => {
    setSelectedFinishPreset(preset);
    if (currentModelGroupRef.current) {
      applyMaterialToModel(currentModelGroupRef.current, preset);
    }
    if (onFinishChange) {
      onFinishChange(preset.name);
    }
  };

  // Reset Camera View
  const handleResetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.copy(defaultCameraPos.current);
      controlsRef.current.target.copy(defaultTarget.current);
      controlsRef.current.update();
    }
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

      currentModelGroupRef.current = modelGroup;
      isExternalModelRef.current = isExternal;
      scene.add(modelGroup);

      // Only apply synthetic materials if it is a procedural model
      // External GLB/GLTF models keep their original textures, colors, and UV maps
      if (!isExternal) {
        applyMaterialToModel(modelGroup, selectedFinishPreset);
      }

      setIsLoading(false);
      setLoadingProgress(100);
      setErrorMessage(null);
    };

    const loadProceduralFallback = (reason?: string) => {
      if (reason) console.info('Visualizador 3D: Carregando modelo procedural ORO CASA:', reason);
      const proceduralModel = createProceduralFurniture(
        productName.toLowerCase() + '_' + productCategory.toLowerCase(),
        selectedFinishPreset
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
      renderer.dispose();
      if (mountEl.contains(renderer.domElement)) {
        mountEl.removeChild(renderer.domElement);
      }
    };
  }, [modelUrl, modelFormat, productId, productName, productCategory, reloadTrigger]);

  return (
    <div 
      ref={containerRef}
      className={`relative w-full h-[520px] lg:h-[620px] bg-[#F7F6F2] rounded overflow-hidden select-none border border-[#D9D1C5]/60 flex flex-col items-center justify-center ${className}`}
    >
      {/* 3D Canvas Mount Point */}
      <div 
        ref={canvasMountRef} 
        className="w-full h-full cursor-grab active:cursor-grabbing outline-none"
        title="Arraste para rotacionar · Scroll para aproximar"
      />

      {/* Top Header Badge & Spec Summary (Minimal, Clean) */}
      <div className="absolute top-4 left-4 z-20 pointer-events-none flex items-center gap-2">
        <div className="bg-[#242424]/90 backdrop-blur-xs text-white px-3 py-1.5 rounded text-[11px] font-medium tracking-wider uppercase flex items-center gap-2 border border-white/10 shadow-sm pointer-events-auto">
          <Sparkles className="w-3.5 h-3.5 text-[#A58A60]" />
          <span>Visualização 3D ORO CASA</span>
        </div>
      </div>

      {/* Top-Right Helper Hint */}
      <div className="absolute top-4 right-4 z-20 pointer-events-none hidden sm:flex items-center gap-2">
        <div className="bg-white/80 backdrop-blur-xs text-[#77746F] px-3 py-1 rounded text-[11px] border border-[#D9D1C5]/60 shadow-xs">
          <span>Gire com o mouse ou toque · Zoom com a roda</span>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-30 bg-[#F7F6F2]/90 backdrop-blur-xs flex flex-col items-center justify-center space-y-3">
          <div className="w-10 h-10 border-2 border-[#A58A60] border-t-transparent rounded-full animate-spin" />
          <div className="text-center space-y-1">
            <p className="font-serif text-lg text-[#242424] font-medium">
              Processando Modelo 3D
            </p>
            <p className="text-xs text-[#77746F]">
              Carregando malhas, sombras e texturas PBR ({loadingProgress}%)
            </p>
          </div>
        </div>
      )}

      {/* Error Boundary Banner (Non-blocking, with retry) */}
      {errorMessage && (
        <div className="absolute top-14 inset-x-4 z-30 max-w-lg mx-auto bg-amber-50/95 border border-amber-300 text-amber-900 p-3 rounded-lg shadow-lg flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <p className="line-clamp-2">{errorMessage}</p>
          </div>
          <button
            onClick={() => setReloadTrigger((prev) => prev + 1)}
            className="px-2.5 py-1 bg-amber-800 text-white rounded text-[10px] uppercase font-medium hover:bg-amber-900 shrink-0 flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Recarregar</span>
          </button>
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Ergonomic, Zero Viewport Occlusion) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-auto max-w-[92vw]">
        <div className="bg-[#242424]/90 backdrop-blur-md text-white px-3 py-2 rounded-full border border-white/10 shadow-xl flex items-center gap-1.5 sm:gap-2 text-xs">
          {/* Reset Camera View */}
          <button
            onClick={handleResetCamera}
            className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/90 hover:text-white cursor-pointer"
            title="Restaurar ângulo inicial"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Toggle Auto Rotation */}
          <button
            onClick={handleToggleAutoRotate}
            className={`px-3 py-1.5 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer font-medium text-[11px] ${
              isAutoRotating ? 'bg-[#A58A60] text-white' : 'hover:bg-white/10 text-white/80'
            }`}
            title="Alternar rotação automática"
          >
            {isAutoRotating ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span className="hidden sm:inline">{isAutoRotating ? 'Pausar Giro' : 'Auto Giro'}</span>
          </button>

          <div className="w-[1px] h-4 bg-white/20" />

          {/* Finish & Material Switcher Trigger */}
          {allowFinishCustomization && (
            <button
              onClick={() => setIsFinishDrawerOpen(!isFinishDrawerOpen)}
              className={`px-3 py-1.5 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer font-medium text-[11px] ${
                isFinishDrawerOpen ? 'bg-[#A58A60] text-white' : 'hover:bg-white/10 text-white/90'
              }`}
              title="Personalizar acabamento em tempo real"
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Acabamento:</span>
              <span className="font-semibold text-[#D9D1C5] max-w-[110px] truncate">{selectedFinishPreset.name}</span>
            </button>
          )}

          <div className="w-[1px] h-4 bg-white/20" />

          {/* Fullscreen Button */}
          <button
            onClick={handleToggleFullscreen}
            className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/90 hover:text-white cursor-pointer"
            title={isFullscreen ? 'Sair da Tela Cheia' : 'Visualizar em Tela Cheia'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Interactive Finishes Drawer Overlay */}
      {isFinishDrawerOpen && (
        <div className="absolute inset-x-4 bottom-18 sm:bottom-20 z-30 max-w-xl mx-auto bg-white/95 backdrop-blur-md rounded-xl p-4 border border-[#D9D1C5] shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center justify-between pb-2 mb-3 border-b border-[#F7F6F2]">
            <div className="space-y-0.5">
              <h4 className="font-serif text-base text-[#242424] font-medium flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-[#A58A60]" />
                <span>Personalizar Acabamento PBR</span>
              </h4>
              <p className="text-[11px] text-[#77746F]">
                Alterne os tecidos, couros e madeiras nobres aplicados diretamente no modelo 3D.
              </p>
            </div>
            <button 
              onClick={() => setIsFinishDrawerOpen(false)}
              className="p-1 hover:bg-[#F7F6F2] text-[#77746F] hover:text-[#242424] rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase tracking-wider text-[#A58A60] font-semibold">Tecidos & Bouclés</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {LUXURY_FINISH_PRESETS.filter((p) => p.category === 'fabric').map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectFinish(preset)}
                    className={`p-2 rounded text-left border flex items-center gap-2 transition-all cursor-pointer ${
                      selectedFinishPreset.id === preset.id
                        ? 'border-[#A58A60] bg-[#F7F6F2] shadow-xs'
                        : 'border-[#D9D1C5]/70 hover:border-[#242424]'
                    }`}
                  >
                    <span 
                      className="w-4 h-4 rounded-full border border-black/10 shrink-0 shadow-xs" 
                      style={{ backgroundColor: preset.color }}
                    />
                    <span className="text-xs text-[#242424] truncate flex-1">{preset.name}</span>
                    {selectedFinishPreset.id === preset.id && <Check className="w-3 h-3 text-[#A58A60] shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] uppercase tracking-wider text-[#A58A60] font-semibold">Couros Naturais</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {LUXURY_FINISH_PRESETS.filter((p) => p.category === 'leather').map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectFinish(preset)}
                    className={`p-2 rounded text-left border flex items-center gap-2 transition-all cursor-pointer ${
                      selectedFinishPreset.id === preset.id
                        ? 'border-[#A58A60] bg-[#F7F6F2] shadow-xs'
                        : 'border-[#D9D1C5]/70 hover:border-[#242424]'
                    }`}
                  >
                    <span 
                      className="w-4 h-4 rounded-full border border-black/10 shrink-0 shadow-xs" 
                      style={{ backgroundColor: preset.color }}
                    />
                    <span className="text-xs text-[#242424] truncate flex-1">{preset.name}</span>
                    {selectedFinishPreset.id === preset.id && <Check className="w-3 h-3 text-[#A58A60] shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] uppercase tracking-wider text-[#A58A60] font-semibold">Madeiras Maciças & Mármores</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {LUXURY_FINISH_PRESETS.filter((p) => p.category === 'wood' || p.category === 'marble').map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectFinish(preset)}
                    className={`p-2 rounded text-left border flex items-center gap-2 transition-all cursor-pointer ${
                      selectedFinishPreset.id === preset.id
                        ? 'border-[#A58A60] bg-[#F7F6F2] shadow-xs'
                        : 'border-[#D9D1C5]/70 hover:border-[#242424]'
                    }`}
                  >
                    <span 
                      className="w-4 h-4 rounded-full border border-black/10 shrink-0 shadow-xs" 
                      style={{ backgroundColor: preset.color }}
                    />
                    <span className="text-xs text-[#242424] truncate flex-1">{preset.name}</span>
                    {selectedFinishPreset.id === preset.id && <Check className="w-3 h-3 text-[#A58A60] shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
