import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { 
  Box, 
  UploadCloud, 
  Download, 
  ArrowLeft, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  FileCode, 
  Shield, 
  Sparkles,
  Link2,
  Trash2,
  Terminal,
  ExternalLink
} from 'lucide-react';
import { FurnitureViewer3D } from '../3d/FurnitureViewer3D.tsx';
import { registerModelFile } from '../3d/modelStore.ts';

export const SkpConverterView: React.FC = () => {
  const { 
    currentUser, 
    setCurrentView, 
    products, 
    updateProduct, 
    showToast 
  } = useApp();

  // File selection state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Conversion process states
  const [isConverting, setIsConverting] = useState(false);
  const [conversionError, setConversionError] = useState<string | null>(null);

  // Conversion result states
  const [convertedGlbBlobUrl, setConvertedGlbBlobUrl] = useState<string | null>(null);
  const [convertedSavedUrl, setConvertedSavedUrl] = useState<string | null>(null);
  const [convertedFileName, setConvertedFileName] = useState<string | null>(null);
  const [convertedFileSize, setConvertedFileSize] = useState<number | null>(null);

  // Product linkage state
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [linkedSuccess, setLinkedSuccess] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  // Format bytes to human readable format
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Handle file drop / selection
  const handleFileChange = (file: File) => {
    setConversionError(null);
    setConvertedGlbBlobUrl(null);
    setConvertedSavedUrl(null);
    setConvertedFileName(null);
    setConvertedFileSize(null);
    setLinkedSuccess(false);

    const isSkp = file.name.toLowerCase().endsWith('.skp');
    if (!isSkp) {
      setConversionError('Por favor, selecione um arquivo no formato .skp (Trimble SketchUp).');
      return;
    }

    setSelectedFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  // Call the conversion API
  const handleConvert = async () => {
    if (!selectedFile) return;

    setIsConverting(true);
    setConversionError(null);

    try {
      // Forward to the proxy which calls https://skptoglb.onrender.com/convert
      const queryName = encodeURIComponent(selectedFile.name);
      const response = await fetch(`/api/convert-skp-render?filename=${queryName}&format=json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/octet-stream',
          'Accept': 'application/json',
        },
        body: selectedFile,
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data || !data.success) {
        const errorMsg = data?.error || 'Não foi possível converter o arquivo SKP. Verifique se o arquivo não está corrompido.';
        setConversionError(errorMsg);
        showToast('Falha na conversão do arquivo SketchUp.');
        return;
      }

      // Success
      const outputName = data.fileName || selectedFile.name.replace(/\.skp$/i, '.glb');
      const savedUrl = data.url;
      const size = data.size || 0;

      // Fetch the binary to create an instant client-side blob for download and 3D preview
      let blobUrl = savedUrl;
      try {
        const blobRes = await fetch(savedUrl);
        if (blobRes.ok) {
          const blob = await blobRes.blob();
          blobUrl = URL.createObjectURL(blob);
          registerModelFile(blobUrl, blob);
          registerModelFile(savedUrl, blob);
        }
      } catch (err) {
        console.warn('Blob registration error:', err);
      }

      setConvertedGlbBlobUrl(blobUrl);
      setConvertedSavedUrl(savedUrl);
      setConvertedFileName(outputName);
      setConvertedFileSize(size);

      showToast(`Arquivo "${outputName}" convertido com sucesso!`);
    } catch (err: any) {
      setConversionError(err?.message || 'Falha na conexão com a API de conversão.');
      showToast('Erro de comunicação com o servidor.');
    } finally {
      setIsConverting(false);
    }
  };

  // Download converted GLB file
  const handleDownloadGlb = () => {
    if (!convertedGlbBlobUrl && !convertedSavedUrl) return;

    const downloadTarget = convertedSavedUrl || convertedGlbBlobUrl!;
    const fileName = convertedFileName || 'modelo.glb';

    const link = document.createElement('a');
    link.href = downloadTarget;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`Iniciando download de ${fileName}...`);
  };

  // Link to existing product in catalog
  const handleLinkProduct = () => {
    if (!selectedProductId || !convertedSavedUrl) return;

    const targetProduct = products.find((p) => p.id === selectedProductId);
    if (!targetProduct) return;

    updateProduct(selectedProductId, {
      model_3d_url: convertedSavedUrl,
      model_3d_format: 'glb',
      model_3d_status: 'ready',
      sketchUpFileName: selectedFile?.name || targetProduct.sketchUpFileName,
    });

    setLinkedSuccess(true);
    showToast(`Modelo 3D vinculado com sucesso a "${targetProduct.name}"!`);
  };

  // Reset converter
  const handleReset = () => {
    setSelectedFile(null);
    setConvertedGlbBlobUrl(null);
    setConvertedSavedUrl(null);
    setConvertedFileName(null);
    setConvertedFileSize(null);
    setConversionError(null);
    setLinkedSuccess(false);
    setSelectedProductId('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (!isAdmin) {
    return (
      <div className="py-20 lg:py-28 bg-[#F7F6F2] min-h-[75vh] px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white p-8 lg:p-10 rounded border border-[#D9D1C5]/80 shadow-xs text-center space-y-6">
          <div className="w-14 h-14 rounded-full bg-[#242424] text-[#A58A60] flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] uppercase tracking-[0.25em] text-[#8C734B] font-semibold">
              Área Restrita
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#242424] font-normal">
              Acesso Exclusivo do Administrador
            </h1>
            <p className="text-sm text-[#5A5752] leading-relaxed">
              A ferramenta de conversão 3D (.SKP para .GLB) é restrita à conta oficial de administração da ORO CASA.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCurrentView('login')}
              className="w-full sm:w-auto px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
            >
              Entrar como Administrador
            </button>
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className="w-full sm:w-auto px-5 py-2.5 border border-[#D9D1C5] hover:bg-[#F7F6F2] text-[#242424] text-xs uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
            >
              Voltar ao Início
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-8 animate-in fade-in duration-300">

      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D9D1C5]/60 pb-6">
        <div className="space-y-1">
          <button
            onClick={() => setCurrentView('admin-dashboard')}
            className="inline-flex items-center gap-1.5 text-xs text-[#77746F] hover:text-[#242424] font-medium transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Painel Admin</span>
          </button>
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded bg-[#242424] text-white">
              <Box className="w-4 h-4" />
            </span>
            <h1 className="font-serif text-2xl md:text-3xl text-[#242424] font-normal">
              Conversor 3D: SketchUp (.SKP) → Web (.GLB)
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentView('admin-dashboard')}
            className="px-3.5 py-2 border border-[#D9D1C5] hover:bg-white text-xs text-[#242424] rounded font-medium transition-colors cursor-pointer"
          >
            Painel Geral
          </button>
        </div>
      </div>

      {/* Clean Objective Explanation Card */}
      <div className="bg-white rounded-lg p-5 border border-[#D9D1C5]/70 shadow-xs space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A58A60]">
          <Sparkles className="w-4 h-4" />
          <span>Finalidade da Conversão</span>
        </div>
        <p className="text-xs text-[#52504C] leading-relaxed">
          Esta conversão transforma arquivos nativos do Trimble SketchUp (<strong>.SKP</strong>) no padrão binário 3D otimizado para a web (<strong>.GLB</strong>). 
          Ao converter, o modelo é disponibilizado para visualização fluida e interativa em 360° diretamente no navegador dos arquitetos e clientes da ORO CASA, dispensando qualquer aplicativo CAD ou plugin instalado.
        </p>
      </div>

      {/* Main Conversion Flow */}
      {!convertedGlbBlobUrl ? (
        <div className="bg-white rounded-lg p-6 border border-[#D9D1C5]/70 shadow-xs space-y-6">
          {/* File Dropzone */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#242424] mb-3">
              1. Selecionar Arquivo SketchUp (.skp)
            </label>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200 ${
                isDragging
                  ? 'border-[#A58A60] bg-[#FAF8F5]'
                  : selectedFile
                  ? 'border-[#A58A60]/60 bg-[#FAF8F5]/50'
                  : 'border-[#D9D1C5] hover:border-[#A58A60] hover:bg-[#FAF8F5]/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".skp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFileChange(e.target.files[0]);
                  }
                }}
              />

              {!selectedFile ? (
                <div className="space-y-3">
                  <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#D9D1C5] flex items-center justify-center mx-auto text-[#A58A60]">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#242424]">
                      Arraste e solte o arquivo <span className="font-mono text-[#A58A60]">.skp</span> aqui
                    </p>
                    <p className="text-xs text-[#77746F] mt-1">
                      ou clique para selecionar do seu computador
                    </p>
                  </div>
                  <span className="inline-block px-2.5 py-1 bg-[#F7F6F2] rounded text-[10px] font-mono text-[#77746F]">
                    Formatos aceitos: .skp (SketchUp)
                  </span>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-2">
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-10 h-10 rounded bg-[#242424] text-white flex items-center justify-center shrink-0">
                      <FileCode className="w-5 h-5 text-[#A58A60]" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#242424] truncate max-w-[280px] sm:max-w-[400px]">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-[#77746F] font-mono">
                        {formatBytes(selectedFile.size)} · Pronto para conversão
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleReset();
                    }}
                    className="text-xs text-[#77746F] hover:text-red-600 px-3 py-1.5 rounded hover:bg-white border border-[#D9D1C5] transition-colors cursor-pointer"
                  >
                    Trocar arquivo
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Error message */}
          {conversionError && (
            <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded text-xs flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Falha na conversão</p>
                <p className="text-red-700 mt-0.5">{conversionError}</p>
                <p className="text-[11px] text-red-600 mt-1">
                  Certifique-se de enviar um arquivo .SKP válido salvo pelo SketchUp.
                </p>
              </div>
            </div>
          )}

          {/* Convert Button */}
          <div className="pt-2">
            <button
              onClick={handleConvert}
              disabled={!selectedFile || isConverting || !isAdmin}
              className={`w-full py-3.5 px-6 rounded text-xs uppercase tracking-wider font-medium flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
                !selectedFile || isConverting || !isAdmin
                  ? 'bg-[#E5E2DC] text-[#9E9B95] cursor-not-allowed'
                  : 'bg-[#242424] text-white hover:bg-[#A58A60] shadow-md hover:shadow-lg'
              }`}
            >
              {isConverting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-[#A58A60]" />
                  <span>Convertendo arquivo pela API... Aguarde</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Converter para .GLB</span>
                </>
              )}
            </button>

            {isConverting && (
              <p className="text-[11px] text-center text-[#77746F] mt-3 animate-pulse">
                Enviando arquivo para a API de conversão (<code>skptoglb.onrender.com</code>). 
                Isso pode levar de 10 a 30 segundos dependendo da complexidade geométrica do modelo.
              </p>
            )}
          </div>
        </div>
      ) : (
        /* Conversion Result & Download Section */
        <div className="bg-white rounded-lg p-6 border border-[#D9D1C5]/70 shadow-xs space-y-6">
          {/* Success Banner */}
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-emerald-900">
                  Conversão concluída com sucesso!
                </p>
                <p className="text-[11px] text-emerald-700">
                  O arquivo <strong>{convertedFileName}</strong> ({formatBytes(convertedFileSize || 0)}) foi processado pela API e está pronto para download e visualização.
                </p>
              </div>
            </div>

            <button
              onClick={handleReset}
              className="px-3 py-1.5 bg-white border border-emerald-300 text-emerald-800 rounded text-xs hover:bg-emerald-100 transition-colors cursor-pointer shrink-0"
            >
              Converter outro arquivo
            </button>
          </div>

          {/* Primary Action: Download Button */}
          <div className="p-4 bg-[#FAF8F5] rounded-lg border border-[#D9D1C5] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-left">
              <div className="w-10 h-10 rounded bg-[#242424] text-[#A58A60] flex items-center justify-center shrink-0">
                <Box className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#242424]">
                  {convertedFileName}
                </p>
                <p className="text-[11px] text-[#77746F]">
                  Formato Binário GLTF (GLB) · {formatBytes(convertedFileSize || 0)}
                </p>
              </div>
            </div>

            <button
              onClick={handleDownloadGlb}
              className="w-full sm:w-auto px-6 py-2.5 bg-[#A58A60] hover:bg-[#8F744D] text-white rounded text-xs uppercase tracking-wider font-medium flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Baixar Arquivo .GLB</span>
            </button>
          </div>

          {/* Live Interactive 3D Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#242424]">
                Visualização 3D em Tempo Real
              </label>
              <span className="text-[11px] text-[#77746F]">
                Arraste com o mouse para girar 360° · Scroll para zoom
              </span>
            </div>

            <div className="h-80 rounded-lg overflow-hidden border border-[#D9D1C5] bg-[#FAF8F5]">
              <FurnitureViewer3D
                modelUrl={convertedSavedUrl || convertedGlbBlobUrl || undefined}
                modelFormat="glb"
                productName={convertedFileName || 'Modelo Convertido'}
                productCategory="sofas-poltronas"
                allowFinishCustomization={false}
                className="h-full"
              />
            </div>
          </div>

          {/* Quick link to catalog product */}
          <div className="pt-4 border-t border-[#D9D1C5]/60 space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#242424]">
              Vincular este modelo a um produto do catálogo (opcional)
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={selectedProductId}
                onChange={(e) => {
                  setSelectedProductId(e.target.value);
                  setLinkedSuccess(false);
                }}
                className="flex-1 px-3 py-2 bg-white border border-[#D9D1C5] rounded text-xs text-[#242424] focus:outline-none focus:border-[#A58A60]"
              >
                <option value="">Selecione um produto cadastrado...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name} ({p.model_3d_url ? 'Possui modelo 3D' : 'Sem modelo 3D'})
                  </option>
                ))}
              </select>

              <button
                onClick={handleLinkProduct}
                disabled={!selectedProductId || linkedSuccess}
                className={`px-4 py-2 rounded text-xs font-medium uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 shrink-0 ${
                  linkedSuccess
                    ? 'bg-emerald-600 text-white'
                    : selectedProductId
                    ? 'bg-[#242424] text-white hover:bg-[#A58A60]'
                    : 'bg-[#E5E2DC] text-[#9E9B95] cursor-not-allowed'
                }`}
              >
                {linkedSuccess ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Vinculado!</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Vincular ao Produto</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* API Reference Collapsible Tip */}
      <div className="bg-[#FAF8F5] border border-[#D9D1C5]/80 rounded-lg p-4 text-xs text-[#77746F] space-y-2">
        <div className="flex items-center gap-2 font-medium text-[#242424]">
          <Terminal className="w-3.5 h-3.5 text-[#A58A60]" />
          <span>Comando cURL da API Integrada:</span>
        </div>
        <pre className="p-2.5 bg-[#242424] text-[#E5E2DC] font-mono text-[11px] rounded overflow-x-auto select-all">
{`curl -X POST \\
  -F "file=@modelo.skp" \\
  https://skptoglb.onrender.com/convert \\
  -o modelo.glb`}
        </pre>
      </div>
    </div>
  );
};
