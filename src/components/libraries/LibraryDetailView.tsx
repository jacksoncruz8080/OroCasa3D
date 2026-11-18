import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { apiClient } from '../../lib/apiClient.ts';
import { uploadImageAsset } from '../../lib/storageService.ts';
import { Library, LibraryVisibility } from '../../types/index.ts';
import { formatBRL, formatDimensions } from '../../utils/calculations.ts';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Box,
  Edit3,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

export const LibraryDetailView: React.FC = () => {
  const {
    selectedLibraryId,
    selectedLibraryPreviewAsGuest,
    setSelectedLibraryPreviewAsGuest,
    setCurrentView,
    navigateToProduct,
    currentUser,
    updateLibrary,
    removeProductFromLibrary,
    reorderLibraryProducts,
    showToast,
  } = useApp();

  const [library, setLibrary] = useState<Library | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [notFound, setNotFound] = useState(false);

  // Edit Library Modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCover, setEditCover] = useState('');
  const [editVisibility, setEditVisibility] = useState<LibraryVisibility>('private');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const editBackdropDownRef = useRef(false);

  const loadLibrary = useCallback(async () => {
    if (!selectedLibraryId) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setAccessDenied(false);
    setNotFound(false);

    try {
      const res = await apiClient.getLibraryById(selectedLibraryId);
      setLibrary(res.library);
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      if (status === 403) {
        setAccessDenied(true);
      } else {
        setNotFound(true);
      }
      setLibrary(null);
    } finally {
      setIsLoading(false);
    }
  }, [selectedLibraryId]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    loadLibrary();
  }, [loadLibrary, currentUser?.id]);

  const isOwner = Boolean(currentUser && library && currentUser.id === library.userId);
  const canManage = isOwner && !selectedLibraryPreviewAsGuest;

  const openEditModal = () => {
    if (!library) return;
    setEditName(library.name);
    setEditDesc(library.description);
    setEditCover(library.coverImage);
    setEditVisibility(library.visibility);
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!library) return;
    setIsSavingEdit(true);
    try {
      const updated = await updateLibrary(library.id, {
        name: editName.trim(),
        description: editDesc.trim(),
        coverImage: editCover.trim(),
        visibility: editVisibility,
      });
      if (updated) {
        setLibrary(updated);
        setEditModalOpen(false);
      }
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const uploaded = await uploadImageAsset(file);
      setEditCover(uploaded.url);
      showToast('Imagem de capa enviada com sucesso.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao enviar imagem de capa.');
    } finally {
      setIsUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleToggleVisibility = async () => {
    if (!library) return;
    const nextVisibility: LibraryVisibility = library.visibility === 'public' ? 'private' : 'public';
    const updated = await updateLibrary(library.id, { visibility: nextVisibility });
    if (updated) {
      setLibrary(updated);
      if (nextVisibility === 'private' && selectedLibraryPreviewAsGuest) {
        setSelectedLibraryPreviewAsGuest(false);
      }
    }
  };

  const handleMoveItem = async (index: number, direction: -1 | 1) => {
    if (!library?.items) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= library.items.length) return;

    const reordered = [...library.items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    // Optimistic update
    setLibrary({
      ...library,
      items: reordered.map((item, idx) => ({ ...item, position: idx })),
    });

    const updated = await reorderLibraryProducts(
      library.id,
      reordered.map((i) => i.productId)
    );
    if (updated) {
      setLibrary(updated);
    }
  };

  const handleRemoveItem = async (productId: string) => {
    if (!library) return;
    const updated = await removeProductFromLibrary(library.id, productId);
    if (updated) {
      setLibrary(updated);
    }
  };

  const getInitials = (name: string) =>
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');

  if (isLoading) {
    return (
      <div className="py-24 bg-[#F7F6F2] min-h-[75vh] flex flex-col items-center justify-center gap-3 text-sm text-[#5A5752]">
        <Loader2 className="w-6 h-6 animate-spin text-[#A58A60]" />
        <span>Carregando biblioteca...</span>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="py-20 px-6 bg-[#F7F6F2] min-h-[75vh] flex items-center justify-center">
        <div className="max-w-md w-full bg-white p-8 rounded border border-[#D9D1C5] text-center space-y-5 shadow-xs">
          <ShieldAlert className="w-10 h-10 text-[#A58A60] mx-auto" />
          <div className="space-y-2">
            <h1 className="font-serif text-2xl text-[#242424]">Biblioteca Privada</h1>
            <p className="text-sm text-[#5A5752] leading-relaxed">
              Esta biblioteca está marcada como privada e só pode ser aberta pelo dono da conta.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
            <button
              type="button"
              onClick={() => setCurrentView('libraries')}
              className="px-4 py-2.5 border border-[#D9D1C5] hover:border-[#242424] text-xs uppercase tracking-wider rounded text-[#242424] transition-colors cursor-pointer"
            >
              Explorar Bibliotecas Públicas
            </button>
            {!currentUser && (
              <button
                type="button"
                onClick={() => setCurrentView('login')}
                className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
              >
                Entrar na Conta
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !library) {
    return (
      <div className="py-20 px-6 bg-[#F7F6F2] min-h-[75vh] flex items-center justify-center">
        <div className="max-w-md w-full bg-white p-8 rounded border border-[#D9D1C5] text-center space-y-4">
          <h1 className="font-serif text-2xl text-[#242424]">Biblioteca não encontrada</h1>
          <p className="text-sm text-[#5A5752]">O endereço solicitado não existe ou foi removido.</p>
          <button
            type="button"
            onClick={() => setCurrentView('libraries')}
            className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
          >
            Voltar para Bibliotecas
          </button>
        </div>
      </div>
    );
  }

  const ownerName = library.owner?.name || 'Profissional ORO CASA';
  const profileLabel = library.owner?.professionalType === 'seller' ? 'Vendedor' : 'Arquiteto';
  const items = library.items || [];
  const shouldShowPrices = Boolean(currentUser) && !selectedLibraryPreviewAsGuest;

  return (
    <div className="py-10 lg:py-16 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-8">
        {/* Guest Preview Mode Banner */}
        {isOwner && selectedLibraryPreviewAsGuest && (
          <div className="p-4 bg-[#242424] text-white rounded flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2.5">
              <Eye className="w-4 h-4 text-[#D9B982] shrink-0" />
              <span>
                Você está vendo sua biblioteca como um visitante (sem preços e sem botões de edição).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLibraryPreviewAsGuest(false)}
              className="px-4 py-2 bg-[#A58A60] hover:bg-[#8C734B] text-white rounded text-xs uppercase tracking-wider font-medium shrink-0 cursor-pointer"
            >
              Voltar ao Modo Edição
            </button>
          </div>
        )}

        {/* Top Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D9D1C5]/50 pb-4 text-sm">
          <button
            type="button"
            onClick={() => setCurrentView(isOwner ? 'my-account' : 'libraries')}
            className="flex items-center gap-1.5 text-[#5A5752] hover:text-[#242424] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isOwner ? 'Voltar para Minha Conta' : 'Voltar às Bibliotecas Públicas'}</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentView('libraries')}
            className="text-[#5A5752] hover:text-[#242424] underline cursor-pointer"
          >
            Explorar outras bibliotecas
          </button>
        </div>

        {/* Hero / Header Card */}
        <div className="bg-white rounded border border-[#D9D1C5]/60 overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto lg:min-h-[300px] bg-[#EFECE6] overflow-hidden">
            <img
              src={library.coverImage}
              alt={library.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              {/* Metadata Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs uppercase tracking-wider text-[#5A5752]">
                <div className="flex items-center gap-2">
                  {library.visibility === 'public' ? (
                    <span className="flex items-center gap-1 text-[#8C734B] font-semibold">
                      <Globe className="w-3.5 h-3.5" />
                      Biblioteca Pública
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[#242424] font-semibold">
                      <Lock className="w-3.5 h-3.5" />
                      Biblioteca Privada
                    </span>
                  )}
                  <span>·</span>
                  <span>
                    {items.length} {items.length === 1 ? 'móvel selecionado' : 'móveis selecionados'}
                  </span>
                </div>
                <span className="font-mono text-xs">
                  Criada em {new Date(library.createdAt).toLocaleDateString('pt-BR')}
                </span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal leading-tight">
                {library.name}
              </h1>

              {library.description && (
                <p className="text-sm text-[#5A5752] leading-relaxed">
                  {library.description}
                </p>
              )}

              {/* Owner Attribution */}
              <div className="flex items-center gap-3 pt-2">
                <div className="w-10 h-10 rounded-full bg-[#EFECE6] border border-[#D9D1C5] overflow-hidden flex items-center justify-center shrink-0">
                  {library.owner?.photoUrl ? (
                    <img
                      src={library.owner.photoUrl}
                      alt={ownerName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-serif text-[#242424] font-semibold">
                      {getInitials(ownerName)}
                    </span>
                  )}
                </div>
                <div>
                  <div className="text-sm font-medium text-[#242424]">{ownerName}</div>
                  <div className="text-xs text-[#8C734B] font-medium">
                    {profileLabel}
                    {library.owner?.company ? ` · ${library.owner.company}` : ''}
                  </div>
                </div>
              </div>
            </div>

            {/* Owner Management Toolbar */}
            {canManage && (
              <div className="pt-5 border-t border-[#F7F6F2] flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setCurrentView('catalog')}
                  className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar Móveis do Catálogo</span>
                </button>

                <button
                  type="button"
                  onClick={openEditModal}
                  className="px-4 py-2.5 border border-[#D9D1C5] hover:border-[#242424] text-[#242424] text-xs font-medium rounded flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar Dados e Capa</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleVisibility}
                  className="px-4 py-2.5 border border-[#D9D1C5] hover:border-[#A58A60] text-[#242424] text-xs font-medium rounded flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {library.visibility === 'public' ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-[#5A5752]" />
                      <span>Tornar Privada</span>
                    </>
                  ) : (
                    <>
                      <Globe className="w-3.5 h-3.5 text-[#8C734B]" />
                      <span>Tornar Pública</span>
                    </>
                  )}
                </button>

                {library.visibility === 'public' && (
                  <button
                    type="button"
                    onClick={() => setSelectedLibraryPreviewAsGuest(true)}
                    className="px-4 py-2.5 bg-[#F7F6F2] hover:bg-[#EFECE6] border border-[#D9D1C5] text-[#242424] text-xs font-medium rounded flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#8C734B]" />
                    <span>Ver como Visitante</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Products inside the Library */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-2xl text-[#242424]">Móveis Selecionados</h2>
            {canManage && items.length > 1 && (
              <span className="text-xs text-[#5A5752]">
                Use as setas nos cartões para mudar a ordem de exibição
              </span>
            )}
          </div>

          {items.length === 0 ? (
            <div className="bg-white rounded border border-[#D9D1C5]/50 p-12 text-center space-y-4">
              <p className="text-sm text-[#5A5752]">
                Esta biblioteca ainda não possui móveis selecionados.
              </p>
              {canManage && (
                <button
                  type="button"
                  onClick={() => setCurrentView('catalog')}
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
                >
                  Explorar Catálogo Oficial
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {items.map((entry, idx) => {
                const product = entry.product;
                if (!product) return null;

                return (
                  <div
                    key={entry.id}
                    className="group bg-white rounded border border-[#D9D1C5]/60 overflow-hidden hover:border-[#A58A60] transition-all flex flex-col justify-between shadow-xs"
                  >
                    <div
                      onClick={() => navigateToProduct(product.id)}
                      className="relative aspect-[4/3] bg-[#EFECE6] overflow-hidden cursor-pointer"
                    >
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {(product.model_3d_status === 'ready' || Boolean(product.model_3d_url)) && (
                        <div className="absolute bottom-2.5 left-2.5">
                          <span className="text-xs tracking-wider uppercase bg-[#242424]/85 text-white px-2.5 py-0.5 rounded-xs font-medium flex items-center gap-1">
                            <Box className="w-3.5 h-3.5 text-[#D9B982]" />
                            <span>3D 360°</span>
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-[#5A5752] uppercase tracking-wider font-mono">
                          <span>#{idx + 1}</span>
                          <span>{product.code}</span>
                        </div>
                        <h3
                          onClick={() => navigateToProduct(product.id)}
                          className="font-serif text-lg text-[#242424] font-medium hover:text-[#8C734B] transition-colors cursor-pointer"
                        >
                          {product.name}
                        </h3>
                        <p className="text-sm text-[#5A5752] line-clamp-2">
                          {product.shortDescription}
                        </p>
                        <div className="text-xs text-[#5A5752] pt-1 font-mono">
                          {formatDimensions(product.dimensions)}
                        </div>
                      </div>

                      <div className="space-y-3 pt-3 border-t border-[#F7F6F2]">
                        <div className="flex items-center justify-between">
                          {shouldShowPrices && product.price > 0 ? (
                            <span className="font-mono text-sm font-semibold text-[#242424] tabular-nums">
                              {formatBRL(product.price)}
                            </span>
                          ) : (
                            <span className="text-xs text-[#8C734B] uppercase tracking-wider font-semibold">
                              Sob Consulta
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => navigateToProduct(product.id)}
                            className="text-xs text-[#242424] hover:text-[#8C734B] font-semibold cursor-pointer"
                          >
                            Ver Detalhes →
                          </button>
                        </div>

                        {/* Owner Ordering & Removal Controls */}
                        {canManage && (
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F7F6F2]">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveItem(idx, -1)}
                                className="p-1.5 rounded border border-[#D9D1C5] text-[#242424] hover:border-[#A58A60] disabled:opacity-30 cursor-pointer"
                                title="Mover para cima"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === items.length - 1}
                                onClick={() => handleMoveItem(idx, 1)}
                                className="p-1.5 rounded border border-[#D9D1C5] text-[#242424] hover:border-[#A58A60] disabled:opacity-30 cursor-pointer"
                                title="Mover para baixo"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveItem(product.id)}
                              className="px-2.5 py-1 text-xs text-red-700 hover:bg-red-50 rounded flex items-center gap-1 transition-colors cursor-pointer"
                              title="Remover da biblioteca"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remover</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Edit Library Modal */}
      {editModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
          onMouseDown={(e) => {
            editBackdropDownRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (editBackdropDownRef.current && e.target === e.currentTarget) {
              setEditModalOpen(false);
            }
            editBackdropDownRef.current = false;
          }}
        >
          <div
            className="bg-white rounded max-w-lg w-full max-h-[90vh] overflow-y-auto border border-[#D9D1C5] shadow-2xl p-6 sm:p-8 space-y-5 my-auto"
          >
            <div className="flex items-center justify-between border-b border-[#D9D1C5]/40 pb-3">
              <h3 className="font-serif text-2xl text-[#242424]">Editar Biblioteca</h3>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="text-[#5A5752] hover:text-[#242424] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-sm">
              <div>
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                  Nome da Biblioteca *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                />
              </div>

              <div>
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                  Descrição
                </label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                />
              </div>

              <div>
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                  Imagem de Capa
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={editCover}
                    onChange={(e) => setEditCover(e.target.value)}
                    placeholder="URL da imagem ou faça upload"
                    className="flex-1 p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                  />
                  <label className="px-3 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white rounded flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors text-xs uppercase tracking-wider font-medium">
                    {isUploadingCover ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    <span>Enviar Foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                  Visibilidade
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditVisibility('private')}
                    className={`p-3 rounded border text-left cursor-pointer text-sm ${
                      editVisibility === 'private'
                        ? 'border-[#242424] bg-[#242424] text-white'
                        : 'border-[#D9D1C5] bg-[#F7F6F2] text-[#242424]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-medium">
                      <Lock className="w-4 h-4" />
                      <span>Privada</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditVisibility('public')}
                    className={`p-3 rounded border text-left cursor-pointer text-sm ${
                      editVisibility === 'public'
                        ? 'border-[#A58A60] bg-[#A58A60] text-white'
                        : 'border-[#D9D1C5] bg-[#F7F6F2] text-[#242424]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-medium">
                      <Globe className="w-4 h-4" />
                      <span>Pública</span>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 text-sm text-[#5A5752] hover:text-[#242424] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isSavingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Salvar Alterações</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
