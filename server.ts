import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { getDb } from './server/db.ts';
import { createAuthMiddleware } from './server/auth.ts';
import { registerApiRoutes } from './server/routes.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Persistent disk root:
// On Render.com, mount a Persistent Disk at e.g. /var/data and set STORAGE_DIR=/var/data
const STORAGE_DIR = path.resolve(
  process.env.STORAGE_DIR || process.env.DISK_MOUNT_PATH || path.join(__dirname, 'storage')
);
const IMAGES_DIR = path.join(STORAGE_DIR, 'images');
const MODELS_DIR = path.join(STORAGE_DIR, 'models');
const BUNDLED_MODELS_DIR = path.resolve(__dirname, 'public/models');
const BUNDLED_ASSETS_DIR = path.resolve(__dirname, 'public/assets');
const BUNDLED_SRC_IMAGES_DIR = path.resolve(__dirname, 'src/assets/images');

function ensureStorageDirs(): void {
  for (const dir of [STORAGE_DIR, IMAGES_DIR, MODELS_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

ensureStorageDirs();
const db = getDb(STORAGE_DIR);

function collectRequestBody(req: Request, maxBytes: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        reject(new Error(`Arquivo excede o limite máximo de ${Math.round(maxBytes / (1024 * 1024))} MB.`));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', (err) => reject(err));
  });
}

function getImageMimeType(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  switch (ext) {
    case '.jpg':
    case '.jpeg':
    case '.jfif':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.webp':
      return 'image/webp';
    case '.avif':
      return 'image/avif';
    case '.gif':
      return 'image/gif';
    case '.svg':
      return 'image/svg+xml';
    case '.bmp':
      return 'image/bmp';
    default:
      return 'application/octet-stream';
  }
}

function getModelMimeType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.glb')) return 'model/gltf-binary';
  if (lower.endsWith('.gltf')) return 'model/gltf+json';
  return 'application/octet-stream';
}

