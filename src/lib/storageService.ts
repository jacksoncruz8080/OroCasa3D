export interface UploadResult {
  url: string;
  provider: 'server';
  fileName: string;
  sizeBytes: number;
}

/**
 * Uploads a 3D asset (.glb or .skp) persistently to the server's permanent storage (/public/models).
 * 100% free, zero billing/credit card requirements, and persists across page reloads (F5).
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
    throw new Error(`Falha no upload permanente: ${res.statusText}`);
  }

  const data = await res.json();
  return {
    url: data.url,
    provider: 'server',
    fileName: data.fileName || file.name,
    sizeBytes: file.size,
  };
}
