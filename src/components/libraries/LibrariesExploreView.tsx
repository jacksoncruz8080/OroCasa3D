import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ProfessionalType } from '../../types/index.ts';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Compass,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';

export const LibrariesExploreView: React.FC = () => {
  const {
    publicLibraries,
    isLibrariesLoading,
    refreshPublicLibraries,
    navigateToLibrary,
    currentUser,
    setCurrentView,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [professionalFilter, setProfessionalFilter] = useState<'all' | ProfessionalType>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'items-desc' | 'name-asc'>('recent');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      refreshPublicLibraries({
        q: searchQuery.trim() || undefined,
        professionalType: professionalFilter,
      });
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery, professionalFilter, refreshPublicLibraries]);

  const sortedLibraries = useMemo(() => {
    const list = [...publicLibraries];
    if (sortBy === 'items-desc') {
      list.sort((a, b) => b.productCount - a.productCount);
    } else if (sortBy === 'name-asc') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }
    return list;
  }, [publicLibraries, sortBy]);

  const hasActiveFilters = searchQuery.trim() !== '' || professionalFilter !== 'all' || sortBy !== 'recent';

  const resetFilters = () => {
    setSearchQuery('');
    setProfessionalFilter('all');
    setSortBy('recent');
  };

  const getInitials = (name: string) =>
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');

  return (
    <div className="py-12 lg:py-16 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-8">
        {/* Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#D9D1C5]/50 pb-8">
          <div className="space-y-2 max-w-2xl">
            <div className="text-[10px] tracking-[0.25em] uppercase text-[#A58A60] font-semibold">
              Curadorias Compartilhadas · ORO CASA
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#242424] font-normal tracking-tight">
              Bibliotecas de Especificação
            </h1>
            <p className="text-xs sm:text-sm text-[#77746F] font-light leading-relaxed">
              Explore seleções públicas de mobiliário criadas por arquitetos e consultores credenciados. Cada biblioteca reúne peças do catálogo oficial ORO CASA organizadas para referência de projetos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="lg:hidden flex items-center gap-2 px-4 py-2.5 bg-white border border-[#D9D1C5] rounded text-xs uppercase tracking-wider font-medium text-[#242424] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#A58A60]" />
              <span>{mobileFiltersOpen ? 'Ocultar Filtros' : 'Perfis & Filtros'}</span>
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={() => setCurrentView('my-account')}
                className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-[0.14em] font-medium rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                Minhas Bibliotecas
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCurrentView('login')}
                className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-[0.14em] font-medium rounded transition-colors cursor-pointer whitespace-nowrap"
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
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#242424] font-semibold">
                Filtros & Categorias
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[11px] text-[#A58A60] hover:underline font-medium cursor-pointer"
                >
                  Limpar tudo
                </button>
              )}
            </div>

            {/* Search */}
            <div className="space-y-2">
              <label className="block text-[10px] uppercase tracking-wider text-[#77746F] font-semibold">
                Buscar Curadoria
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#77746F]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Biblioteca, conceito ou autor..."
                  className="w-full pl-9 pr-8 py-2 text-xs bg-[#F7F6F2] border border-[#D9D1C5]/60 rounded text-[#242424] placeholder-[#77746F] focus:outline-none focus:border-[#A58A60]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#77746F] hover:text-[#242424] cursor-pointer"
                    aria-label="Limpar busca"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Profile Category List */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <div className="text-[10px] uppercase tracking-wider text-[#77746F] font-semibold">
                Perfil Profissional
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setProfessionalFilter('all')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs transition-colors cursor-pointer ${
                    professionalFilter === 'all'
                      ? 'bg-[#242424] text-white font-medium'
                      : 'text-[#242424] hover:bg-[#F7F6F2]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <BookOpen className="w-3.5 h-3.5 opacity-80" />
                    <span>Todas as Curadorias</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setProfessionalFilter('architect')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs transition-colors cursor-pointer ${
                    professionalFilter === 'architect'
                      ? 'bg-[#242424] text-white font-medium'
                      : 'text-[#242424] hover:bg-[#F7F6F2]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Compass className="w-3.5 h-3.5 opacity-80" />
                    <span>Arquitetos</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setProfessionalFilter('seller')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs transition-colors cursor-pointer ${
                    professionalFilter === 'seller'
                      ? 'bg-[#242424] text-white font-medium'
                      : 'text-[#242424] hover:bg-[#F7F6F2]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 opacity-80" />
                    <span>Vendedores</span>
                  </span>
                </button>
              </div>
            </div>

            {/* Sort Libraries */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <label className="block text-[10px] uppercase tracking-wider text-[#77746F] font-semibold">
                Ordenar Bibliotecas
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full px-3 py-2 bg-[#F7F6F2] border border-[#D9D1C5]/60 rounded text-xs text-[#242424] focus:outline-none focus:border-[#A58A60]"
              >
                <option value="recent">Atualizadas Recentemente</option>
                <option value="items-desc">Maior Quantidade de Peças</option>
                <option value="name-asc">Ordem Alfabética (A a Z)</option>
              </select>
            </div>

            {/* Quick Navigation Box */}
            <div className="border-t border-[#F7F6F2] pt-5 space-y-2.5 text-xs">
              <div className="text-[10px] uppercase tracking-wider text-[#77746F] font-semibold">
                Acesso Rápido
              </div>
              <button
                type="button"
                onClick={() => setCurrentView('catalog')}
                className="w-full text-left px-3 py-2 rounded border border-[#D9D1C5]/70 hover:border-[#A58A60] text-[#242424] transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>Catálogo Oficial</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#A58A60]" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentView(currentUser ? 'my-account' : 'login')}
                className="w-full text-left px-3 py-2 rounded bg-[#F7F6F2] hover:bg-[#EFECE6] text-[#242424] transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>{currentUser ? 'Gerenciar Minhas Bibliotecas' : 'Entrar / Criar Conta'}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#A58A60]" />
              </button>
            </div>
          </aside>

          {/* RIGHT MAIN AREA: Summary + Public Libraries Grid */}
          <div className="flex-1 min-w-0 space-y-6 w-full">
            <div className="flex items-center justify-between text-xs text-[#77746F] bg-white px-4 py-3 rounded border border-[#D9D1C5]/50">
              <div>
                Exibindo <span className="font-semibold text-[#242424]">{sortedLibraries.length}</span>{' '}
                {sortedLibraries.length === 1 ? 'biblioteca pública' : 'bibliotecas públicas'}
              </div>
              {professionalFilter !== 'all' && (
                <span className="text-[#A58A60] font-medium">
                  Filtro: {professionalFilter === 'architect' ? 'Arquitetos' : 'Vendedores'}
                </span>
              )}
            </div>

            {isLibrariesLoading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3 text-xs text-[#77746F] bg-white rounded border border-[#D9D1C5]/50">
                <Loader2 className="w-6 h-6 animate-spin text-[#A58A60]" />
                <span>Carregando bibliotecas públicas...</span>
              </div>
            ) : sortedLibraries.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {sortedLibraries.map((lib) => {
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
                        <img
                          src={lib.coverImage}
                          alt={lib.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-xs text-[10px] uppercase tracking-wider font-medium text-[#242424] shadow-xs">
                          {lib.productCount} {lib.productCount === 1 ? 'produto' : 'produtos'}
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                        <div className="space-y-3">
                          {/* Owner Info */}
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#EFECE6] border border-[#D9D1C5] overflow-hidden flex items-center justify-center shrink-0">
                              {lib.owner?.photoUrl ? (
                                <img
                                  src={lib.owner.photoUrl}
                                  alt={ownerName}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-[11px] font-serif text-[#242424] font-semibold">
                                  {getInitials(ownerName)}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-[#242424] truncate">{ownerName}</div>
                              <div className="text-[10px] uppercase tracking-wider text-[#A58A60] font-medium">
                                {profileLabel}
                                {lib.owner?.company ? ` · ${lib.owner.company}` : ''}
                              </div>
                            </div>
                          </div>

                          {/* Title & Description */}
                          <div className="space-y-1.5 pt-1">
                            <h2 className="font-serif text-xl text-[#242424] font-normal group-hover:text-[#A58A60] transition-colors">
                              {lib.name}
                            </h2>
                            {lib.description && (
                              <p className="text-xs text-[#77746F] font-light leading-relaxed line-clamp-2">
                                {lib.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Action Footer */}
                        <div className="pt-4 border-t border-[#F7F6F2] flex items-center justify-between text-xs">
                          <span className="text-[#77746F]">
                            {lib.productCount} {lib.productCount === 1 ? 'peça selecionada' : 'peças selecionadas'}
                          </span>
                          <span className="text-[#242424] font-medium flex items-center gap-1.5 group-hover:text-[#A58A60] transition-colors">
                            <span>Visualizar Biblioteca</span>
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
                <p className="text-xs text-[#77746F] max-w-md mx-auto font-light">
                  Nenhuma curadoria pública corresponde aos filtros aplicados no momento.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-5 py-2 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
                  >
                    Exibir Todas as Bibliotecas
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