function sanitizeFilename(rawName: string, fallbackExt: string): string {
  const base = path.basename(rawName || `arquivo_${Date.now()}${fallbackExt}`);
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${Date.now()}_${cleaned}`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(createAuthMiddleware(() => db));

  // Register Auth, Google OAuth, Products RBAC, and Libraries API routes
  registerApiRoutes(app, () => db);

  // Health check endpoint (useful for Render.com Health Check Path: /api/health)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      environment: IS_PROD ? 'production' : 'development',
      storageDir: STORAGE_DIR,
    });
  });

  // 1. Serve uploaded images from Persistent Disk (STORAGE_DIR/images)
  app.get('/uploads/images/:fileName', (req: Request, res: Response) => {
    const rawParam = Array.isArray(req.params.fileName) ? req.params.fileName[0] : req.params.fileName;
    const fileName = path.basename(rawParam || '');
    if (!fileName) {
      res.status(400).send('Invalid file name');
      return;
    }

    const diskPath = path.join(IMAGES_DIR, fileName);
    if (fs.existsSync(diskPath) && fs.statSync(diskPath).isFile()) {
      res.setHeader('Content-Type', getImageMimeType(fileName));
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Access-Control-Allow-Origin', '*');
      fs.createReadStream(diskPath).pipe(res);
      return;
    }

    const bundledFallback = path.join(BUNDLED_ASSETS_DIR, fileName);
    if (fs.existsSync(bundledFallback) && fs.statSync(bundledFallback).isFile()) {
      res.setHeader('Content-Type', getImageMimeType(fileName));
      res.setHeader('Cache-Control', 'public, max-age=31536000');
      fs.createReadStream(bundledFallback).pipe(res);
      return;
    }

    res.status(404).send('Image not found');
  });

  // 2. Serve 3D models & SKP files: Persistent Disk first, then bundled public/models fallback
  app.get('/models/:fileName', (req: Request, res: Response) => {
    const rawParam = Array.isArray(req.params.fileName) ? req.params.fileName[0] : req.params.fileName;
    const fileName = path.basename(rawParam || '');
    if (!fileName) {
      res.status(400).send('Invalid model name');
      return;
    }

    const diskModelPath = path.join(MODELS_DIR, fileName);
    const bundledModelPath = path.join(BUNDLED_MODELS_DIR, fileName);
    const targetPath = fs.existsSync(diskModelPath) && fs.statSync(diskModelPath).isFile()
      ? diskModelPath
      : fs.existsSync(bundledModelPath) && fs.statSync(bundledModelPath).isFile()
        ? bundledModelPath
        : null;

    if (!targetPath) {
      res.status(404).send('Model not found');
      return;
    }

    res.status(200);
    res.setHeader('Content-Type', getModelMimeType(fileName));
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    fs.createReadStream(targetPath).pipe(res);
  });

  // 3. Upload images persistently to disk (STORAGE_DIR/images)
  app.options('/api/upload-image', (_req: Request, res: Response) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.status(204).end();
  });

  app.post('/api/upload-image', async (req: Request, res: Response) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
      ensureStorageDirs();
      const rawName = typeof req.query.name === 'string' ? req.query.name : `imagem_${Date.now()}.jpg`;
      const ext = path.extname(rawName).toLowerCase();
      const allowedExts = new Set(['.jpg', '.jpeg', '.jfif', '.png', '.webp', '.avif', '.gif', '.svg', '.bmp']);
      if (ext && !allowedExts.has(ext)) {
        res.status(400).json({
          success: false,
          error: 'Formato de imagem não suportado. Use JPG, PNG, WEBP, AVIF, GIF ou SVG.',
        });
        return;
      }

      const cleanName = sanitizeFilename(rawName, '.jpg');
      const buffer = await collectRequestBody(req, 50 * 1024 * 1024);
      if (buffer.length === 0) {
        res.status(400).json({ success: false, error: 'Nenhum dado de imagem recebido.' });
        return;
      }

      const filePath = path.join(IMAGES_DIR, cleanName);
      fs.writeFileSync(filePath, buffer);

      res.status(200).json({
        success: true,
        url: `/uploads/images/${cleanName}`,
        fileName: cleanName,
        size: buffer.length,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Falha ao salvar imagem no disco do servidor';
      res.status(500).json({ success: false, error: message });
    }
  });

  // 4. Upload 3D models & SKP files persistently to disk (STORAGE_DIR/models)
  app.options('/api/upload-model', (_req: Request, res: Response) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.status(204).end();
  });

  app.post('/api/upload-model', async (req: Request, res: Response) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
      ensureStorageDirs();
      const rawName = typeof req.query.name === 'string' ? req.query.name : `asset_${Date.now()}.glb`;
      const cleanName = sanitizeFilename(rawName, '.glb');
      const buffer = await collectRequestBody(req, 150 * 1024 * 1024);
      if (buffer.length === 0) {
        res.status(400).json({ success: false, error: 'Nenhum arquivo enviado.' });
        return;
      }

      const filePath = path.join(MODELS_DIR, cleanName);
      fs.writeFileSync(filePath, buffer);

      res.status(200).json({
        success: true,
        url: `/models/${cleanName}`,
        fileName: cleanName,
        size: buffer.length,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Falha ao salvar arquivo 3D no disco do servidor';
      res.status(500).json({ success: false, error: message });
    }
  });

  // 5. Proxy remote GLB files to avoid browser CORS blocks
  app.get('/api/proxy-glb', async (req: Request, res: Response) => {
    try {
      const targetUrl = typeof req.query.url === 'string' ? req.query.url : '';
      if (!targetUrl || !targetUrl.startsWith('http')) {
        res.status(400).send('Missing or invalid url query parameter');
        return;
      }
      const response = await fetch(targetUrl);
      if (!response.ok) {
        res.status(response.status).send(`Remote fetch failed: ${response.status}`);
        return;
      }
      const arrayBuffer = await response.arrayBuffer();
      res.setHeader('Content-Type', 'model/gltf-binary');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(Buffer.from(arrayBuffer));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Proxy fetch failed';
      res.status(502).send(message);
    }
  });

  // 6. CloudConvert API service for 3D file conversion
  app.options('/api/convert-skp-to-glb', (_req: Request, res: Response) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.status(204).end();
  });

  app.post('/api/convert-skp-to-glb', express.json({ limit: '50mb' }), async (req: Request, res: Response) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    dotenv.config();
    const apiKey = process.env.CLOUDCONVERT_API_KEY?.trim();

    if (!apiKey || apiKey === 'MY_CLOUDCONVERT_API_KEY') {
      res.status(200).json({
        success: false,
        needsConfig: true,
        error: 'Chave CLOUDCONVERT_API_KEY não configurada no arquivo .env.',
        message: 'Para utilizar a conversão automática na nuvem, configure a variável CLOUDCONVERT_API_KEY no painel do servidor.',
      });
      return;
    }

    try {
      const payload = (req.body || {}) as { fileName?: string; fileData?: string };
      const fileName = payload.fileName || 'modelo.skp';
      const fileData = payload.fileData || '';

      const ccResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tasks: {
            'import-file': {
              operation: 'import/raw',
              file: fileData || 'SKP Model Content',
              filename: fileName,
            },
            'convert-file': {
              operation: 'convert',
              input: 'import-file',
              input_format: 'skp',
              output_format: 'glb',
            },
            'export-file': {
              operation: 'export/url',
              input: 'convert-file',
            },
          },
        }),
      });

      const ccResult = (await ccResponse.json().catch(() => ({}))) as {
        message?: string;
        errors?: Array<{ message?: string }>;
      };

      if (!ccResponse.ok) {
        const errorMsg =
          ccResult?.message ||
          ccResult?.errors?.map((e) => e.message).join(' ') ||
          'Erro ao processar conversão na CloudConvert';
        const isUnsupportedFormat =
          errorMsg.toLowerCase().includes('format') ||
          errorMsg.toLowerCase().includes('supported') ||
          errorMsg.toLowerCase().includes('task') ||
          errorMsg.toLowerCase().includes('engine');

        res.status(200).json({
          success: false,
          provider: 'cloudconvert',
          error: errorMsg,
          isUnsupportedFormat,
          explanation: isUnsupportedFormat
            ? 'A CloudConvert API respondeu que o formato proprietário .SKP (Trimble SketchUp) não possui conversor nativo no catálogo deles.'
            : errorMsg,
          suggestion:
            'Utilize o Conversor 3D (.SKP → .GLB) do painel administrativo ou exporte o .GLB diretamente do SketchUp.',
        });
        return;
      }

      res.status(200).json({ success: true, data: ccResult });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Falha de comunicação com o serviço CloudConvert';
      res.status(200).json({ success: false, error: message });
    }
  });

  // 7. Render SKP to GLB API Proxy (https://skptoglb.onrender.com/convert)
  app.options('/api/convert-skp-render', (_req: Request, res: Response) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
    res.status(204).end();
  });

  app.post('/api/convert-skp-render', async (req: Request, res: Response) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
      ensureStorageDirs();
      const originalFilename = typeof req.query.filename === 'string' ? req.query.filename : 'modelo.skp';
      const acceptHeader = req.headers.accept || '';
      const returnJson = req.query.format === 'json' || acceptHeader.includes('application/json');

      const fileBuffer = await collectRequestBody(req, 150 * 1024 * 1024);
      if (fileBuffer.length === 0) {
        res.status(400).json({ success: false, error: 'Nenhum arquivo enviado para conversão.' });
        return;
      }

      const formData = new FormData();
      const blob = new Blob([new Uint8Array(fileBuffer)], { type: 'application/octet-stream' });
      formData.append('file', blob, originalFilename);

      const renderResponse = await fetch('https://skptoglb.onrender.com/convert', {
        method: 'POST',
        body: formData,
      });

      if (!renderResponse.ok) {
        let errorDetail = 'Erro ao processar conversão na API.';
        try {
          const errorJson = (await renderResponse.json()) as { detail?: string; message?: string };
          errorDetail = errorJson.detail || errorJson.message || errorDetail;
        } catch {
          const errorText = await renderResponse.text().catch(() => '');
          if (errorText) errorDetail = errorText;
        }

        const statusCode = renderResponse.status >= 400 && renderResponse.status < 600 ? renderResponse.status : 502;
        res.status(statusCode).json({
          success: false,
          status: renderResponse.status,
          error: errorDetail,
        });
        return;
      }

      const arrayBuffer = await renderResponse.arrayBuffer();
      const glbBuffer = Buffer.from(arrayBuffer);

      const baseName = path.basename(originalFilename).replace(/\.skp$/i, '');
      const cleanBase = baseName.replace(/[^a-zA-Z0-9_-]/g, '_');
      const glbFileName = `${Date.now()}_${cleanBase}.glb`;
      const glbFilePath = path.join(MODELS_DIR, glbFileName);
      fs.writeFileSync(glbFilePath, glbBuffer);
      const savedUrl = `/models/${glbFileName}`;

      if (returnJson) {
        res.status(200).json({
          success: true,
          fileName: `${baseName}.glb`,
          savedFileName: glbFileName,
          url: savedUrl,
          size: glbBuffer.length,
        });
      } else {
        res.status(200);
        res.setHeader('Content-Type', 'model/gltf-binary');
        res.setHeader('Content-Disposition', `attachment; filename="${baseName}.glb"`);
        res.setHeader('X-Saved-Model-Url', savedUrl);
        res.setHeader('X-Model-Filename', `${baseName}.glb`);
        res.setHeader('Content-Length', glbBuffer.length.toString());
        res.send(glbBuffer);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Falha interna ao processar requisição de conversão.';
      res.status(500).json({ success: false, error: message });
    }
  });

  if (!IS_PROD) {
    // Development: mount Vite in middleware mode
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production: serve bundled catalog images referenced at /src/assets/images/...
    if (fs.existsSync(BUNDLED_SRC_IMAGES_DIR)) {
      app.use('/src/assets/images', express.static(BUNDLED_SRC_IMAGES_DIR, { maxAge: '365d' }));
    }

    // Serve Vite production build from dist/
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '7d' }));

    // SPA fallback for client-side routes
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/') || req.path.startsWith('/models/')) {
        res.status(404).send('Not found');
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ORO CASA] Server running on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`);
    console.log(`[ORO CASA] Persistent disk storage: ${STORAGE_DIR}`);
  });
}

startServer().catch((err) => {
  console.error('[ORO CASA] Failed to start server:', err);
  process.exit(1);
});
