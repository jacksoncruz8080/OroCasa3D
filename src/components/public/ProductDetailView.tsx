import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { 
  ArrowLeft, 
  Download, 
  Star, 
  Scale, 
  FolderPlus, 
  FilePlus, 
  Check, 
  Layers, 
  Ruler, 
  Sparkles,
  Camera,
  Box,
  BookOpen,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';
import { formatBRL, formatDimensions } from '../../utils/calculations.ts';
import { clearCatalogScrollRestore } from './CatalogView.tsx';
import { getThumbnailUrl } from '../../lib/imageUtils.ts';
import { FurnitureViewer3D } from '../3d/FurnitureViewer3D.tsx';
import { downloadProductSkpFile } from '../3d/modelStore.ts';

export const ProductDetailView: React.FC = () => {
  const { 
    selectedProductId, 
    products, 
    categories, 
    manufacturers, 
    setCurrentView, 
    navigateToProduct,
    currentUser, 
    toggleFavorite, 
    isFavorite, 
    toggleComparator, 
    comparatorIds,
    projects,
    addProductToProjectRoom,
    createQuote,
    openAddToLibraryModal,
    showToast
  } = useApp();

  const product = products.find((p) => p.id === selectedProductId) || products[0];
  const category = categories.find((c) => c.id === product?.category);
  const manufacturer = manufacturers.find((m) => m.id === product?.manufacturerId);

  // Gallery, Lightbox & 3D state
  const has3DModel = product?.model_3d_status === 'ready' || Boolean(product?.model_3d_url);
  const [viewMode, setViewMode] = useState<'photos' | '3d'>('photos');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedFinish, setSelectedFinish] = useState(product?.finishes[0] || '');

  // Fullscreen image lightbox & zoom state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [lightboxPan, setLightboxPan] = useState({ x: 0, y: 0 });
  const [isDraggingPan, setIsDraggingPan] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const didPanDragRef = useRef(false);

  const resetLightboxTransform = () => {
    setLightboxZoom(1);
    setLightboxPan({ x: 0, y: 0 });
  };

  const openLightbox = () => {
    resetLightboxTransform();
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
    resetLightboxTransform();
  };

  const changeLightboxZoom = (delta: number) => {
    setLightboxZoom((prev) => {
      const next = Math.min(3, Math.max(1, Number((prev + delta).toFixed(2))));
      if (next <= 1) {
        setLightboxPan({ x: 0, y: 0 });
      }
      return next;
    });
  };

  useEffect(() => {
    setSelectedFinish(product?.finishes[0] || '');
    setActiveImageIndex(0);
    setViewMode('photos');
    setLightboxOpen(false);
    resetLightboxTransform();
  }, [product?.id]);

  useEffect(() => {
    if (!lightboxOpen || !product) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowRight' && product.images.length > 1) {
        setActiveImageIndex((prev) => (prev + 1) % product.images.length);
        resetLightboxTransform();
      } else if (e.key === 'ArrowLeft' && product.images.length > 1) {
        setActiveImageIndex((prev) => (prev - 1 + product.images.length) % product.images.length);
        resetLightboxTransform();
      } else if (e.key === '+' || e.key === '=') {
        changeLightboxZoom(0.5);
      } else if (e.key === '-') {
        changeLightboxZoom(-0.5);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxOpen, product?.id, product?.images.length]);

  // Modal states
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [selectedProjectForAdd, setSelectedProjectForAdd] = useState(projects[0]?.id || '');
  const [selectedRoomForAdd, setSelectedRoomForAdd] = useState(projects[0]?.rooms[0]?.id || '');
  const [roomNotes, setRoomNotes] = useState('');

  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryNotes, setInquiryNotes] = useState('');

  if (!product) {
    return (
      <div className="py-20 text-center">
        <p>Produto não encontrado.</p>
        <button onClick={() => setCurrentView('catalog')} className="mt-4 underline">
          Voltar ao catálogo
        </button>
      </div>
    );
  }

  const favorite = isFavorite(product.id);
  const inCompare = comparatorIds.includes(product.id);

  const handleDownloadSkp = () => {
    downloadProductSkpFile(product, showToast);
  };

  const handleAddDirectToQuote = () => {
    createQuote({
      clientName: 'Cliente em Prospecção',
      architectId: currentUser?.id || 'usr-arq-01',
      architectName: currentUser?.name || 'Arquiteto',
      items: [
        {
          id: `qi-${Date.now()}`,
          productId: product.id,
          quantity: 1,
          unitPrice: product.price,
          discountPercentage: 5,
          finishSelected: selectedFinish,
          notes: 'Item adicionado diretamente da página de especificação.',
        },
      ],
      notes: `Orçamento com ${product.name}. Válido por 30 dias.`,
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'draft',
    });
    setCurrentView('portal-quotes');
  };

  const handleConfirmAddToProject = () => {
    if (!selectedProjectForAdd || !selectedRoomForAdd) {
      showToast('Selecione um projeto e um ambiente.');
      return;
    }
    addProductToProjectRoom(selectedProjectForAdd, selectedRoomForAdd, product.id, selectedFinish, roomNotes);
    setProjectModalOpen(false);
    setRoomNotes('');
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    showToast('Solicitação de atendimento enviada com sucesso! Um consultor entrará em contato.');
    setInquiryModalOpen(false);
  };

  // Find rooms for selected project
  const currentSelectedProject = projects.find((p) => p.id === selectedProjectForAdd);

  return (
    <div className="py-8 lg:py-16 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-[#D9D1C5]/40 text-xs sm:text-sm">
          <button
            onClick={() => setCurrentView('catalog')}
            className="flex items-center gap-1.5 text-[#5A5752] hover:text-[#242424] font-medium transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Catálogo</span>
          </button>

          <div className="flex items-center gap-2 text-[#5A5752]">
            <span>{category?.name}</span>
            <span>/</span>
            <span className="font-semibold text-[#242424]">{product.name}</span>
          </div>
        </div>

        {/* 2-Column Product Detail Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Image Gallery or 3D Viewer (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* View Mode Switcher (Fotos | 3D 360°) */}
            {has3DModel ? (
              <div className="flex items-center justify-between gap-2 p-1.5 bg-white rounded border border-[#D9D1C5]/60 shadow-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setViewMode('photos')}
                    className={`px-3.5 py-2 text-xs sm:text-[13px] font-medium rounded transition-all flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'photos'
                        ? 'bg-[#242424] text-white shadow-xs'
                        : 'text-[#5A5752] hover:text-[#242424] hover:bg-[#F7F6F2]'
                    }`}
                  >
                    <Camera className="w-4 h-4" />
                    <span>Ver Fotos</span>
                  </button>

                  <button
                    onClick={() => setViewMode('3d')}
                    className={`px-3.5 py-2 text-xs sm:text-[13px] font-medium rounded transition-all flex items-center gap-1.5 cursor-pointer ${
                      viewMode === '3d'
                        ? 'bg-[#A58A60] text-white shadow-xs'
                        : 'text-[#5A5752] hover:text-[#242424] hover:bg-[#F7F6F2]'
                    }`}
                  >
                    <Box className="w-4 h-4 text-white/90" />
                    <span>Ver em 3D (Girar 360°)</span>
                  </button>
                </div>

                <div className="hidden sm:flex items-center gap-1 text-xs text-[#8C734B] font-medium pr-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{viewMode === '3d' ? '3D Interativo' : 'Modelo 3D Disponível'}</span>
                </div>
              </div>
            ) : null}

            {/* Content Display: 3D Viewer or Photography Gallery */}
            {viewMode === '3d' && has3DModel ? (
              <div className="space-y-3">
                <FurnitureViewer3D
                  productId={product.id}
                  modelUrl={product.model_3d_url}
                  modelFormat={product.model_3d_format}
                  productName={product.name}
                  productCategory={product.category}
                  initialFinishName={selectedFinish}
                  availableFinishes={product.finishes}
                  onFinishChange={(finishName) => setSelectedFinish(finishName)}
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 bg-white/90 border border-[#D9D1C5]/50 rounded text-xs text-[#5A5752]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#A58A60] shrink-0" />
                    <span>Arraste o móvel para girar em 360° e clique em <strong>Acabamento</strong> para testar cores e materiais.</span>
                  </div>
                  {currentUser && (
                    <button
                      onClick={handleDownloadSkp}
                      className="text-[#242424] hover:text-[#A58A60] font-medium underline flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Baixar modelo para SketchUp ({product.sketchUpFileSize || '12 MB'})</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Main Featured Photo */}
                <div className="relative aspect-[4/3] bg-white rounded border border-[#D9D1C5]/60 overflow-hidden shadow-xs group">
                  <img
                    src={product.images[activeImageIndex] || product.images[0]}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    onClick={openLightbox}
                    className="w-full h-full object-cover object-center cursor-zoom-in transition-transform duration-500 group-hover:scale-[1.015]"
                  />
                  <div className="absolute top-4 left-4 pointer-events-none">
                    <span className="text-xs tracking-widest uppercase bg-white/95 text-[#242424] px-3 py-1 rounded-xs shadow-xs font-medium">
                      {product.code}
                    </span>
                  </div>

                  <div className="absolute bottom-4 right-4 flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={openLightbox}
                      className="px-3 py-1.5 bg-white/95 hover:bg-[#242424] text-[#242424] hover:text-white border border-[#D9D1C5]/80 hover:border-[#242424] text-xs rounded shadow-md backdrop-blur-xs flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
                      title="Ampliar imagem em tela cheia"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Ampliar Imagem</span>
                    </button>

                    {has3DModel && (
                      <button
                        type="button"
                        onClick={() => setViewMode('3d')}
                        className="px-3 py-1.5 bg-[#242424]/90 hover:bg-[#A58A60] text-white text-xs rounded shadow-md backdrop-blur-xs flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
                      >
                        <Box className="w-3.5 h-3.5" />
                        <span>Explorar em 3D 360°</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Thumbnail Grid */}
                {product.images.length > 1 && (
                  <div className="flex items-center gap-3 overflow-x-auto pb-2">
                    {product.images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveImageIndex(idx)}
                        className={`relative w-24 h-20 rounded overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                          activeImageIndex === idx ? 'border-[#A58A60] shadow-xs' : 'border-[#D9D1C5]/60 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={getThumbnailUrl(img, 'card')}
                          alt={`${product.name} miniatura ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* Architectural Certification badge */}
            <div className="p-4 bg-white/90 border border-[#D9D1C5]/60 rounded text-xs sm:text-sm text-[#5A5752] space-y-1">
              <div className="font-semibold text-[#242424] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#A58A60]" />
                <span>Autenticidade & Fabricação ORO CASA</span>
              </div>
              <p className="font-normal leading-relaxed">
                Fabricado por <strong className="text-[#242424]">{manufacturer?.name}</strong> ({manufacturer?.city}, {manufacturer?.country}). Cada peça acompanha placa numerada e certificado de autenticidade.
              </p>
            </div>
          </div>

          {/* Right Column: Specifications & Actions (5 cols) */}
          <div className="lg:col-span-5 space-y-7 bg-white p-6 sm:p-8 rounded border border-[#D9D1C5]/60 shadow-xs">
            {/* Title & Category */}
            <div className="space-y-2 border-b border-[#F7F6F2] pb-6">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[#5A5752] font-medium">
                <span>{category?.name}</span>
                {product.designer && <span>Design: {product.designer}</span>}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal leading-tight">
                {product.name}
              </h1>

              {/* Price: Visible for authenticated users, Sob Consulta for public */}
              <div className="pt-2">
                {currentUser ? (
                  <div className="space-y-1">
                    <div className="text-2xl font-serif text-[#242424] font-semibold tabular-nums">
                      {formatBRL(product.price)}
                    </div>
                    <div className="text-xs text-[#8C734B] font-semibold uppercase tracking-wider">
                      Valor Tabela Profissional (Impostos Inclusos)
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-serif text-[#8C734B] font-semibold">
                      Sob Consulta
                    </span>
                    <span className="text-xs sm:text-sm text-[#5A5752] font-normal">
                      · Entre na conta profissional para ver valores
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <h3 className="text-xs sm:text-sm uppercase tracking-wider text-[#242424] font-semibold">
                Sobre a Peça
              </h3>
              <p className="text-sm text-[#5A5752] leading-relaxed font-normal">
                {product.fullDescription}
              </p>
            </div>

            {/* Dimensions */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-4">
              <div className="flex items-center gap-1.5 text-xs sm:text-sm uppercase tracking-wider text-[#242424] font-semibold">
                <Ruler className="w-4 h-4 text-[#A58A60]" />
                <span>Medidas do Móvel</span>
              </div>
              <p className="text-sm text-[#242424] font-mono tabular-nums">
                {formatDimensions(product.dimensions)}
              </p>
            </div>

            {/* Materials & Structure */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-4">
              <div className="flex items-center gap-1.5 text-xs sm:text-sm uppercase tracking-wider text-[#242424] font-semibold">
                <Layers className="w-4 h-4 text-[#A58A60]" />
                <span>Materiais & Estrutura</span>
              </div>
              <ul className="text-sm text-[#5A5752] space-y-1.5 font-normal">
                {product.materials.map((mat, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#A58A60] shrink-0" />
                    <span>{mat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Finishes Selection */}
            <div className="space-y-3 border-t border-[#F7F6F2] pt-4">
              <label className="block text-xs sm:text-sm uppercase tracking-wider text-[#242424] font-semibold">
                Acabamento Selecionado: <span className="text-[#8C734B] font-medium normal-case">{selectedFinish}</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {product.finishes.map((finish) => (
                  <button
                    key={finish}
                    onClick={() => setSelectedFinish(finish)}
                    className={`px-3.5 py-2 text-xs sm:text-sm rounded border transition-colors cursor-pointer ${
                      selectedFinish === finish
                        ? 'border-[#A58A60] bg-[#F7F6F2] text-[#242424] font-semibold'
                        : 'border-[#D9D1C5]/80 text-[#5A5752] hover:border-[#242424] hover:text-[#242424]'
                    }`}
                  >
                    {finish}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons: Public vs Authenticated Professional */}
            <div className="space-y-3 pt-4 border-t border-[#F7F6F2]">
              {currentUser ? (
                <>
                  {/* Primary Professional Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => setProjectModalOpen(true)}
                      className="px-4 py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs sm:text-[13px] uppercase tracking-wider font-medium rounded flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <FolderPlus className="w-4 h-4" />
                      <span>Inserir em Projeto</span>
                    </button>

                    <button
                      onClick={handleAddDirectToQuote}
                      className="px-4 py-3 bg-[#A58A60] hover:bg-[#8C734B] text-white text-xs sm:text-[13px] uppercase tracking-wider font-medium rounded flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <FilePlus className="w-4 h-4" />
                      <span>Criar Orçamento</span>
                    </button>
                  </div>

                  {/* Secondary Professional Utilities: 3D Download & Comparator */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      onClick={handleDownloadSkp}
                      className="px-4 py-2.5 border border-[#242424] hover:bg-[#242424] hover:text-white text-[#242424] text-xs sm:text-[13px] uppercase tracking-wider font-medium rounded flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      title="Baixar arquivo 3D para usar no SketchUp"
                    >
                      <Download className="w-4 h-4" />
                      <span>Bloco 3D (.SKP)</span>
                    </button>

                    <button
                      onClick={() => toggleComparator(product.id)}
                      className={`px-4 py-2.5 border rounded text-xs sm:text-[13px] uppercase tracking-wider font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        inCompare
                          ? 'border-[#A58A60] bg-[#A58A60] text-white hover:bg-[#242424] hover:border-[#242424]'
                          : 'border-[#D9D1C5] text-[#242424] hover:border-[#A58A60]'
                      }`}
                      title={inCompare ? 'Já faz parte da comparação · Clique para remover' : 'Selecionar para comparar'}
                    >
                      <Scale className="w-4 h-4" />
                      <span>{inCompare ? 'Na Comparação' : 'Comparar'}</span>
                      {inCompare && <Check className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => openAddToLibraryModal(product.id)}
                      className="w-full py-2.5 border border-[#A58A60] bg-[#F7F6F2] hover:bg-[#A58A60] hover:text-white text-xs sm:text-[13px] uppercase tracking-wider font-medium text-[#242424] rounded flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Salvar em Biblioteca</span>
                    </button>

                    <button
                      onClick={() => toggleFavorite(product.id)}
                      className="w-full py-2.5 border border-[#D9D1C5] hover:border-[#242424] text-xs sm:text-[13px] font-medium text-[#242424] rounded flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Star className={`w-4 h-4 ${favorite ? 'fill-[#A58A60] text-[#A58A60]' : ''}`} />
                      <span>{favorite ? 'Salvo em Favoritos' : 'Favoritar'}</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Public Visitors */}
                  <button
                    onClick={() => setInquiryModalOpen(true)}
                    className="w-full py-3.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs sm:text-sm uppercase tracking-[0.15em] font-medium rounded transition-colors shadow-xs cursor-pointer"
                  >
                    Solicitar Informações e Orçamento
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => openAddToLibraryModal(product.id)}
                      className="w-full py-3 border border-[#D9D1C5] hover:border-[#A58A60] text-[#242424] text-xs sm:text-[13px] uppercase tracking-wider font-medium rounded flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-[#A58A60]" />
                      <span>Salvar em Biblioteca</span>
                    </button>

                    <button
                      onClick={() => toggleComparator(product.id)}
                      className={`w-full py-3 border rounded text-xs sm:text-[13px] uppercase tracking-wider font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        inCompare
                          ? 'border-[#A58A60] bg-[#A58A60] text-white hover:bg-[#242424] hover:border-[#242424]'
                          : 'border-[#D9D1C5] text-[#242424] hover:border-[#A58A60]'
                      }`}
                      title={inCompare ? 'Já faz parte da comparação · Clique para remover' : 'Selecionar para comparar'}
                    >
                      <Scale className="w-4 h-4" />
                      <span>{inCompare ? 'Na Comparação' : 'Comparar'}</span>
                      {inCompare && <Check className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="pt-1 text-center">
                    <button
                      onClick={() => setCurrentView('login')}
                      className="text-xs sm:text-sm text-[#8C734B] hover:underline font-medium cursor-pointer"
                    >
                      É arquiteto ou vendedor? Entre para ver valores, baixar 3D e salvar em bibliotecas.
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Related Products Carousel / Grid */}
        <div className="pt-16 mt-16 border-t border-[#D9D1C5]/50 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs uppercase tracking-[0.22em] text-[#8C734B] font-semibold">
                Destaques ORO CASA
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#242424] font-normal">
                Móveis Complementares da Coleção
              </h2>
            </div>
            <button
              onClick={() => {
                clearCatalogScrollRestore();
                setCurrentView('catalog');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-sm text-[#5A5752] hover:text-[#242424] uppercase tracking-wider font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <span>Ver Coleção Completa</span>
              <ArrowLeft className="w-4 h-4 rotate-180" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products
              .filter((p) => p.id !== product.id && p.published)
              .slice(0, 4)
              .map((relProduct) => (
                <div
                  key={relProduct.id}
                  onClick={() => {
                    navigateToProduct(relProduct.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="group bg-white rounded border border-[#D9D1C5]/50 overflow-hidden cursor-pointer hover:border-[#A58A60] transition-all shadow-xs flex flex-col justify-between"
                >
                  <div className="aspect-[4/3] bg-[#EFECE6] overflow-hidden">
                    <img
                      src={getThumbnailUrl(relProduct.images[0], 'card')}
                      alt={relProduct.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="text-xs uppercase tracking-wider text-[#5A5752] font-mono">
                      {relProduct.code}
                    </div>
                    <h3 className="font-serif text-base text-[#242424] font-medium group-hover:text-[#8C734B] transition-colors truncate">
                      {relProduct.name}
                    </h3>
                    <div className="pt-2 text-xs flex items-center justify-between border-t border-[#F7F6F2]">
                      <span className="text-[#5A5752] text-xs font-medium">
                        {currentUser ? formatBRL(relProduct.price) : 'Sob Consulta'}
                      </span>
                      <span className="text-[#242424] font-semibold text-xs group-hover:translate-x-0.5 transition-transform">
                        Ver Detalhes →
                      </span>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Add To Project Modal */}
      {projectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded max-w-md w-full p-6 space-y-5 border border-[#D9D1C5] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <h3 className="font-serif text-xl text-[#242424]">Inserir em Projeto</h3>
              <button onClick={() => setProjectModalOpen(false)} className="text-[#5A5752] hover:text-[#242424] cursor-pointer">
                ✕
              </button>
            </div>

            <p className="text-sm text-[#5A5752] leading-relaxed">
              Escolha em qual projeto e ambiente deseja incluir o móvel <strong>{product.name}</strong>.
            </p>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block uppercase text-xs text-[#5A5752] mb-1 font-medium">Projeto:</label>
                <select
                  value={selectedProjectForAdd}
                  onChange={(e) => {
                    setSelectedProjectForAdd(e.target.value);
                    const p = projects.find((proj) => proj.id === e.target.value);
                    if (p && p.rooms[0]) {
                      setSelectedRoomForAdd(p.rooms[0].id);
                    }
                  }}
                  className="w-full p-2.5 border border-[#D9D1C5] rounded bg-[#F7F6F2] text-[#242424] text-sm"
                >
                  {projects.map((proj) => (
                    <option key={proj.id} value={proj.id}>
                      {proj.name} ({proj.clientName})
                    </option>
                  ))}
                </select>
              </div>

              {currentSelectedProject && (
                <div>
                  <label className="block uppercase text-xs text-[#5A5752] mb-1 font-medium">Ambiente do Projeto:</label>
                  <select
                    value={selectedRoomForAdd}
                    onChange={(e) => setSelectedRoomForAdd(e.target.value)}
                    className="w-full p-2.5 border border-[#D9D1C5] rounded bg-[#F7F6F2] text-[#242424] text-sm"
                  >
                    {currentSelectedProject.rooms.map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.name} ({room.items.length} itens atuais)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block uppercase text-xs text-[#5A5752] mb-1 font-medium">Acabamento Escolhido:</label>
                <input
                  type="text"
                  value={selectedFinish}
                  onChange={(e) => setSelectedFinish(e.target.value)}
                  className="w-full p-2.5 border border-[#D9D1C5] rounded bg-[#F7F6F2] text-[#242424] text-sm"
                />
              </div>

              <div>
                <label className="block uppercase text-xs text-[#5A5752] mb-1 font-medium">Observações para o Projeto:</label>
                <textarea
                  rows={2}
                  value={roomNotes}
                  onChange={(e) => setRoomNotes(e.target.value)}
                  placeholder="Ex: Posicionar em frente ao painel de nogueira..."
                  className="w-full p-2.5 border border-[#D9D1C5] rounded bg-[#F7F6F2] text-[#242424] text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
              <button
                onClick={() => setProjectModalOpen(false)}
                className="px-4 py-2 text-sm text-[#5A5752] hover:text-[#242424] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmAddToProject}
                className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors cursor-pointer"
              >
                Confirmar Inclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Public Inquiry Modal */}
      {inquiryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded max-w-md w-full p-6 space-y-4 border border-[#D9D1C5] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <h3 className="font-serif text-xl text-[#242424]">Solicitar Atendimento</h3>
              <button onClick={() => setInquiryModalOpen(false)} className="text-[#5A5752] hover:text-[#242424] cursor-pointer">
                ✕
              </button>
            </div>

            <p className="text-sm text-[#5A5752] leading-relaxed">
              Móvel de interesse: <strong>{product.name} ({product.code})</strong>. Nossos consultores entrarão em contato para informar valores, medidas e acabamentos.
            </p>

            <form onSubmit={handleInquirySubmit} className="space-y-3 text-sm">
              <div>
                <label className="block uppercase text-xs text-[#5A5752] mb-1 font-medium">Nome Completo:</label>
                <input
                  type="text"
                  required
                  value={inquiryName}
                  onChange={(e) => setInquiryName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full p-2.5 border border-[#D9D1C5] rounded bg-[#F7F6F2] text-[#242424] text-sm"
                />
              </div>

              <div>
                <label className="block uppercase text-xs text-[#5A5752] mb-1 font-medium">E-mail:</label>
                <input
                  type="email"
                  required
                  value={inquiryEmail}
                  onChange={(e) => setInquiryEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  className="w-full p-2.5 border border-[#D9D1C5] rounded bg-[#F7F6F2] text-[#242424] text-sm"
                />
              </div>

              <div>
                <label className="block uppercase text-xs text-[#5A5752] mb-1 font-medium">Telefone / WhatsApp:</label>
                <input
                  type="tel"
                  required
                  value={inquiryPhone}
                  onChange={(e) => setInquiryPhone(e.target.value)}
                  placeholder="(11) 98765-4321"
                  className="w-full p-2.5 border border-[#D9D1C5] rounded bg-[#F7F6F2] text-[#242424] text-sm"
                />
              </div>

              <div>
                <label className="block uppercase text-xs text-[#5A5752] mb-1 font-medium">Mensagem ou Dúvidas:</label>
                <textarea
                  rows={2}
                  value={inquiryNotes}
                  onChange={(e) => setInquiryNotes(e.target.value)}
                  placeholder="Gostaria de agendar visita ao showroom..."
                  className="w-full p-2.5 border border-[#D9D1C5] rounded bg-[#F7F6F2] text-[#242424] text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setInquiryModalOpen(false)}
                  className="px-4 py-2 text-sm text-[#5A5752] hover:text-[#242424] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors cursor-pointer"
                >
                  Enviar Solicitação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Visualização ampliada de ${product.name}`}
          className="fixed inset-0 z-[70] bg-black/92 backdrop-blur-sm flex flex-col select-none"
          onClick={(e) => {
            if (e.target === e.currentTarget && !didPanDragRef.current) {
              closeLightbox();
            }
          }}
        >
          {/* Lightbox Top Bar */}
          <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 bg-black/50 border-b border-white/10 text-white shrink-0">
            <div className="min-w-0 flex items-center gap-3">
              <span className="hidden sm:inline-block text-[11px] font-mono tracking-widest uppercase px-2.5 py-0.5 rounded bg-white/10 text-[#D9D1C5]">
                {product.code}
              </span>
              <div className="truncate">
                <h3 className="font-serif text-base sm:text-lg text-white truncate leading-tight">
                  {product.name}
                </h3>
              </div>
              {product.images.length > 1 && (
                <span className="text-xs text-white/60 font-mono shrink-0">
                  {activeImageIndex + 1} / {product.images.length}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="flex items-center bg-white/10 rounded border border-white/15 p-0.5">
                <button
                  type="button"
                  onClick={() => changeLightboxZoom(-0.5)}
                  disabled={lightboxZoom <= 1}
                  className="p-1.5 text-white hover:bg-white/15 rounded disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title="Diminuir zoom (-)"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="px-2 text-xs font-mono tabular-nums text-white/90 min-w-[48px] text-center">
                  {Math.round(lightboxZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => changeLightboxZoom(0.5)}
                  disabled={lightboxZoom >= 3}
                  className="p-1.5 text-white hover:bg-white/15 rounded disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title="Aumentar zoom (+)"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                {lightboxZoom > 1 && (
                  <button
                    type="button"
                    onClick={resetLightboxTransform}
                    className="p-1.5 text-[#D9D1C5] hover:text-white hover:bg-white/15 rounded transition-colors cursor-pointer border-l border-white/15 ml-0.5 pl-2"
                    title="Restaurar tamanho original"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={closeLightbox}
                className="p-2 bg-white/10 hover:bg-[#A58A60] text-white rounded border border-white/15 transition-colors cursor-pointer"
                title="Fechar (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main Zoomable Image Viewport */}
          <div
            className="relative flex-1 overflow-hidden flex items-center justify-center p-4 sm:p-8"
            onClick={(e) => {
              if (e.target === e.currentTarget && !didPanDragRef.current) {
                closeLightbox();
              }
            }}
            onWheel={(e) => {
              e.preventDefault();
              changeLightboxZoom(e.deltaY < 0 ? 0.25 : -0.25);
            }}
            onPointerMove={(e) => {
              if (!panStartRef.current) return;
              const dx = e.clientX - panStartRef.current.x;
              const dy = e.clientY - panStartRef.current.y;
              if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
                didPanDragRef.current = true;
              }
              setLightboxPan({
                x: panStartRef.current.panX + dx,
                y: panStartRef.current.panY + dy,
              });
            }}
            onPointerUp={() => {
              panStartRef.current = null;
              setIsDraggingPan(false);
              window.setTimeout(() => {
                didPanDragRef.current = false;
              }, 0);
            }}
            onPointerCancel={() => {
              panStartRef.current = null;
              setIsDraggingPan(false);
            }}
          >
            {/* Previous / Next Navigation Arrows */}
            {product.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIndex((prev) => (prev - 1 + product.images.length) % product.images.length);
                    resetLightboxTransform();
                  }}
                  className="absolute left-3 sm:left-6 z-10 p-2.5 sm:p-3 rounded-full bg-black/55 hover:bg-[#A58A60] text-white border border-white/15 backdrop-blur-xs transition-colors cursor-pointer"
                  title="Imagem anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIndex((prev) => (prev + 1) % product.images.length);
                    resetLightboxTransform();
                  }}
                  className="absolute right-3 sm:right-6 z-10 p-2.5 sm:p-3 rounded-full bg-black/55 hover:bg-[#A58A60] text-white border border-white/15 backdrop-blur-xs transition-colors cursor-pointer"
                  title="Próxima imagem"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <img
              src={product.images[activeImageIndex] || product.images[0]}
              alt={product.name}
              referrerPolicy="no-referrer"
              draggable={false}
              onPointerDown={(e) => {
                if (lightboxZoom <= 1) return;
                e.stopPropagation();
                didPanDragRef.current = false;
                setIsDraggingPan(true);
                panStartRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  panX: lightboxPan.x,
                  panY: lightboxPan.y,
                };
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                if (lightboxZoom > 1) {
                  resetLightboxTransform();
                } else {
                  setLightboxZoom(2);
                }
              }}
              style={{
                transform: `translate3d(${lightboxPan.x}px, ${lightboxPan.y}px, 0) scale(${lightboxZoom})`,
              }}
              className={`max-w-full max-h-full object-contain rounded shadow-2xl ${
                isDraggingPan ? 'transition-none cursor-grabbing' : 'transition-transform duration-200'
              } ${lightboxZoom > 1 ? (isDraggingPan ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'}`}
            />
          </div>

          {/* Bottom Strip: Hint + Thumbnails */}
          <div className="px-4 sm:px-6 py-3 bg-black/50 border-t border-white/10 flex flex-col items-center gap-2.5 shrink-0">
            {product.images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-0.5">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveImageIndex(idx);
                      resetLightboxTransform();
                    }}
                    className={`w-16 h-12 rounded overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                      activeImageIndex === idx
                        ? 'border-[#A58A60] opacity-100 scale-105'
                        : 'border-white/20 opacity-55 hover:opacity-90'
                    }`}
                  >
                    <img
                      src={getThumbnailUrl(img, 'card')}
                      alt={`${product.name} foto ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
            <p className="text-[11px] text-white/60 text-center">
              Duplo clique ou use a roda do mouse para dar zoom · Arraste para mover quando ampliado · Esc para fechar
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
