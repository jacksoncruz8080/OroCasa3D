export interface UploadResult {
  url: string;
  thumbUrl?: string;
  avatarThumbUrl?: string;
  provider: 'server';
  fileName: string;
  sizeBytes: number;
}

/**
 * Uploads a 3D asset (.glb, .gltf, or .skp) persistently to the server's disk storage.
 */
export async function upload3DAsset(
  file: File,
  _folder?: 'models_3d' | 'sketchup_skp'
): Promise<UploadResult> {
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const arrayBuffer = await file.arrayBuffer();

  const res = await fetch(`/api/upload-model?name=${encodeURIComponent(cleanName)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: arrayBuffer,
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => null);
    throw new Error(errData?.error || `Falha no upload permanente: ${res.statusText}`);
  }

  const data = await res.json();
  return {
    url: data.url,
    provider: 'server',
    fileName: data.fileName || file.name,
    sizeBytes: file.size,
  };
}

/**
 * Uploads a product, library cover, category or profile image persistently to the server's disk storage
 * (/uploads/images/...) and automatically generates cached high-quality WebP thumbnails.
 */
export async function uploadImageAsset(file: File): Promise<UploadResult> {
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const arrayBuffer = await file.arrayBuffer();

  const res = await fetch(`/api/upload-image?name=${encodeURIComponent(cleanName)}`, {
    method: 'POST',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: arrayBuffer,
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => null);
    throw new Error(errData?.error || `Falha no upload da imagem: ${res.statusText}`);
  }

  const data = await res.json();
  return {
    url: data.url,
    thumbUrl: data.thumbUrl,
    avatarThumbUrl: data.avatarThumbUrl,
    provider: 'server',
    fileName: data.fileName || file.name,
    sizeBytes: file.size,
  };
}
