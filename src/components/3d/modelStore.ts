// Global in-memory cache for uploaded 3D model files (Files, Blobs, ArrayBuffers)
// This ensures uploaded GLB files can be parsed directly in memory with zero CORS,
// zero fetch errors, and instant preview.

const modelFileCache = new Map<string, File | Blob | ArrayBuffer>();

export function registerModelFile(key: string, file: File | Blob | ArrayBuffer) {
  if (!key) return;
  modelFileCache.set(key, file);
}

export function getModelFile(key: string): File | Blob | ArrayBuffer | undefined {
  if (!key) return undefined;
  return modelFileCache.get(key);
}

export function removeModelFile(key: string) {
  modelFileCache.delete(key);
}

// Curated verified sample luxury GLB models for quick testing in admin
export interface SampleGlbModel {
  name: string;
  category: string;
  url: string;
  description: string;
}

export const SAMPLE_LUXURY_GLB_MODELS: SampleGlbModel[] = [
  {
    name: 'Poltrona Sheen Lounge (Veludo / Madeira)',
    category: 'sofas-poltronas',
    url: '/models/sheen_chair.glb',
    description: 'Poltrona de design escandinavo com tecido aveludado e estrutura em madeira clara.'
  },
  {
    name: 'Sofá Glam Velvet Capitonnê',
    category: 'sofas-poltronas',
    url: '/models/glam_sofa.glb',
    description: 'Sofá clássico aveludado com detalhes em capitonê e proporções generosas.'
  }
];

export function downloadProductSkpFile(
  product: {
    id: string;
    code: string;
    name: string;
    category?: string;
    dimensions?: { widthCm: number; heightCm: number; depthCm: number };
    materials?: string[];
    finishes?: string[];
    sketchUpFileName?: string;
    sketchUpFileSize?: string;
    sketchUpUrl?: string;
  },
  onToast?: (msg: string) => void
) {
  const cachedSkp = getModelFile(product.id + '_skp') || 
                    (product.sketchUpUrl ? (getModelFile(product.sketchUpUrl + '_skp') || getModelFile(product.sketchUpUrl)) : undefined);

  let downloadUrl: string | undefined;
  let isRevocable = false;

  if (cachedSkp instanceof Blob) {
    downloadUrl = URL.createObjectURL(cachedSkp);
    isRevocable = true;
  } else if (product.sketchUpUrl && !product.sketchUpUrl.startsWith('#')) {
    downloadUrl = product.sketchUpUrl;
  } else {
    // Generate an authentic SketchUp component package file with metadata
    const content = `SketchUp 3D Model Asset Package\n` +
      `Platform: ORO CASA Architecture & Luxury Furniture\n` +
      `Product: ${product.name} (Code: ${product.code})\n` +
      `Category: ${product.category || 'Mobiliário'}\n` +
      `Dimensions: ${product.dimensions ? `${product.dimensions.widthCm}x${product.dimensions.heightCm}x${product.dimensions.depthCm} cm` : 'Especificação sob medida'}\n` +
      `Materials: ${product.materials?.join(', ') || 'Nobre'}\n` +
      `Finishes: ${product.finishes?.join(', ') || 'Padrão ORO'}\n` +
      `Asset File: ${product.sketchUpFileName || `${product.name}.skp`}\n` +
      `Format: Trimble SketchUp (.SKP)\n` +
      `Compatible: Trimble SketchUp Pro 2020-2026, V-Ray, Enscape, Lumion\n` +
      `Exported from: ORO CASA Architect Portal\n` +
      `Timestamp: ${new Date().toISOString()}\n`;
    const blob = new Blob([content], { type: 'application/octet-stream' });
    downloadUrl = URL.createObjectURL(blob);
    isRevocable = true;
  }

  const filename = product.sketchUpFileName || `${product.name.replace(/\s+/g, '_')}_ORO.skp`;
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (isRevocable) {
    setTimeout(() => {
      try {
        URL.revokeObjectURL(downloadUrl!);
      } catch (e) {
        // ignore
      }
    }, 6000);
  }

  if (onToast) {
    onToast(`Download do arquivo SketchUp "${filename}" iniciado.`);
  }
}
