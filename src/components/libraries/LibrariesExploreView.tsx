import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { Library, ProfessionalType } from '../../types/index.ts';
import { apiClient } from '../../lib/apiClient.ts';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Compass,
  Copy,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { LibraryCover } from './LibraryCover.tsx';
import { CopyLibraryModal } from './CopyLibraryModal.tsx';
import { OwnerAvatar } from '../common/OwnerAvatar.tsx';
import { PaginationBar } from '../common/PaginationBar.tsx';

export const LibrariesExploreView: React.FC = () => {
  const {
    navigateToLibrary,
    currentUser,
    setCurrentView,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [professionalFilter, setProfessionalFilter] = useState<'all' | ProfessionalType>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'items-desc' | 'name-asc'>('recent');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Server-side pagination state
  const [libraries, setLibraries] = useState<Library[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [libraryToCopy, setLibraryToCopy] = useState<Library | null>(null);
  const listTopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, professionalFilter, sortBy, pageSize]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await apiClient.getPublicLibraries({
          q: searchQuery.trim() || undefined,
          professionalType: professionalFilter,
          sort: sortBy,
          page,
          limit: pageSize,
        });
        if (!active) return;
        setLibraries(res.libraries || []);
        setTotalItems(res.total ?? (res.libraries?.length || 0));
        setTotalPages(res.totalPages ?? 1);
        if (res.page && res.page !== page) {
          setPage(res.page);
        }
      } catch {
        if (!active) return;
        setLibraries([]);
        setTotalItems(0);
        setTotalPages(1);
      } finally {
        if (active) setIsLoading(false);
      }
    }, searchQuery.trim() ? 200 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery, professionalFilter, sortBy, page, pageSize, currentUser?.id]);

  const hasActiveFilters = searchQuery.trim() !== '' || professionalFilter !== 'all' || sortBy !== 'recent';

  const resetFilters = () => {
    setSearchQuery('');
    setProfessionalFilter('all');
    setSortBy('recent');
    setPage(1);
    setMobileFiltersOpen(false);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (listTopRef.current) {
      listTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="py-6 lg:py-8 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-5">
        {/* Compact Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9D1C5]/40 pb-3">
          <h1 className="font-serif text-2xl text-[#242424] font-normal tracking-tight">
            Bibliotecas
          </h1>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="lg:hidden flex items-center gap-2 px-3.5 py-2 bg-white border border-[#D9D1C5] rounded text-xs uppercase tracking-wider font-medium text-[#242424] cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#8C734B]" />
              <span>{mobileFiltersOpen ? 'Ocultar Filtros' : 'Filtros'}</span>
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={() => setCurrentView('my-account')}
                className="px-4 py-2 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-[0.12em] font-medium rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                Minhas Bibliotecas
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCurrentView('login')}
                className="px-4 py-2 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-[0.12em] font-medium rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                Criar Minha Biblioteca
              </button>
            )}
          </div>
        </div>

        {/* Left Sidebar + Right Libraries Grid */}
        <div className="flex flex-col lg:flex-row items-start gap-8 lg:gap-10">
          {/* LEFT SIDEBAR: Search, Professional Type Filters, Sort & Shortcuts */}
          <aside
            className={`w-full lg:w-72 xl:w-80 shrink-0 lg:sticky lg:top-24 bg-white border border-[#D9D1C5]/60 rounded p-6 space-y-6 shadow-xs ${
              mobileFiltersOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <span className="text-xs uppercase tracking-[0.18em] text-[#242424] font-semibold">
                Filtros & Categorias
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs text-[#8C734B] hover:underline font-medium cursor-pointer"
                >
                  Limpar tudo
                </button>
              )}
            </div>

            {/* Search */}
            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-wider text-[#5A5752] font-semibold">
                Buscar Coleção ou Autor
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5A5752]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nome da coleção ou autor..."
                  className="w-full pl-9 pr-8 py-2.5 text-sm bg-[#F7F6F2] border border-[#D9D1C5]/80 rounded text-[#242424] placeholder-[#5A5752]/70 focus:outline-none focus:border-[#A58A60]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5A5752] hover:text-[#242424] cursor-pointer"
                    aria-label="Limpar busca"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Profile Category List */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <div className="text-xs uppercase tracking-wider text-[#5A5752] font-semibold">
                Perfil Profissional
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfessionalFilter('all');
                    setMobileFiltersOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded text-sm transition-colors cursor-pointer ${
                    professionalFilter === 'all'
                      ? 'bg-[#242424] text-white font-medium'
                      : 'text-[#242424] hover:bg-[#F7F6F2]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 opacity-80" />
                    <span>Todas as Coleções</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfessionalFilter('architect');
                    setMobileFiltersOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded text-sm transition-colors cursor-pointer ${
                    professionalFilter === 'architect'
                      ? 'bg-[#242424] text-white font-medium'
                      : 'text-[#242424] hover:bg-[#F7F6F2]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Compass className="w-4 h-4 opacity-80" />
                    <span>Arquitetos</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfessionalFilter('seller');
                    setMobileFiltersOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded text-sm transition-colors cursor-pointer ${
                    professionalFilter === 'seller'
                      ? 'bg-[#242424] text-white font-medium'
                      : 'text-[#242424] hover:bg-[#F7F6F2]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 opacity-80" />
                    <span>Vendedores</span>
                  </span>
                </button>
              </div>
            </div>

            {/* Sort Libraries */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <label className="block text-xs uppercase tracking-wider text-[#5A5752] font-semibold">
                Ordenar Bibliotecas
              </label>
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as any);
                  setMobileFiltersOpen(false);
                }}
                className="w-full px-3 py-2.5 bg-[#F7F6F2] border border-[#D9D1C5]/80 rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
              >
                <option value="recent">Atualizadas Recentemente</option>
                <option value="items-desc">Maior Quantidade de Móveis</option>
                <option value="name-asc">Ordem Alfabética (A a Z)</option>
              </select>
            </div>

            {/* Quick Navigation Box */}
            <div className="border-t border-[#F7F6F2] pt-5 space-y-2.5 text-sm">
              <div className="text-xs uppercase tracking-wider text-[#5A5752] font-semibold">
                Acesso Rápido
              </div>
              <button
                type="button"
                onClick={() => setCurrentView('catalog')}
                className="w-full text-left px-3 py-2.5 rounded border border-[#D9D1C5]/70 hover:border-[#A58A60] text-[#242424] transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>Catálogo Oficial</span>
                <ArrowRight className="w-4 h-4 text-[#8C734B]" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentView(currentUser ? 'my-account' : 'login')}
                className="w-full text-left px-3 py-2.5 rounded bg-[#F7F6F2] hover:bg-[#EFECE6] text-[#242424] transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>{currentUser ? 'Gerenciar Minhas Bibliotecas' : 'Entrar / Criar Conta'}</span>
                <ArrowRight className="w-4 h-4 text-[#8C734B]" />
              </button>
            </div>
          </aside>

          {/* RIGHT MAIN AREA: Summary + Public Libraries Grid */}
          <div ref={listTopRef} className="flex-1 min-w-0 space-y-6 w-full scroll-mt-24">
            <div className="flex items-center justify-between text-sm text-[#5A5752] bg-white px-4 py-3 rounded border border-[#D9D1C5]/50">
              <div className="flex items-center gap-2">
                <span>
                  Exibindo <span className="font-semibold text-[#242424]">{libraries.length}</span> de{' '}
                  <span className="font-semibold text-[#242424]">{totalItems}</span>{' '}
                  {totalItems === 1 ? 'biblioteca pública' : 'bibliotecas públicas'}
                </span>
                {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A58A60]" />}
              </div>
              {professionalFilter !== 'all' && (
                <span className="text-[#8C734B] font-medium">
                  Filtro: {professionalFilter === 'architect' ? 'Arquitetos' : 'Vendedores'}
                </span>
              )}
            </div>

            {isLoading && libraries.length === 0 ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3 text-sm text-[#5A5752] bg-white rounded border border-[#D9D1C5]/50">
                <Loader2 className="w-6 h-6 animate-spin text-[#A58A60]" />
                <span>Carregando bibliotecas públicas...</span>
              </div>
            ) : libraries.length > 0 ? (
              <div className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 transition-opacity duration-200 ${isLoading ? 'opacity-65' : 'opacity-100'}`}>
                {libraries.map((lib) => {
                  const ownerName = lib.owner?.name || 'Profissional ORO CASA';
                  const profileLabel = lib.owner?.professionalType === 'seller' ? 'Vendedor' : 'Arquiteto';

                  return (
                    <article
                      key={lib.id}
                      onClick={() => navigateToLibrary(lib.id)}
                      className="group bg-white rounded border border-[#D9D1C5]/60 overflow-hidden hover:border-[#A58A60] transition-all duration-300 shadow-xs flex flex-col justify-between cursor-pointer"
                    >
                      {/* Cover Image */}
                      <div className="relative aspect-[16/10] bg-[#EFECE6] overflow-hidden">
                        <LibraryCover
                          coverImage={lib.coverImage}
                          previewImages={lib.previewImages}
                          ownerName={ownerName}
                          alt={lib.name}
                          hoverZoom
                        />
                        <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-xs text-xs uppercase tracking-wider font-medium text-[#242424] shadow-xs">
                          {lib.productCount} {lib.productCount === 1 ? 'móvel' : 'móveis'}
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                        <div className="space-y-3">
                          {/* Owner Info */}
                          <div className="flex items-center gap-3">
                            <OwnerAvatar
                              name={ownerName}
                              photoUrl={lib.owner?.photoUrl}
                              photoPosition={lib.owner?.photoPosition}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-[#242424] truncate">{ownerName}</div>
                              <div className="text-xs uppercase tracking-wider text-[#8C734B] font-medium">
                                {profileLabel}
                                {lib.owner?.company ? ` · ${lib.owner.company}` : ''}
                              </div>
                            </div>
                          </div>

                          {/* Title & Description */}
                          <div className="space-y-1.5 pt-1">
                            <h2 className="font-serif text-xl text-[#242424] font-normal group-hover:text-[#8C734B] transition-colors">
                              {lib.name}
                            </h2>
                            {lib.description && (
                              <p className="text-sm text-[#5A5752] leading-relaxed line-clamp-2">
                                {lib.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Action Footer */}
                        <div className="pt-4 border-t border-[#F7F6F2] flex items-center justify-between gap-2 text-xs">
                          {currentUser && lib.userId !== currentUser.id ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLibraryToCopy(lib);
                              }}
                              className="px-2.5 py-1.5 rounded border border-[#D9D1C5] bg-[#F7F6F2] hover:border-[#A58A60] hover:bg-[#EFECE6] text-[#242424] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              title="Copiar esta biblioteca para a sua conta"
                            >
                              <Copy className="w-3.5 h-3.5 text-[#8C734B]" />
                              <span>Copiar</span>
                            </button>
                          ) : (
                            <span className="text-[#5A5752]">
                              {lib.productCount} {lib.productCount === 1 ? 'móvel selecionado' : 'móveis selecionados'}
                            </span>
                          )}
                          <span className="text-[#242424] font-semibold flex items-center gap-1.5 group-hover:text-[#8C734B] transition-colors">
                            <span>Abrir Biblioteca</span>
                            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border border-[#D9D1C5]/50 rounded p-12 text-center space-y-4">
                <BookOpen className="w-8 h-8 text-[#A58A60] mx-auto" />
                <h3 className="font-serif text-2xl text-[#242424]">Nenhuma biblioteca pública encontrada</h3>
                <p className="text-sm text-[#5A5752] max-w-md mx-auto">
                  Nenhuma coleção pública corresponde aos filtros aplicados no momento.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
                  >
                    Exibir Todas as Bibliotecas
                  </button>
                )}
              </div>
            )}

            <PaginationBar
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              itemLabelSingular="biblioteca"
              itemLabelPlural="bibliotecas"
              onPageChange={handlePageChange}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(1);
              }}
              pageSizeOptions={[12, 24, 36]}
            />
          </div>
        </div>
      </div>

      <CopyLibraryModal
        sourceLibrary={libraryToCopy}
        onClose={() => setLibraryToCopy(null)}
      />
    </div>
  );
};
