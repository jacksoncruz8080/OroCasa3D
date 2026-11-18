import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ProductCategory } from '../../types/index.ts';
import { filterProducts } from '../../utils/calculations.ts';
import { 
  Search, 
  SlidersHorizontal, 
  ArrowRight, 
  Bookmark, 
  Scale, 
  X, 
  Check,
  Box,
  BookOpen
} from 'lucide-react';

export const CatalogView: React.FC = () => {
  const { 
    products, 
    categories, 
    manufacturers, 
    navigateToProduct, 
    currentUser, 
    toggleFavorite, 
    isFavorite, 
    addToComparator, 
    comparatorIds,
    openAddToLibraryModal
  } = useApp();

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [selectedEnvironment, setSelectedEnvironment] = useState<string>('all');
  const [selectedStyle, setSelectedStyle] = useState<string>('all');
  const [selectedManufacturer, setSelectedManufacturer] = useState<string>('all');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc'>('featured');

  // Check if a category was pre-selected from homepage
  useEffect(() => {
    const savedCat = sessionStorage.getItem('oro_selected_category');
    if (savedCat) {
      setSelectedCategory(savedCat as ProductCategory);
      sessionStorage.removeItem('oro_selected_category');
    }
  }, []);

  const filteredProducts = useMemo(() => {
    const list = filterProducts(products, {
      searchQuery,
      category: selectedCategory,
      environment: selectedEnvironment,
      style: selectedStyle,
      manufacturerId: selectedManufacturer,
      onlyInStock,
    });

    if (sortBy === 'name-asc') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'name-desc') {
      list.sort((a, b) => b.name.localeCompare(a.name));
    } else if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    }

    return list;
  }, [products, searchQuery, selectedCategory, selectedEnvironment, selectedStyle, selectedManufacturer, onlyInStock, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedEnvironment('all');
    setSelectedStyle('all');
    setSelectedManufacturer('all');
    setOnlyInStock(false);
    setSortBy('featured');
  };

  const hasActiveFilters = 
    searchQuery !== '' || 
    selectedCategory !== 'all' || 
    selectedEnvironment !== 'all' || 
    selectedStyle !== 'all' || 
    selectedManufacturer !== 'all' || 
    onlyInStock;

  const countForCategory = (catId: string) =>
    products.filter((p) => p.published && p.category === catId).length;
  const totalPublishedCount = products.filter((p) => p.published).length;

  const environments = [
    { id: 'all', label: 'Todos os Ambientes' },
    { id: 'living', label: 'Living & Sala de Estar' },
    { id: 'dining', label: 'Sala de Jantar' },
    { id: 'bedroom', label: 'Suíte & Quarto' },
    { id: 'outdoor', label: 'Varanda & Externo' },
  ];

  const styles = [
    { id: 'all', label: 'Todos os Estilos' },
    { id: 'contemporary', label: 'Contemporâneo' },
    { id: 'minimalist', label: 'Minimalista' },
    { id: 'organic', label: 'Orgânico Escultural' },
    { id: 'classic-modern', label: 'Modernista Clássico' },
  ];

  return (
    <div className="py-12 lg:py-16 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header Breadcrumb & Title */}
        <div className="mb-8 pb-6 border-b border-[#D9D1C5]/50 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="text-[10px] tracking-[0.25em] uppercase text-[#A58A60] font-medium">
              Catálogo ORO CASA
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#242424] font-normal tracking-tight">
              Coleção de Mobiliário Solto
            </h1>
            <p className="text-xs sm:text-sm text-[#77746F] max-w-2xl font-light">
              Mobiliário com rigor de marcenaria, proporções arquitetônicas e acabamentos refinados em mármores, madeiras nobres e tecidos selecionados.
            </p>
          </div>

          {/* Mobile Sidebar Toggle */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-[#D9D1C5] rounded text-xs uppercase tracking-wider font-medium text-[#242424] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#A58A60]" />
            <span>{mobileFiltersOpen ? 'Ocultar Filtros' : `Categorias & Filtros${hasActiveFilters ? ' (Ativos)' : ''}`}</span>
          </button>
        </div>

        {/* Left Sidebar + Right Product Grid Layout */}
        <div className="flex flex-col lg:flex-row items-start gap-8 lg:gap-10">
          {/* LEFT SIDEBAR: Categories, Search, Filters & Sort */}
          <aside
            className={`w-full lg:w-72 xl:w-80 shrink-0 lg:sticky lg:top-24 bg-white border border-[#D9D1C5]/60 rounded p-6 space-y-6 shadow-xs ${
              mobileFiltersOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#242424] font-semibold">
                Categorias & Filtros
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
                Buscar Peça
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#77746F]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nome, código ou material..."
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

            {/* Vertical Categories Menu */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <div className="text-[10px] uppercase tracking-wider text-[#77746F] font-semibold">
                Categorias
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-[#242424] text-white font-medium'
                      : 'text-[#242424] hover:bg-[#F7F6F2]'
                  }`}
                >
                  <span>Todas as Peças</span>
                  <span className={`text-[11px] font-mono ${selectedCategory === 'all' ? 'text-[#D9D1C5]' : 'text-[#77746F]'}`}>
                    {totalPublishedCount}
                  </span>
                </button>
                {categories.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#242424] text-white font-medium'
                          : 'text-[#242424] hover:bg-[#F7F6F2]'
                      }`}
                    >
                      <span className="truncate pr-2">{cat.name}</span>
                      <span className={`text-[11px] font-mono shrink-0 ${active ? 'text-[#D9D1C5]' : 'text-[#77746F]'}`}>
                        {countForCategory(cat.id)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Environment Filter */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <div className="text-[10px] uppercase tracking-wider text-[#77746F] font-semibold">
                Ambiente
              </div>
              <div className="space-y-1">
                {environments.map((env) => {
                  const active = selectedEnvironment === env.id;
                  return (
                    <button
                      key={env.id}
                      type="button"
                      onClick={() => setSelectedEnvironment(env.id)}
                      className={`w-full text-left px-3 py-1.5 rounded text-xs transition-colors flex items-center justify-between cursor-pointer ${
                        active
                          ? 'bg-[#F7F6F2] text-[#242424] font-semibold border border-[#A58A60]/60'
                          : 'text-[#77746F] hover:text-[#242424] hover:bg-[#F7F6F2]/60'
                      }`}
                    >
                      <span>{env.label}</span>
                      {active && <Check className="w-3 h-3 text-[#A58A60]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Style Filter */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <label className="block text-[10px] uppercase tracking-wider text-[#77746F] font-semibold">
                Estilo
              </label>
              <select
                value={selectedStyle}
                onChange={(e) => setSelectedStyle(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7F6F2] border border-[#D9D1C5]/60 rounded text-xs text-[#242424] focus:outline-none focus:border-[#A58A60]"
              >
                {styles.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Manufacturer Filter */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <label className="block text-[10px] uppercase tracking-wider text-[#77746F] font-semibold">
                Atelier / Fabricante
              </label>
              <select
                value={selectedManufacturer}
                onChange={(e) => setSelectedManufacturer(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7F6F2] border border-[#D9D1C5]/60 rounded text-xs text-[#242424] focus:outline-none focus:border-[#A58A60]"
              >
                <option value="all">Todos os Fabricantes</option>
                {manufacturers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Order / Sort */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <label className="block text-[10px] uppercase tracking-wider text-[#77746F] font-semibold">
                Ordenar Coleção
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full px-3 py-2 bg-[#F7F6F2] border border-[#D9D1C5]/60 rounded text-xs text-[#242424] focus:outline-none focus:border-[#A58A60]"
              >
                <option value="featured">Curadoria ORO CASA</option>
                <option value="name-asc">Nome (A a Z)</option>
                <option value="name-desc">Nome (Z a A)</option>
                {currentUser && (
                  <>
                    <option value="price-asc">Menor Valor</option>
                    <option value="price-desc">Maior Valor</option>
                  </>
                )}
              </select>
            </div>

            {/* Stock availability */}
            <div className="border-t border-[#F7F6F2] pt-4">
              <label className="flex items-center gap-2.5 text-xs text-[#242424] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="rounded border-[#D9D1C5] text-[#A58A60] focus:ring-0"
                />
                <span>Apenas Pronta Entrega</span>
              </label>
            </div>
          </aside>

          {/* RIGHT MAIN AREA: Counter & Product Grid */}
          <div className="flex-1 min-w-0 space-y-6 w-full">
            {/* Results counter and comparison indicator */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#77746F] bg-white px-4 py-3 rounded border border-[#D9D1C5]/50">
              <div>
                Exibindo <span className="font-semibold text-[#242424]">{filteredProducts.length}</span>{' '}
                {filteredProducts.length === 1 ? 'peça de mobiliário' : 'peças de mobiliário'}
              </div>
              {comparatorIds.length > 0 && (
                <div className="flex items-center gap-2">
                  <span>{comparatorIds.length} produto(s) no comparador</span>
                </div>
              )}
            </div>

            {/* Product Grid */}
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredProducts.map((product) => {
                  const favorite = isFavorite(product.id);
                  const inCompare = comparatorIds.includes(product.id);
                  const category = categories.find((c) => c.id === product.category);

                  return (
                    <div
                      key={product.id}
                      className="group flex flex-col justify-between bg-white rounded border border-[#D9D1C5]/50 overflow-hidden hover:border-[#A58A60]/70 transition-all duration-300 hover:shadow-xs"
                    >
                      {/* Image Viewport */}
                      <div
                        onClick={() => navigateToProduct(product.id)}
                        className="relative aspect-[4/3] bg-[#EFECE6] overflow-hidden cursor-pointer"
                      >
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />

                        {/* Stock indicator badge */}
                        <div className="absolute top-3 left-3">
                          {product.inStock ? (
                            <span className="text-[10px] tracking-wider uppercase bg-white/90 text-[#242424] px-2 py-0.5 rounded-xs backdrop-blur-xs font-medium">
                              Pronta Entrega
                            </span>
                          ) : (
                            <span className="text-[10px] tracking-wider uppercase bg-[#242424]/75 text-white px-2 py-0.5 rounded-xs backdrop-blur-xs font-light">
                              Produção ({product.leadTimeWeeks} sem.)
                            </span>
                          )}
                        </div>

                        {/* Quick Bookmark, Library and Compare Actions */}
                        <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openAddToLibraryModal(product.id);
                            }}
                            className="p-2 rounded-full backdrop-blur-xs transition-colors shadow-xs bg-white/90 text-[#242424] hover:bg-[#A58A60] hover:text-white cursor-pointer"
                            title="Adicionar à Biblioteca"
                            aria-label="Adicionar à Biblioteca"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(product.id);
                            }}
                            className={`p-2 rounded-full backdrop-blur-xs transition-colors shadow-xs ${
                              favorite
                                ? 'bg-[#242424] text-white'
                                : 'bg-white/90 text-[#242424] hover:bg-[#242424] hover:text-white'
                            }`}
                            title="Favoritar"
                            aria-label="Salvar nos Favoritos"
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              addToComparator(product.id);
                            }}
                            className={`p-2 rounded-full backdrop-blur-xs transition-colors shadow-xs ${
                              inCompare
                                ? 'bg-[#A58A60] text-white'
                                : 'bg-white/90 text-[#242424] hover:bg-[#A58A60] hover:text-white'
                            }`}
                            title="Comparar"
                            aria-label="Adicionar ao Comparador"
                          >
                            <Scale className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* 3D badge indicator */}
                        {(product.model_3d_status === 'ready' || Boolean(product.model_3d_url)) && (
                          <div className="absolute bottom-2.5 left-2.5">
                            <span className="text-[10px] tracking-wider uppercase bg-[#242424]/85 text-white px-2 py-0.5 rounded-xs backdrop-blur-xs font-medium flex items-center gap-1 border border-white/10 shadow-xs">
                              <Box className="w-3 h-3 text-[#A58A60]" />
                              <span>3D 360°</span>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Metadata and Details */}
                      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[10px] text-[#77746F] uppercase tracking-wider">
                            <span>{category?.name || 'Mobiliário'}</span>
                            <span className="font-mono">{product.code}</span>
                          </div>

                          <h3
                            onClick={() => navigateToProduct(product.id)}
                            className="font-serif text-lg text-[#242424] font-medium hover:text-[#A58A60] transition-colors cursor-pointer"
                          >
                            {product.name}
                          </h3>

                          <p className="text-xs text-[#77746F] line-clamp-2 leading-relaxed font-light">
                            {product.shortDescription}
                          </p>

                          <div className="text-[11px] text-[#77746F] pt-1">
                            <span className="text-[#242424] font-medium">Dimensões:</span> {product.dimensions.widthCm} × {product.dimensions.heightCm} × {product.dimensions.depthCm} cm
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#F7F6F2] flex items-center justify-between">
                          {currentUser ? (
                            <div className="font-mono text-xs font-semibold text-[#242424] tabular-nums">
                              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.price)}
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#A58A60] tracking-wider uppercase font-medium">
                              Sob Consulta
                            </span>
                          )}

                          <button
                            onClick={() => navigateToProduct(product.id)}
                            className="text-xs text-[#242424] hover:text-[#A58A60] flex items-center gap-1 font-medium group-hover:translate-x-0.5 transition-transform cursor-pointer"
                          >
                            <span>Especificar</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border border-[#D9D1C5]/40 rounded p-12 text-center space-y-4">
                <h3 className="font-serif text-2xl text-[#242424]">Nenhuma peça encontrada</h3>
                <p className="text-xs text-[#77746F] max-w-md mx-auto">
                  Nenhum produto corresponde aos critérios selecionados. Experimente limpar os filtros ou realizar uma nova busca.
                </p>
                <button
                  onClick={resetFilters}
                  className="px-5 py-2 bg-[#242424] text-white text-xs uppercase tracking-wider rounded hover:bg-[#A58A60] transition-colors cursor-pointer"
                >
                  Restaurar Catálogo
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
