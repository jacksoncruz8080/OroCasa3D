import * as THREE from 'three';

// Procedural Canvas Textures for PBR Materials (Zero external 404 dependencies)
function createLinenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Neutral near-white base so preset.color tints accurately
  ctx.fillStyle = '#F7F6F3';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cross-hatch linen weaving
  ctx.strokeStyle = '#E6E3DC';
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
    const noise = (Math.random() - 0.5) * 14;
    data[i] = Math.min(255, Math.max(0, data[i] + noise));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise));
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 5);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createBoucleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F4F2EE';
  ctx.fillRect(0, 0, 512, 512);

  // Looped nubby bouclé yarn highlights & shadows
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1.5 + Math.random() * 2.5;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(210, 204, 194, 0.55)' : 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 1.6);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createLeatherNormalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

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
  texture.anisotropy = 8;
  return texture;
}

function createSuedeNormalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const imgData = ctx.createImageData(256, 256);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 122 + Math.floor(Math.random() * 14);
    data[i + 1] = 122 + Math.floor(Math.random() * 14);
    data[i + 2] = 248;
    data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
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
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 512; i += 5) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    const wave = Math.sin(i * 0.045) * 20 + Math.cos(i * 0.02) * 14;
    ctx.bezierCurveTo(160, i + wave, 320, i - wave, 512, i + wave * 0.5);
    ctx.stroke();
  }

  // Fine pore lines
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 160; i++) {
    const y = Math.random() * 512;
    const x = Math.random() * 440;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 30 + Math.random() * 50, y + (Math.random() - 0.5) * 4);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createMarbleTexture(
  baseHex: string,
  veinHex: string,
  secondaryVeinHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mineral clouding
  for (let i = 0; i < 18; i++) {
    const grad = ctx.createRadialGradient(
      Math.random() * 512,
      Math.random() * 512,
      10,
      Math.random() * 512,
      Math.random() * 512,
      120 + Math.random() * 80
    );
    grad.addColorStop(0, secondaryVeinHex);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Organic diagonal marble veins
  for (let v = 0; v < 14; v++) {
    ctx.strokeStyle = v % 3 === 0 ? veinHex : secondaryVeinHex;
    ctx.lineWidth = v % 3 === 0 ? 1.8 : 0.9;
    ctx.beginPath();
    let x = 0;
    let y = (v / 14) * 512 + (Math.random() - 0.5) * 40;
    ctx.moveTo(x, y);
    while (x < 512) {
      x += 28;
      y += (Math.random() - 0.48) * 32;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.5, 1.5);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createTravertineTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EAE2D3';
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal sedimentary travertine bands
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle =
      y % 9 === 0
        ? 'rgba(182, 166, 140, 0.25)'
        : y % 6 === 0
        ? 'rgba(250, 247, 240, 0.35)'
        : 'rgba(205, 191, 168, 0.14)';
    ctx.fillRect(0, y, 512, 2);
  }

  // Natural porous pits
  ctx.fillStyle = 'rgba(145, 128, 102, 0.24)';
  for (let i = 0; i < 240; i++) {
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 14, 1.5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export type FinishCategory = 'fabric' | 'leather' | 'wood' | 'lacquer' | 'marble' | 'metal';

// Preset luxury finishes for ORO CASA loose furniture
export interface FinishPreset {
  id: string;
  name: string;
  category: FinishCategory;
  color: string;
  roughness: number;
  metalness: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  sheen?: number;
  sheenRoughness?: number;
  sheenColor?: string;
  anisotropy?: number;
  textureType?:
    | 'linen'
    | 'boucle'
    | 'leather'
    | 'suede'
    | 'wood_walnut'
    | 'wood_ebony'
    | 'wood_oak'
    | 'wood_freijo'
    | 'wood_tauari'
    | 'marble_calacatta'
    | 'marble_nero'
    | 'marble_travertine'
    | 'marble_verde';
}

export const LUXURY_FINISH_PRESETS: FinishPreset[] = [
  // ================= TECIDOS & BOUCLÉS =================
  {
    id: 'boucle-cru',
    name: 'Bouclé Italiano Cru',
    category: 'fabric',
    color: '#EDE8DF',
    roughness: 0.92,
    metalness: 0.02,
    sheen: 0.45,
    sheenRoughness: 0.8,
    sheenColor: '#FFFFFF',
    textureType: 'boucle',
  },
  {
    id: 'boucle-fendi',
    name: 'Bouclé Fendi Nude',
    category: 'fabric',
    color: '#CFC3B2',
    roughness: 0.9,
    metalness: 0.02,
    sheen: 0.4,
    sheenRoughness: 0.78,
    sheenColor: '#EFE9DF',
    textureType: 'boucle',
  },
  {
    id: 'boucle-terracota',
    name: 'Bouclé Terracota Queimado',
    category: 'fabric',
    color: '#9E5B40',
    roughness: 0.89,
    metalness: 0.02,
    sheen: 0.4,
    sheenRoughness: 0.75,
    sheenColor: '#C48165',
    textureType: 'boucle',
  },
  {
    id: 'linho-areia',
    name: 'Linho Belga Areia',
    category: 'fabric',
    color: '#D8CFBF',
    roughness: 0.88,
    metalness: 0.02,
    sheen: 0.25,
    textureType: 'linen',
  },
  {
    id: 'linho-cinza-urbano',
    name: 'Linho Mescla Cinza Urbano',
    category: 'fabric',
    color: '#8E8D89',
    roughness: 0.87,
    metalness: 0.02,
    sheen: 0.25,
    textureType: 'linen',
  },
  {
    id: 'linho-oliva',
    name: 'Linho Oliva Sálvia',
    category: 'fabric',
    color: '#6D745E',
    roughness: 0.88,
    metalness: 0.02,
    sheen: 0.25,
    textureType: 'linen',
  },
  {
    id: 'veludo-grafite',
    name: 'Veludo Seda Grafite',
    category: 'fabric',
    color: '#343332',
    roughness: 0.62,
    metalness: 0.08,
    sheen: 0.95,
    sheenRoughness: 0.35,
    sheenColor: '#696662',
  },
  {
    id: 'veludo-petroleo',
    name: 'Veludo Azul Petróleo',
    category: 'fabric',
    color: '#243E4D',
    roughness: 0.6,
    metalness: 0.08,
    sheen: 0.95,
    sheenRoughness: 0.35,
    sheenColor: '#4E748A',
  },
  {
    id: 'veludo-esmeralda',
    name: 'Veludo Esmeralda Atelier',
    category: 'fabric',
    color: '#234235',
    roughness: 0.6,
    metalness: 0.08,
    sheen: 0.95,
    sheenRoughness: 0.35,
    sheenColor: '#4A7863',
  },

  // ================= COUROS NATURAIS & CAMURÇAS =================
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
    id: 'couro-caramelo',
    name: 'Couro Nobuk Caramelo',
    category: 'leather',
    color: '#AF7646',
    roughness: 0.5,
    metalness: 0.04,
    clearcoat: 0.15,
    textureType: 'leather',
  },
  {
    id: 'couro-espresso',
    name: 'Couro Café Espresso',
    category: 'leather',
    color: '#3C281E',
    roughness: 0.4,
    metalness: 0.05,
    clearcoat: 0.22,
    clearcoatRoughness: 0.28,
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
    id: 'couro-taupe',
    name: 'Couro Taupe Fendi',
    category: 'leather',
    color: '#998B7C',
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.18,
    textureType: 'leather',
  },
  {
    id: 'camurca-avela',
    name: 'Camurça Natural Avelã',
    category: 'leather',
    color: '#9C7E62',
    roughness: 0.82,
    metalness: 0.02,
    sheen: 0.55,
    sheenRoughness: 0.7,
    sheenColor: '#C4A88C',
    textureType: 'suede',
  },

  // ================= MADEIRAS MACIÇAS =================
  {
    id: 'nogueira-natural',
    name: 'Nogueira Americana',
    category: 'wood',
    color: '#755336',
    roughness: 0.36,
    metalness: 0.04,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
    textureType: 'wood_walnut',
  },
  {
    id: 'freijo-mel',
    name: 'Freijó Mel Brasileiro',
    category: 'wood',
    color: '#BA8C59',
    roughness: 0.38,
    metalness: 0.03,
    clearcoat: 0.28,
    clearcoatRoughness: 0.28,
    textureType: 'wood_freijo',
  },
  {
    id: 'carvalho-natural',
    name: 'Carvalho Europeu Natural',
    category: 'wood',
    color: '#C7B08F',
    roughness: 0.44,
    metalness: 0.03,
    clearcoat: 0.22,
    textureType: 'wood_oak',
  },
  {
    id: 'tauari-lavado',
    name: 'Tauari Lavado Claro',
    category: 'wood',
    color: '#DFCEB4',
    roughness: 0.48,
    metalness: 0.02,
    clearcoat: 0.15,
    textureType: 'wood_tauari',
  },
  {
    id: 'imbuia-envelhecida',
    name: 'Imbuia Envelhecida',
    category: 'wood',
    color: '#523828',
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.35,
    textureType: 'wood_walnut',
  },
  {
    id: 'nogueira-ebano',
    name: 'Nogueira Ébano Carbono',
    category: 'wood',
    color: '#2A2624',
    roughness: 0.32,
    metalness: 0.05,
    clearcoat: 0.4,
    textureType: 'wood_ebony',
  },

  // ================= LACAS ACETINADAS =================
  {
    id: 'laca-offwhite',
    name: 'Laca Off-White Acetinada',
    category: 'lacquer',
    color: '#F0EDE6',
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
  },
  {
    id: 'laca-fendi',
    name: 'Laca Fendi Fosca',
    category: 'lacquer',
    color: '#B4A899',
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.2,
    clearcoatRoughness: 0.35,
  },
  {
    id: 'laca-preto-fosco',
    name: 'Laca Preto Carbono Fosco',
    category: 'lacquer',
    color: '#222120',
    roughness: 0.4,
    metalness: 0.04,
    clearcoat: 0.2,
    clearcoatRoughness: 0.32,
  },

  // ================= MÁRMORES & PEDRAS NATURAIS =================
  {
    id: 'calacatta-vagli',
    name: 'Mármore Calacatta Vagli',
    category: 'marble',
    color: '#F6F4EE',
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    textureType: 'marble_calacatta',
  },
  {
    id: 'travertino-romano',
    name: 'Travertino Romano Natural',
    category: 'marble',
    color: '#E5DBC9',
    roughness: 0.36,
    metalness: 0.03,
    clearcoat: 0.25,
    clearcoatRoughness: 0.28,
    textureType: 'marble_travertine',
  },
  {
    id: 'nero-marquina',
    name: 'Mármore Nero Marquina',
    category: 'marble',
    color: '#201F1E',
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.88,
    clearcoatRoughness: 0.1,
    textureType: 'marble_nero',
  },
  {
    id: 'verde-alpi',
    name: 'Mármore Verde Alpi',
    category: 'marble',
    color: '#253D32',
    roughness: 0.17,
    metalness: 0.06,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
    textureType: 'marble_verde',
  },

  // ================= METAIS ARQUITETÔNICOS =================
  {
    id: 'latao-escovado',
    name: 'Latão Maciço ORO Escovado',
    category: 'metal',
    color: '#A58A60',
    roughness: 0.26,
    metalness: 0.94,
    anisotropy: 0.75,
  },
  {
    id: 'bronze-envelhecido',
    name: 'Bronze Envelhecido',
    category: 'metal',
    color: '#5C4938',
    roughness: 0.34,
    metalness: 0.88,
    anisotropy: 0.65,
  },
  {
    id: 'champanhe-metalizado',
    name: 'Champanhe Metalizado',
    category: 'metal',
    color: '#C8B59B',
    roughness: 0.24,
    metalness: 0.92,
    anisotropy: 0.7,
  },
  {
    id: 'inox-escovado',
    name: 'Aço Inox Escovado',
    category: 'metal',
    color: '#C7C9CB',
    roughness: 0.22,
    metalness: 0.96,
    anisotropy: 0.8,
  },
  {
    id: 'aco-preto-fosco',
    name: 'Aço Carbono Preto Fosco',
    category: 'metal',
    color: '#1F1F21',
    roughness: 0.55,
    metalness: 0.65,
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

  if (preset.anisotropy !== undefined) {
    mat.anisotropy = preset.anisotropy;
  }

  // Apply procedural maps
  if (preset.textureType === 'linen') {
    if (!textureCache['linen']) textureCache['linen'] = createLinenTexture();
    mat.map = textureCache['linen'];
  } else if (preset.textureType === 'boucle') {
    if (!textureCache['boucle']) textureCache['boucle'] = createBoucleTexture();
    mat.map = textureCache['boucle'];
  } else if (preset.textureType === 'leather') {
    if (!textureCache['leather']) textureCache['leather'] = createLeatherNormalTexture();
    mat.normalMap = textureCache['leather'];
    mat.normalScale = new THREE.Vector2(0.35, 0.35);
  } else if (preset.textureType === 'suede') {
    if (!textureCache['suede']) textureCache['suede'] = createSuedeNormalTexture();
    mat.normalMap = textureCache['suede'];
    mat.normalScale = new THREE.Vector2(0.22, 0.22);
  } else if (preset.textureType === 'wood_walnut') {
    if (!textureCache['wood_walnut']) {
      textureCache['wood_walnut'] = createWoodTexture('#DDD0C0', '#967A5C');
    }
    mat.map = textureCache['wood_walnut'];
  } else if (preset.textureType === 'wood_freijo') {
    if (!textureCache['wood_freijo']) {
      textureCache['wood_freijo'] = createWoodTexture('#EDE3D2', '#B59467');
    }
    mat.map = textureCache['wood_freijo'];
  } else if (preset.textureType === 'wood_ebony') {
    if (!textureCache['wood_ebony']) {
      textureCache['wood_ebony'] = createWoodTexture('#D6D1CC', '#78726E');
    }
    mat.map = textureCache['wood_ebony'];
  } else if (preset.textureType === 'wood_oak') {
    if (!textureCache['wood_oak']) {
      textureCache['wood_oak'] = createWoodTexture('#EFE8DC', '#C2B198');
    }
    mat.map = textureCache['wood_oak'];
  } else if (preset.textureType === 'wood_tauari') {
    if (!textureCache['wood_tauari']) {
      textureCache['wood_tauari'] = createWoodTexture('#F5F0E6', '#D5C7AE');
    }
    mat.map = textureCache['wood_tauari'];
  } else if (preset.textureType === 'marble_calacatta') {
    if (!textureCache['marble_calacatta']) {
      textureCache['marble_calacatta'] = createMarbleTexture(
        '#FAF9F5',
        'rgba(165, 138, 96, 0.45)',
        'rgba(170, 165, 155, 0.25)'
      );
    }
    mat.map = textureCache['marble_calacatta'];
  } else if (preset.textureType === 'marble_nero') {
    if (!textureCache['marble_nero']) {
      textureCache['marble_nero'] = createMarbleTexture(
        '#1C1B1A',
        'rgba(244, 240, 232, 0.85)',
        'rgba(185, 175, 160, 0.42)'
      );
    }
    mat.color.set('#FFFFFF');
    mat.map = textureCache['marble_nero'];
  } else if (preset.textureType === 'marble_travertine') {
    if (!textureCache['marble_travertine']) {
      textureCache['marble_travertine'] = createTravertineTexture();
    }
    mat.color.set('#FFFFFF');
    mat.map = textureCache['marble_travertine'];
  } else if (preset.textureType === 'marble_verde') {
    if (!textureCache['marble_verde']) {
      textureCache['marble_verde'] = createMarbleTexture(
        '#20382D',
        'rgba(218, 232, 224, 0.72)',
        'rgba(86, 130, 108, 0.4)'
      );
    }
    mat.color.set('#FFFFFF');
    mat.map = textureCache['marble_verde'];
  }

  mat.needsUpdate = true;
  return mat;
}
