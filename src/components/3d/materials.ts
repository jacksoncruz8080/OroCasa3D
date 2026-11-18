import * as THREE from 'three';

// Procedural Canvas Textures for PBR Materials (Zero external 404 dependencies)
function createLinenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EBE7DF';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cross-hatch weaving
  ctx.strokeStyle = '#DDD8CE';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
  }

  // Micro fiber noise
  const imgData = ctx.getImageData(0, 0, 512, 512);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const noise = (Math.random() - 0.5) * 12;
    data[i] = Math.min(255, Math.max(0, data[i] + noise));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise));
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createLeatherNormalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Default normal map purple/blue (128, 128, 255)
  ctx.fillStyle = 'rgb(128, 128, 255)';
  ctx.fillRect(0, 0, 256, 256);

  // Organic pebble cellular noise
  for (let x = 0; x < 256; x += 8) {
    for (let y = 0; y < 256; y += 8) {
      const radius = 2.5 + Math.random() * 2;
      const nx = 120 + Math.floor(Math.random() * 25);
      const ny = 120 + Math.floor(Math.random() * 25);
      ctx.fillStyle = `rgb(${nx}, ${ny}, 245)`;
      ctx.beginPath();
      ctx.arc(x + Math.random() * 4, y + Math.random() * 4, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  return texture;
}

function createWoodTexture(baseColorHex: string, grainColorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColorHex;
  ctx.fillRect(0, 0, 512, 512);

  // Flowing cathedral wood grain
  ctx.strokeStyle = grainColorHex;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 512; i += 6) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    const wave = Math.sin(i * 0.05) * 18 + Math.cos(i * 0.02) * 12;
    ctx.bezierCurveTo(160, i + wave, 320, i - wave, 512, i + wave * 0.5);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Preset luxury finishes for ORO CASA furniture
export interface FinishPreset {
  id: string;
  name: string;
  category: 'fabric' | 'leather' | 'wood' | 'marble' | 'metal';
  color: string;
  roughness: number;
  metalness: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  sheen?: number;
  sheenRoughness?: number;
  sheenColor?: string;
  textureType?: 'linen' | 'leather' | 'wood_walnut' | 'wood_ebony' | 'wood_oak';
}

export const LUXURY_FINISH_PRESETS: FinishPreset[] = [
  // Tecidos
  {
    id: 'boucle-cru',
    name: 'Bouclé Italiano Cru',
    category: 'fabric',
    color: '#EDE8DF',
    roughness: 0.92,
    metalness: 0.02,
    sheen: 0.4,
    sheenRoughness: 0.8,
    sheenColor: '#FFFFFF',
    textureType: 'linen',
  },
  {
    id: 'linho-areia',
    name: 'Linho Rústico Areia',
    category: 'fabric',
    color: '#D8CFBF',
    roughness: 0.88,
    metalness: 0.02,
    sheen: 0.2,
    textureType: 'linen',
  },
  {
    id: 'veludo-grafite',
    name: 'Veludo Seda Grafite',
    category: 'fabric',
    color: '#343332',
    roughness: 0.65,
    metalness: 0.1,
    sheen: 0.9,
    sheenRoughness: 0.4,
    sheenColor: '#5C5956',
  },

  // Couros
  {
    id: 'couro-conhaque',
    name: 'Couro Soleta Conhaque',
    category: 'leather',
    color: '#8A4A28',
    roughness: 0.38,
    metalness: 0.05,
    clearcoat: 0.25,
    clearcoatRoughness: 0.3,
    textureType: 'leather',
  },
  {
    id: 'couro-ebano',
    name: 'Couro Preto Ébano',
    category: 'leather',
    color: '#1D1C1B',
    roughness: 0.42,
    metalness: 0.06,
    clearcoat: 0.2,
    textureType: 'leather',
  },
  {
    id: 'couro-caramelo',
    name: 'Couro Nobuk Caramelo',
    category: 'leather',
    color: '#AF7646',
    roughness: 0.52,
    metalness: 0.04,
    textureType: 'leather',
  },

  // Madeiras
  {
    id: 'nogueira-natural',
    name: 'Nogueira Americana',
    category: 'wood',
    color: '#4B3621',
    roughness: 0.35,
    metalness: 0.04,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
    textureType: 'wood_walnut',
  },
  {
    id: 'nogueira-ebano',
    name: 'Nogueira Ébano Carbono',
    category: 'wood',
    color: '#211E1D',
    roughness: 0.32,
    metalness: 0.05,
    clearcoat: 0.4,
    textureType: 'wood_ebony',
  },
  {
    id: 'carvalho-natural',
    name: 'Carvalho Europeu Natural',
    category: 'wood',
    color: '#A89274',
    roughness: 0.42,
    metalness: 0.03,
    clearcoat: 0.25,
    textureType: 'wood_oak',
  },

  // Mármore & Metais
  {
    id: 'calacatta-vagli',
    name: 'Mármore Calacatta Vagli',
    category: 'marble',
    color: '#F4F2EB',
    roughness: 0.15,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  },
  {
    id: 'nero-marquina',
    name: 'Mármore Nero Marquina',
    category: 'marble',
    color: '#1C1B1A',
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  },
  {
    id: 'latao-escovado',
    name: 'Latão Maciço ORO Escovado',
    category: 'metal',
    color: '#A58A60',
    roughness: 0.28,
    metalness: 0.92,
  },
];

// Cache textures to avoid rebuilding repeatedly
const textureCache: Record<string, THREE.CanvasTexture> = {};

export function createMaterialFromPreset(preset: FinishPreset): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(preset.color),
    roughness: preset.roughness,
    metalness: preset.metalness,
  });

  if (preset.clearcoat !== undefined) {
    mat.clearcoat = preset.clearcoat;
    mat.clearcoatRoughness = preset.clearcoatRoughness ?? 0.2;
  }

  if (preset.sheen !== undefined) {
    mat.sheen = preset.sheen;
    mat.sheenRoughness = preset.sheenRoughness ?? 0.5;
    if (preset.sheenColor) {
      mat.sheenColor = new THREE.Color(preset.sheenColor);
    }
  }

  // Apply procedural maps
  if (preset.textureType === 'linen') {
    if (!textureCache['linen']) textureCache['linen'] = createLinenTexture();
    mat.map = textureCache['linen'];
  } else if (preset.textureType === 'leather') {
    if (!textureCache['leather']) textureCache['leather'] = createLeatherNormalTexture();
    mat.normalMap = textureCache['leather'];
    mat.normalScale = new THREE.Vector2(0.35, 0.35);
  } else if (preset.textureType === 'wood_walnut') {
    if (!textureCache['wood_walnut']) textureCache['wood_walnut'] = createWoodTexture('#573E26', '#3D2814');
    mat.map = textureCache['wood_walnut'];
  } else if (preset.textureType === 'wood_ebony') {
    if (!textureCache['wood_ebony']) textureCache['wood_ebony'] = createWoodTexture('#2A2624', '#171514');
    mat.map = textureCache['wood_ebony'];
  } else if (preset.textureType === 'wood_oak') {
    if (!textureCache['wood_oak']) textureCache['wood_oak'] = createWoodTexture('#B5A082', '#8F7B60');
    mat.map = textureCache['wood_oak'];
  }

  mat.needsUpdate = true;
  return mat;
}
