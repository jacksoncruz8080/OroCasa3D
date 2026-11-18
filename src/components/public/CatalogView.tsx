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
  Box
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
    comparatorIds 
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

  return (
    <div className="py-12 lg:py-16 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header Breadcrumb & Title */}
        <div className="mb-8 space-y-2">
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

        {/* Quick Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded text-xs uppercase tracking-wider font-medium whitespace-nowrap transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#242424] text-white shadow-xs'
                : 'bg-white text-[#77746F] hover:text-[#242424] border border-[#D9D1C5]/60'
            }`}
          >
            Todas as Peças ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded text-xs uppercase tracking-wider font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#242424] text-white shadow-xs'
                  : 'bg-white text-[#77746F] hover:text-[#242424] border border-[#D9D1C5]/60'
              }`}
            >
              {cat.name} ({products.filter((p) => p.category === cat.id).length})
            </button>
          ))}
        </div>

        {/* Filter Bar & Search */}
        <div className="bg-white border border-[#D9D1C5]/60 rounded p-4 mb-8 space-y-4 shadow-xs">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77746F]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nome, código ou material (ex: Verona, Nogueira)..."
                className="w-full pl-9 pr-8 py-2 text-xs bg-[#F7F6F2] border border-[#D9D1C5]/50 rounded text-[#242424] placeholder-[#77746F] focus:outline-none focus:border-[#A58A60]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#77746F] hover:text-[#242424]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Mobile Filter Toggle */}
            <button
              onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
              className="lg:hidden flex items-center justify-center gap-2 px-4 py-2 border border-[#D9D1C5] rounded text-xs text-[#242424] bg-[#F7F6F2]"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filtros ({hasActiveFilters ? 'Ativos' : 'Todos'})</span>
            </button>

            {/* Desktop Filters Row */}
            <div className="hidden lg:flex items-center gap-3 text-xs text-[#242424]">
              {/* Category Select */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F]">Categoria:</span>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as any)}
                  className="px-2.5 py-1.5 bg-[#F7F6F2] border border-[#D9D1C5]/60 rounded text-xs text-[#242424] focus:outline-none focus:border-[#A58A60]"
                >
                  <option value="all">Todas as Categorias</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Environment Select */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F]">Ambiente:</span>
                <select
                  value={selectedEnvironment}
                  onChange={(e) => setSelectedEnvironment(e.target.value)}
                  className="px-2.5 py-1.5 bg-[#F7F6F2] border border-[#D9D1C5]/60 rounded text-xs text-[#242424] focus:outline-none focus:border-[#A58A60]"
                >
                  <option value="all">Todos os Ambientes</option>
                  <option value="living">Living & Sala de Estar</option>
                  <option value="dining">Sala de Jantar</option>
                  <option value="bedroom">Suíte & Quarto</option>
                  <option value="outdoor">Varanda & Externo</option>
                </select>
              </div>

              {/* Style Select */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F]">Estilo:</span>
                <select
                  value={selectedStyle}
                  onChange={(e) => setSelectedStyle(e.target.value)}
                  className="px-2.5 py-1.5 bg-[#F7F6F2] border border-[#D9D1C5]/60 rounded text-xs text-[#242424] focus:outline-none focus:border-[#A58A60]"
                >
                  <option value="all">Todos os Estilos</option>
                  <option value="contemporary">Contemporâneo</option>
                  <option value="minimalist">Minimalista</option>
                  <option value="organic">Orgânico Escultural</option>
                  <option value="classic-modern">Modernista Clássico</option>
                </select>
              </div>

              {/* Manufacturer */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F]">Fabricante:</span>
                <select
                  value={selectedManufacturer}
                  onChange={(e) => setSelectedManufacturer(e.target.value)}
                  className="px-2.5 py-1.5 bg-[#F7F6F2] border border-[#D9D1C5]/60 rounded text-xs text-[#242424] focus:outline-none focus:border-[#A58A60]"
                >
                  <option value="all">Todos os Fabricantes</option>
                  {manufacturers.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>

              {/* Order / Sort */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F]">Ordenar:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-2.5 py-1.5 bg-[#F7F6F2] border border-[#D9D1C5]/60 rounded text-xs text-[#242424] focus:outline-none focus:border-[#A58A60]"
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

              {/* Stock check */}
              <label className="flex items-center gap-1.5 text-xs text-[#77746F] cursor-pointer pl-2">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="rounded border-[#D9D1C5] text-[#A58A60] focus:ring-0"
                />
                <span>Pronta Entrega</span>
              </label>

              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="text-xs text-[#A58A60] hover:underline ml-2"
                >
                  Limpar
                </button>
              )}
            </div>
          </div>

          {/* Mobile Filter Drawer Body */}
          {mobileFiltersOpen && (
            <div className="lg:hidden pt-4 border-t border-[#D9D1C5]/40 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] uppercase text-[#77746F] mb-1">Categoria:</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs"
                >
                  <option value="all">Todas as Categorias</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#77746F] mb-1">Ambiente:</label>
                <select
                  value={selectedEnvironment}
                  onChange={(e) => setSelectedEnvironment(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs"
                >
                  <option value="all">Todos os Ambientes</option>
                  <option value="living">Living & Estar</option>
                  <option value="dining">Sala de Jantar</option>
                  <option value="outdoor">Área Externa</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#77746F] mb-1">Fabricante:</label>
                <select
                  value={selectedManufacturer}
                  onChange={(e) => setSelectedManufacturer(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs"
                >
                  <option value="all">Todos os Fabricantes</option>
                  {manufacturers.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 text-xs text-[#242424]">
                  <input
                    type="checkbox"
                    checked={onlyInStock}
                    onChange={(e) => setOnlyInStock(e.target.checked)}
                    className="rounded border-[#D9D1C5]"
                  />
                  <span>Apenas Pronta Entrega</span>
                </label>
                {hasActiveFilters && (
                  <button onClick={resetFilters} className="text-xs text-[#A58A60] underline">
                    Limpar Filtros
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Results counter and comparison indicator */}
        <div className="flex items-center justify-between text-xs text-[#77746F] mb-6">
          <div>
            Exibindo <span className="font-semibold text-[#242424]">{filteredProducts.length}</span> {filteredProducts.length === 1 ? 'peça de mobiliário' : 'peças de mobiliário'}
          </div>
          {comparatorIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span>{comparatorIds.length} produto(s) no comparador</span>
              <button
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="text-[#A58A60] hover:underline"
              >
                Ver Comparação
              </button>
            </div>
          )}
        </div>

        {/* Product Grid: 4 columns desktop, 2 tablets, 1/2 mobile */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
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

                    {/* Quick Bookmark and Compare Actions */}
                    <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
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
              className="px-5 py-2 bg-[#242424] text-white text-xs uppercase tracking-wider rounded hover:bg-[#A58A60] transition-colors"
            >
              Restaurar Catálogo
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
