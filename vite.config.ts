import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import {defineConfig} from 'vite';

import dotenv from 'dotenv';
dotenv.config();

function glbProxyPlugin() {
  return {
    name: 'glb-proxy-plugin',
    configureServer(server: any) {
      // 0. Directly serve runtime uploaded 3D models and SKP files from /public/models
      server.middlewares.use('/models', (req: any, res: any, next: any) => {
        try {
          const rawUrl = (req.url || '').split('?')[0];
          const fileName = path.basename(rawUrl);
          const filePath = path.join(__dirname, 'public/models', fileName);
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            const isGlb = fileName.toLowerCase().endsWith('.glb');
            const isSkp = fileName.toLowerCase().endsWith('.skp');
            res.statusCode = 200;
            res.setHeader('Content-Type', isGlb ? 'model/gltf-binary' : isSkp ? 'application/octet-stream' : 'application/octet-stream');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Cache-Control', 'public, max-age=31536000');
            fs.createReadStream(filePath).pipe(res);
            return;
          }
        } catch (e) {
          // fall through to next
        }
        next();
      });

      // 1. Proxy remote GLB files to avoid browser CORS blocks
      server.middlewares.use('/api/proxy-glb', async (req: any, res: any) => {
        try {
          const urlObj = new URL(req.url, 'http://localhost');
          const targetUrl = urlObj.searchParams.get('url');
          if (!targetUrl || !targetUrl.startsWith('http')) {
            res.statusCode = 400;
            res.end('Missing or invalid url query parameter');
            return;
          }
          const response = await fetch(targetUrl);
          if (!response.ok) {
            res.statusCode = response.status;
            res.end(`Remote fetch failed: ${response.status}`);
            return;
          }
          const arrayBuffer = await response.arrayBuffer();
          res.setHeader('Content-Type', 'model/gltf-binary');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.end(Buffer.from(arrayBuffer));
        } catch (err: any) {
          res.statusCode = 502;
          res.end(err?.message || 'Proxy fetch failed');
        }
      });

      // 2. CloudConvert API service for 3D file conversion
      server.middlewares.use('/api/convert-skp-to-glb', async (req: any, res: any) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.end();
          return;
        }

        // Reload dotenv so changes to .env take effect immediately without restarting
        dotenv.config();
        const apiKey = process.env.CLOUDCONVERT_API_KEY?.trim();

        if (!apiKey || apiKey === 'MY_CLOUDCONVERT_API_KEY') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            success: false,
            needsConfig: true,
            error: 'Chave CLOUDCONVERT_API_KEY não configurada no arquivo .env.',
            message: 'Para utilizar a conversão automática na nuvem, abra o arquivo .env na raiz do projeto e insira a chave obtida no painel da CloudConvert (CLOUDCONVERT_API_KEY="...").'
          }));
          return;
        }

        let body = '';
        req.on('data', (chunk: any) => { body += chunk; });
        req.on('end', async () => {
          try {
            let payload: any = {};
            try {
              payload = body ? JSON.parse(body) : {};
            } catch (e) {
              payload = {};
            }

            const fileName = payload.fileName || 'modelo.skp';
            const fileData = payload.fileData || '';

            // Call CloudConvert API v2
            const ccResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                tasks: {
                  'import-file': {
                    operation: 'import/raw',
                    file: fileData || 'SKP Model Content',
                    filename: fileName
                  },
                  'convert-file': {
                    operation: 'convert',
                    input: 'import-file',
                    input_format: 'skp',
                    output_format: 'glb'
                  },
                  'export-file': {
                    operation: 'export/url',
                    input: 'convert-file'
                  }
                }
              })
            });

            const ccResult = await ccResponse.json().catch(() => ({}));

            if (!ccResponse.ok) {
              const errorMsg = ccResult?.message || ccResult?.errors?.map((e: any) => e.message).join(' ') || 'Erro ao processar conversão na CloudConvert';
              const isUnsupportedFormat = errorMsg.toLowerCase().includes('format') || errorMsg.toLowerCase().includes('supported') || errorMsg.toLowerCase().includes('task') || errorMsg.toLowerCase().includes('engine');

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({
                success: false,
                provider: 'cloudconvert',
                error: errorMsg,
                isUnsupportedFormat,
                explanation: isUnsupportedFormat
                  ? 'A CloudConvert API respondeu que o formato proprietário .SKP (Trimble SketchUp) não possui conversor nativo no catálogo deles (a CloudConvert suporta CAD 2D como DWG/DXF).'
                  : errorMsg,
                suggestion: 'Para arquivos do SketchUp (.SKP), a melhor prática da indústria é exportar o .GLB diretamente do próprio SketchUp (via menu Arquivo > Exportar Modelo 3D ou plugin gratuito Khronos glTF) e fazer o upload direto dos dois arquivos (.skp e .glb) aqui no painel.'
              }));
              return;
            }

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({
              success: true,
              data: ccResult
            }));
          } catch (err: any) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({
              success: false,
              error: err?.message || 'Falha de comunicação com o serviço CloudConvert'
            }));
          }
        });
      });

      // 3. Persistent disk storage for uploaded 3D models and SKP files
      server.middlewares.use('/api/upload-model', async (req: any, res: any) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.end();
          return;
        }

        try {
          const urlObj = new URL(req.url, 'http://localhost');
          const rawName = urlObj.searchParams.get('name') || `asset_${Date.now()}.glb`;
          const cleanName = `${Date.now()}_${rawName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
          const modelsDir = path.resolve(__dirname, 'public/models');
          if (!fs.existsSync(modelsDir)) {
            fs.mkdirSync(modelsDir, { recursive: true });
          }
          const filePath = path.join(modelsDir, cleanName);

          const chunks: Buffer[] = [];
          req.on('data', (chunk: Buffer) => chunks.push(chunk));
          req.on('end', () => {
            const buffer = Buffer.concat(chunks);
            fs.writeFileSync(filePath, buffer);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({
              success: true,
              url: `/models/${cleanName}`,
              fileName: cleanName,
              size: buffer.length
            }));
          });
        } catch (err: any) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: err?.message || 'Falha ao salvar arquivo no servidor' }));
        }
      });

      // 4. Render SKP to GLB API Proxy (https://skptoglb.onrender.com/convert)
      server.middlewares.use('/api/convert-skp-render', async (req: any, res: any) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');

        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.end();
          return;
        }

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: 'Apenas requisições POST são aceitas' }));
          return;
        }

        try {
          const urlObj = new URL(req.url, 'http://localhost');
          const originalFilename = urlObj.searchParams.get('filename') || 'modelo.skp';
          const returnJson = urlObj.searchParams.get('format') === 'json' || req.headers['accept']?.includes('application/json');

          // Collect binary chunks from request body
          const chunks: Buffer[] = [];
          req.on('data', (chunk: Buffer) => chunks.push(chunk));
          req.on('end', async () => {
            try {
              const fileBuffer = Buffer.concat(chunks);

              if (fileBuffer.length === 0) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, error: 'Nenhum arquivo enviado para conversão.' }));
                return;
              }

              // Build multipart form data with field 'file'
              const formData = new FormData();
              const blob = new Blob([fileBuffer], { type: 'application/octet-stream' });
              formData.append('file', blob, originalFilename);

              // Call https://skptoglb.onrender.com/convert
              const renderResponse = await fetch('https://skptoglb.onrender.com/convert', {
                method: 'POST',
                body: formData,
              });

              if (!renderResponse.ok) {
                let errorDetail = 'Erro ao processar conversão na API.';
                try {
                  const errorJson = await renderResponse.json();
                  errorDetail = errorJson.detail || errorJson.message || errorDetail;
                } catch {
                  const errorText = await renderResponse.text().catch(() => '');
                  if (errorText) errorDetail = errorText;
                }

                res.statusCode = renderResponse.status >= 400 && renderResponse.status < 600 ? renderResponse.status : 502;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({
                  success: false,
                  status: renderResponse.status,
                  error: errorDetail,
                }));
                return;
              }

              // Success: receive converted GLB binary
              const arrayBuffer = await renderResponse.arrayBuffer();
              const glbBuffer = Buffer.from(arrayBuffer);

              // Persist locally in /public/models for instant preview & persistence
              const modelsDir = path.resolve(__dirname, 'public/models');
              if (!fs.existsSync(modelsDir)) {
                fs.mkdirSync(modelsDir, { recursive: true });
              }

              const baseName = originalFilename.replace(/\.skp$/i, '');
              const cleanBase = baseName.replace(/[^a-zA-Z0-9_-]/g, '_');
              const glbFileName = `${Date.now()}_${cleanBase}.glb`;
              const glbFilePath = path.join(modelsDir, glbFileName);
              fs.writeFileSync(glbFilePath, glbBuffer);
              const savedUrl = `/models/${glbFileName}`;

              if (returnJson) {
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({
                  success: true,
                  fileName: `${baseName}.glb`,
                  savedFileName: glbFileName,
                  url: savedUrl,
                  size: glbBuffer.length,
                }));
              } else {
                // Stream binary with attachment headers
                res.statusCode = 200;
                res.setHeader('Content-Type', 'model/gltf-binary');
                res.setHeader('Content-Disposition', `attachment; filename="${baseName}.glb"`);
                res.setHeader('X-Saved-Model-Url', savedUrl);
                res.setHeader('X-Model-Filename', `${baseName}.glb`);
                res.setHeader('Content-Length', glbBuffer.length.toString());
                res.end(glbBuffer);
              }
            } catch (innerErr: any) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({
                success: false,
                error: innerErr?.message || 'Falha interna ao processar requisição de conversão.',
              }));
            }
          });
        } catch (err: any) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: err?.message || 'Erro inesperado no servidor proxy.' }));
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), glbProxyPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
