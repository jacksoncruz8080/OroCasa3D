import React, { useState, useMemo, useEffect, useLayoutEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { Product, ProductCategory } from '../../types/index.ts';
import { filterProducts } from '../../utils/calculations.ts';
import { apiClient } from '../../lib/apiClient.ts';
import { getThumbnailUrl } from '../../lib/imageUtils.ts';
import { PaginationBar } from '../common/PaginationBar.tsx';
import { 
  Search, 
  SlidersHorizontal, 
  ArrowRight, 
  Star, 
  Scale, 
  X, 
  Check,
  Box,
  BookOpen,
  Loader2
} from 'lucide-react';

type CatalogSort = 'featured' | 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc';

interface PersistedCatalogState {
  searchQuery: string;
  selectedCategory: ProductCategory | 'all';
  selectedEnvironment: string;
  selectedStyle: string;
  selectedManufacturer: string;
  onlyInStock: boolean;
  sortBy: CatalogSort;
  page: number;
  pageSize: number;
  scrollY: number;
  shouldRestoreScroll: boolean;
  pagedProducts: Product[] | null;
  totalItems: number;
  totalPages: number;
  serverCategoryCounts: Record<string, number> | null;
  serverTotalPublished: number | null;
}

const persistedCatalogState: PersistedCatalogState = {
  searchQuery: '',
  selectedCategory: 'all',
  selectedEnvironment: 'all',
  selectedStyle: 'all',
  selectedManufacturer: 'all',
  onlyInStock: false,
  sortBy: 'featured',
  page: 1,
  pageSize: 12,
  scrollY: 0,
  shouldRestoreScroll: false,
  pagedProducts: null,
  totalItems: 0,
  totalPages: 1,
  serverCategoryCounts: null,
  serverTotalPublished: null,
};

export function clearCatalogScrollRestore(): void {
  persistedCatalogState.shouldRestoreScroll = false;
}

function consumePreselectedCategory(): ProductCategory | null {
  try {
    const savedCat = sessionStorage.getItem('oro_selected_category');
    if (savedCat) {
      sessionStorage.removeItem('oro_selected_category');
      return savedCat as ProductCategory;
    }
  } catch {
    // ignore storage access errors
  }
  return null;
}

export const CatalogView: React.FC = () => {
  const { 
    products, 
    categories, 
    manufacturers, 
    navigateToProduct, 
    currentUser, 
    toggleFavorite, 
    isFavorite, 
    toggleComparator,
    clearComparator,
    comparatorIds,
    setCurrentView,
    openAddToLibraryModal
  } = useApp();

  // Synchronously resolve pre-selected category from homepage (if any) before initializing state
  const initialPreselectedCategoryRef = useRef<ProductCategory | null | undefined>(undefined);
  if (initialPreselectedCategoryRef.current === undefined) {
    const preselected = consumePreselectedCategory();
    initialPreselectedCategoryRef.current = preselected;
    if (preselected) {
      persistedCatalogState.searchQuery = '';
      persistedCatalogState.selectedCategory = preselected;
      persistedCatalogState.selectedEnvironment = 'all';
      persistedCatalogState.selectedStyle = 'all';
      persistedCatalogState.selectedManufacturer = 'all';
      persistedCatalogState.onlyInStock = false;
      persistedCatalogState.sortBy = 'featured';
      persistedCatalogState.page = 1;
      persistedCatalogState.scrollY = 0;
      persistedCatalogState.shouldRestoreScroll = false;
      persistedCatalogState.pagedProducts = null;
    }
  }

  // Filter states (restored from persisted catalog state across navigation)
  const [searchQuery, setSearchQuery] = useState(persistedCatalogState.searchQuery);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>(
    persistedCatalogState.selectedCategory
  );
  const [selectedEnvironment, setSelectedEnvironment] = useState<string>(
    persistedCatalogState.selectedEnvironment
  );
  const [selectedStyle, setSelectedStyle] = useState<string>(persistedCatalogState.selectedStyle);
  const [selectedManufacturer, setSelectedManufacturer] = useState<string>(
    persistedCatalogState.selectedManufacturer
  );
  const [onlyInStock, setOnlyInStock] = useState(persistedCatalogState.onlyInStock);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<CatalogSort>(persistedCatalogState.sortBy);

  // Pagination state (server-side, restored from persisted catalog state)
  const [page, setPage] = useState(persistedCatalogState.page);
  const [pageSize, setPageSize] = useState(persistedCatalogState.pageSize);
  const [pagedProducts, setPagedProducts] = useState<Product[] | null>(
    persistedCatalogState.pagedProducts
  );
  const [totalItems, setTotalItems] = useState<number>(persistedCatalogState.totalItems);
  const [totalPages, setTotalPages] = useState<number>(persistedCatalogState.totalPages);
  const [serverCategoryCounts, setServerCategoryCounts] = useState<Record<string, number> | null>(
    persistedCatalogState.serverCategoryCounts
  );
  const [serverTotalPublished, setServerTotalPublished] = useState<number | null>(
    persistedCatalogState.serverTotalPublished
  );
  const [isLoadingPage, setIsLoadingPage] = useState<boolean>(false);
  const isRestoringScrollRef = useRef<boolean>(false);

  // Keep persisted state synchronized with current filters & pagination
  useEffect(() => {
    persistedCatalogState.searchQuery = searchQuery;
    persistedCatalogState.selectedCategory = selectedCategory;
    persistedCatalogState.selectedEnvironment = selectedEnvironment;
    persistedCatalogState.selectedStyle = selectedStyle;
    persistedCatalogState.selectedManufacturer = selectedManufacturer;
    persistedCatalogState.onlyInStock = onlyInStock;
    persistedCatalogState.sortBy = sortBy;
    persistedCatalogState.page = page;
    persistedCatalogState.pageSize = pageSize;
  }, [
    searchQuery,
    selectedCategory,
    selectedEnvironment,
    selectedStyle,
    selectedManufacturer,
    onlyInStock,
    sortBy,
    page,
    pageSize,
  ]);

  // Track current scroll position while browsing the catalog
  useEffect(() => {
    const handleScroll = () => {
      if (isRestoringScrollRef.current) return;
      persistedCatalogState.scrollY = window.scrollY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Restore exact scroll position when returning from ProductDetailView
  useLayoutEffect(() => {
    if (!persistedCatalogState.shouldRestoreScroll) return;
    const targetY = persistedCatalogState.scrollY;

    if (targetY <= 0) {
      persistedCatalogState.shouldRestoreScroll = false;
      return;
    }

    isRestoringScrollRef.current = true;
    window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
      raf2 = window.requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
        persistedCatalogState.shouldRestoreScroll = false;
        isRestoringScrollRef.current = false;
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      isRestoringScrollRef.current = false;
    };
  }, []);

  const scrollToTopOfCatalog = () => {
    persistedCatalogState.scrollY = 0;
    persistedCatalogState.shouldRestoreScroll = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProduct = (productId: string) => {
    persistedCatalogState.scrollY = window.scrollY;
    persistedCatalogState.shouldRestoreScroll = true;
    navigateToProduct(productId);
  };

  // Fetch paginated products from server
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setIsLoadingPage(true);
      try {
        const res = await apiClient.getProductsPaginated({
          page,
          limit: pageSize,
          q: searchQuery.trim() || undefined,
          category: selectedCategory,
          environment: selectedEnvironment,
          style: selectedStyle,
          manufacturerId: selectedManufacturer,
          onlyInStock,
          sort: sortBy,
        });
        if (!active) return;
        setPagedProducts(res.products);
        setTotalItems(res.total);
        setTotalPages(res.totalPages);
        if (res.page !== page) {
          setPage(res.page);
        }
        setServerCategoryCounts(res.categoryCounts);
        setServerTotalPublished(res.totalPublished);
        persistedCatalogState.pagedProducts = res.products;
        persistedCatalogState.totalItems = res.total;
        persistedCatalogState.totalPages = res.totalPages;
        persistedCatalogState.serverCategoryCounts = res.categoryCounts;
        persistedCatalogState.serverTotalPublished = res.totalPublished;
      } catch {
        if (!active) return;
        setPagedProducts(null);
      } finally {
        if (active) setIsLoadingPage(false);
      }
    }, searchQuery.trim() ? 220 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    page,
    pageSize,
    searchQuery,
    selectedCategory,
    selectedEnvironment,
    selectedStyle,
    selectedManufacturer,
    onlyInStock,
    sortBy,
    currentUser?.id,
    products.length,
  ]);

  // Fallback client-side filtering (only used before first server response or if backend unavailable)
  const fallbackFiltered = useMemo(() => {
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

  const displayedProducts = useMemo(() => {
    if (pagedProducts !== null) return pagedProducts;
    const start = (page - 1) * pageSize;
    return fallbackFiltered.slice(start, start + pageSize);
  }, [pagedProducts, fallbackFiltered, page, pageSize]);

  const effectiveTotalItems = pagedProducts !== null ? totalItems : fallbackFiltered.length;
  const effectiveTotalPages =
    pagedProducts !== null ? totalPages : Math.max(1, Math.ceil(fallbackFiltered.length / pageSize));

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    scrollToTopOfCatalog();
  };

  const closeMobileFilters = () => setMobileFiltersOpen(false);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setPage(1);
    if (window.scrollY > 0) {
      scrollToTopOfCatalog();
    } else {
      persistedCatalogState.scrollY = 0;
      persistedCatalogState.shouldRestoreScroll = false;
    }
  };

  const handleCategorySelect = (cat: ProductCategory | 'all') => {
    setSelectedCategory(cat);
    setPage(1);
    closeMobileFilters();
    scrollToTopOfCatalog();
  };

  const handleEnvironmentSelect = (envId: string) => {
    setSelectedEnvironment(envId);
    setPage(1);
    closeMobileFilters();
    scrollToTopOfCatalog();
  };

  const handleStyleSelect = (styleId: string) => {
    setSelectedStyle(styleId);
    setPage(1);
    closeMobileFilters();
    scrollToTopOfCatalog();
  };

  const handleManufacturerSelect = (mfgId: string) => {
    setSelectedManufacturer(mfgId);
    setPage(1);
    closeMobileFilters();
    scrollToTopOfCatalog();
  };

  const handleSortChange = (nextSort: CatalogSort) => {
    setSortBy(nextSort);
    setPage(1);
    closeMobileFilters();
    scrollToTopOfCatalog();
  };

  const handleInStockToggle = (checked: boolean) => {
    setOnlyInStock(checked);
    setPage(1);
    closeMobileFilters();
    scrollToTopOfCatalog();
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedEnvironment('all');
    setSelectedStyle('all');
    setSelectedManufacturer('all');
    setOnlyInStock(false);
    setSortBy('featured');
    setPage(1);
    closeMobileFilters();
    scrollToTopOfCatalog();
  };

  const hasActiveFilters = 
    searchQuery !== '' || 
    selectedCategory !== 'all' || 
    selectedEnvironment !== 'all' || 
    selectedStyle !== 'all' || 
    selectedManufacturer !== 'all' || 
    onlyInStock;

  const countForCategory = (catId: string) =>
    serverCategoryCounts ? (serverCategoryCounts[catId] ?? 0) : products.filter((p) => p.published && p.category === catId).length;
  const totalPublishedCount =
    serverTotalPublished !== null ? serverTotalPublished : products.filter((p) => p.published).length;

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
    <div className="py-6 lg:py-8 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6">
        {/* Compact Header Row */}
        <div className="mb-5 pb-3 border-b border-[#D9D1C5]/40 flex items-center justify-between gap-4">
          <h1 className="font-serif text-2xl text-[#242424] font-normal tracking-tight">
            Coleção
          </h1>

          {/* Mobile Sidebar Toggle */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden flex items-center justify-center gap-2 px-3.5 py-2 bg-white border border-[#D9D1C5] rounded text-xs uppercase tracking-wider font-medium text-[#242424] cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#A58A60]" />
            <span>{mobileFiltersOpen ? 'Ocultar Filtros' : `Filtros${hasActiveFilters ? ' (Ativos)' : ''}`}</span>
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
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3 gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-[#242424] font-semibold">
                Categorias & Filtros
              </span>
              <div className="flex items-center gap-3">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs text-[#8C734B] hover:underline font-semibold cursor-pointer"
                  >
                    Limpar tudo
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeMobileFilters}
                  className="lg:hidden flex items-center gap-1 text-xs font-medium text-[#5A5752] hover:text-[#242424] cursor-pointer"
                  aria-label="Fechar filtros"
                >
                  <X className="w-4 h-4" />
                  <span>Fechar</span>
                </button>
              </div>
            </div>

            {/* Search */}
            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-wider text-[#5A5752] font-semibold">
                Buscar Peça
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5A5752]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Nome, código ou material..."
                  className="w-full pl-9 pr-8 py-2.5 text-sm bg-[#F7F6F2] border border-[#D9D1C5]/80 rounded text-[#242424] placeholder-[#6B6762] focus:outline-none focus:border-[#A58A60]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5A5752] hover:text-[#242424] cursor-pointer"
                    aria-label="Limpar busca"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Vertical Categories Menu */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <div className="text-xs uppercase tracking-wider text-[#5A5752] font-semibold">
                Categorias
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => handleCategorySelect('all')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded text-sm transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-[#242424] text-white font-medium'
                      : 'text-[#242424] hover:bg-[#F7F6F2]'
                  }`}
                >
                  <span>Todas as Peças</span>
                  <span className={`text-xs font-mono ${selectedCategory === 'all' ? 'text-[#D9D1C5]' : 'text-[#5A5752]'}`}>
                    {totalPublishedCount}
                  </span>
                </button>
                {categories.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategorySelect(cat.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded text-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#242424] text-white font-medium'
                          : 'text-[#242424] hover:bg-[#F7F6F2]'
                      }`}
                    >
                      <span className="truncate pr-2">{cat.name}</span>
                      <span className={`text-xs font-mono shrink-0 ${active ? 'text-[#D9D1C5]' : 'text-[#5A5752]'}`}>
                        {countForCategory(cat.id)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Environment Filter */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <div className="text-xs uppercase tracking-wider text-[#5A5752] font-semibold">
                Ambiente
              </div>
              <div className="space-y-1">
                {environments.map((env) => {
                  const active = selectedEnvironment === env.id;
                  return (
                    <button
                      key={env.id}
                      type="button"
                      onClick={() => handleEnvironmentSelect(env.id)}
                      className={`w-full text-left px-3 py-2 rounded text-sm transition-colors flex items-center justify-between cursor-pointer ${
                        active
                          ? 'bg-[#F7F6F2] text-[#242424] font-semibold border border-[#A58A60]/70'
                          : 'text-[#5A5752] hover:text-[#242424] hover:bg-[#F7F6F2]/60'
                      }`}
                    >
                      <span>{env.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-[#A58A60]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Style Filter */}
            <div className="space-y-2 border-t border-[#F7F6F2] pt-5">
              <label className="block text-xs uppercase tracking-wider text-[#5A5752] font-semibold">
                Estilo
              </label>
              <select
                value={selectedStyle}
                onChange={(e) => handleStyleSelect(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F7F6F2] border border-[#D9D1C5]/80 rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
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
              <label className="block text-xs uppercase tracking-wider text-[#5A5752] font-semibold">
                Fabricante
              </label>
              <select
                value={selectedManufacturer}
                onChange={(e) => handleManufacturerSelect(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F7F6F2] border border-[#D9D1C5]/80 rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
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
              <label className="block text-xs uppercase tracking-wider text-[#5A5752] font-semibold">
                Ordenar Coleção
              </label>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value as CatalogSort)}
                className="w-full px-3 py-2.5 bg-[#F7F6F2] border border-[#D9D1C5]/80 rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
              >
                <option value="featured">Destaques ORO CASA</option>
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
              <label className="flex items-center gap-2.5 text-sm text-[#242424] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => handleInStockToggle(e.target.checked)}
                  className="rounded border-[#D9D1C5] text-[#A58A60] focus:ring-0 w-4 h-4"
                />
                <span>Apenas Pronta Entrega</span>
              </label>
            </div>

            {/* Mobile Apply / View Results Button */}
            <div className="lg:hidden pt-3 border-t border-[#F7F6F2]">
              <button
                type="button"
                onClick={closeMobileFilters}
                className="w-full py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
              >
                Ver {effectiveTotalItems} {effectiveTotalItems === 1 ? 'peça encontrada' : 'peças encontradas'}
              </button>
            </div>
          </aside>

          {/* RIGHT MAIN AREA: Counter & Product Grid */}
          <div className="flex-1 min-w-0 space-y-6 w-full scroll-mt-24">
            {/* Results counter and comparison indicator */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#5A5752] bg-white px-4 py-3.5 rounded border border-[#D9D1C5]/50">
              <div className="flex items-center gap-2">
                <span>
                  Exibindo <span className="font-semibold text-[#242424]">{displayedProducts.length}</span> de{' '}
                  <span className="font-semibold text-[#242424]">{effectiveTotalItems}</span>{' '}
                  {effectiveTotalItems === 1 ? 'peça de mobiliário' : 'peças de mobiliário'}
                </span>
                {isLoadingPage && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A58A60]" />}
              </div>
              {comparatorIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="flex items-center gap-1.5 text-[#242424]">
                    <Scale className="w-3.5 h-3.5 text-[#A58A60]" />
                    <span>
                      {comparatorIds.length === 1
                        ? '1 produto no comparador · Selecione outro para comparar'
                        : `${comparatorIds.length} produtos selecionados`}
                    </span>
                  </span>
                  {comparatorIds.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentView('portal-comparator');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-3 py-1 bg-[#242424] hover:bg-[#A58A60] text-white rounded text-xs uppercase tracking-wider font-medium transition-colors cursor-pointer"
                    >
                      Comparar Agora
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearComparator}
                    className="text-xs text-[#5A5752] hover:text-red-600 underline cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
              )}
            </div>

            {/* Product Grid */}
            {displayedProducts.length > 0 ? (
              <div className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 transition-opacity duration-200 ${isLoadingPage ? 'opacity-65' : 'opacity-100'}`}>
                {displayedProducts.map((product) => {
                  const favorite = isFavorite(product.id);
                  const inCompare = comparatorIds.includes(product.id);
                  const category = categories.find((c) => c.id === product.category);

                  return (
                    <div
                      key={product.id}
                      className={`group flex flex-col justify-between bg-white rounded border overflow-hidden transition-all duration-300 hover:shadow-xs ${
                        inCompare
                          ? 'border-[#A58A60] ring-1 ring-[#A58A60]/25'
                          : 'border-[#D9D1C5]/50 hover:border-[#A58A60]/70'
                      }`}
                    >
                      {/* Image Viewport */}
                      <div
                        onClick={() => handleOpenProduct(product.id)}
                        className="relative aspect-[4/3] bg-[#EFECE6] overflow-hidden cursor-pointer"
                      >
                        <img
                          src={getThumbnailUrl(product.images[0], 'card')}
                          alt={product.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />

                        {/* Stock indicator badge */}
                        <div className="absolute top-3 left-3">
                          {product.inStock ? (
                            <span className="text-xs tracking-wider uppercase bg-white/95 text-[#242424] px-2.5 py-0.5 rounded-xs backdrop-blur-xs font-medium">
                              Pronta Entrega
                            </span>
                          ) : (
                            <span className="text-xs tracking-wider uppercase bg-[#242424]/85 text-white px-2.5 py-0.5 rounded-xs backdrop-blur-xs font-medium">
                              Produção ({product.leadTimeWeeks} sem.)
                            </span>
                          )}
                        </div>

                        {/* Always-visible Favorite Star Action */}
                        <div className="absolute top-3 right-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(product.id);
                            }}
                            className={`p-2 rounded-full backdrop-blur-xs transition-colors shadow-xs flex items-center justify-center cursor-pointer ${
                              favorite
                                ? 'bg-[#242424] text-white'
                                : 'bg-white/95 text-[#242424] hover:bg-[#242424] hover:text-white border border-[#D9D1C5]/70'
                            }`}
                            title={favorite ? 'Remover dos Favoritos' : 'Salvar nos Favoritos'}
                            aria-label={favorite ? 'Remover dos Favoritos' : 'Salvar nos Favoritos'}
                            aria-pressed={favorite}
                          >
                            <Star className={`w-4 h-4 ${favorite ? 'fill-[#D9B982] text-[#D9B982]' : ''}`} />
                          </button>
                        </div>

                        {/* 3D badge indicator */}
                        {(product.model_3d_status === 'ready' || Boolean(product.model_3d_url)) && (
                          <div className="absolute bottom-2.5 left-2.5">
                            <span className="text-xs tracking-wider uppercase bg-[#242424]/85 text-white px-2 py-0.5 rounded-xs backdrop-blur-xs font-medium flex items-center gap-1 border border-white/10 shadow-xs">
                              <Box className="w-3.5 h-3.5 text-[#D9B982]" />
                              <span>3D 360°</span>
                            </span>
                          </div>
                        )}

                        {/* Selected for Comparison Badge (always visible when selected) */}
                        {inCompare && (
                          <div className="absolute bottom-2.5 right-2.5">
                            <span className="text-xs tracking-wider uppercase bg-[#8C734B] text-white px-2 py-0.5 rounded-xs font-medium flex items-center gap-1 shadow-xs">
                              <Check className="w-3.5 h-3.5" />
                              <span>Na comparação</span>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Metadata and Details */}
                      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs text-[#5A5752] uppercase tracking-wider">
                            <span>{category?.name || 'Mobiliário'}</span>
                            <span className="font-mono">{product.code}</span>
                          </div>

                          <h3
                            onClick={() => handleOpenProduct(product.id)}
                            className="font-serif text-xl text-[#242424] font-medium hover:text-[#A58A60] transition-colors cursor-pointer"
                          >
                            {product.name}
                          </h3>

                          <p className="text-sm text-[#5A5752] line-clamp-2 leading-relaxed font-normal">
                            {product.shortDescription}
                          </p>

                          <div className="text-xs text-[#5A5752] pt-1">
                            <span className="text-[#242424] font-medium">Medidas:</span> {product.dimensions.widthCm} × {product.dimensions.heightCm} × {product.dimensions.depthCm} cm
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#F7F6F2] space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            {currentUser ? (
                              <div className="font-mono text-sm font-semibold text-[#242424] tabular-nums truncate">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.price)}
                              </div>
                            ) : (
                              <span className="text-xs text-[#8C734B] tracking-wider uppercase font-semibold">
                                Sob Consulta
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => handleOpenProduct(product.id)}
                              className="px-3 py-1.5 bg-[#242424] hover:bg-[#A58A60] text-white rounded text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                            >
                              <span>Ver Detalhes</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openAddToLibraryModal(product.id);
                              }}
                              className="px-2.5 py-2 rounded border border-[#D9D1C5]/90 bg-[#F7F6F2] hover:border-[#A58A60] hover:bg-[#EFECE6] text-[#242424] transition-colors cursor-pointer flex items-center justify-center gap-1.5 text-xs font-medium"
                              title="Salvar móvel em uma Biblioteca"
                            >
                              <BookOpen className="w-3.5 h-3.5 text-[#8C734B] shrink-0" />
                              <span>Biblioteca</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleComparator(product.id);
                              }}
                              className={`px-2.5 py-2 rounded border transition-colors cursor-pointer flex items-center justify-center gap-1.5 text-xs font-medium ${
                                inCompare
                                  ? 'bg-[#A58A60] border-[#A58A60] text-white hover:bg-[#242424] hover:border-[#242424]'
                                  : 'bg-[#F7F6F2] border-[#D9D1C5]/90 text-[#242424] hover:border-[#A58A60] hover:bg-[#EFECE6]'
                              }`}
                              title={inCompare ? 'Já faz parte da comparação · Clique para remover' : 'Selecionar para comparar'}
                              aria-label={inCompare ? 'Remover da comparação' : 'Selecionar para comparar'}
                              aria-pressed={inCompare}
                            >
                              <Scale className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{inCompare ? 'Comparando' : 'Comparar'}</span>
                              {inCompare && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : isLoadingPage ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3 text-sm text-[#5A5752] bg-white rounded border border-[#D9D1C5]/50">
                <Loader2 className="w-6 h-6 animate-spin text-[#A58A60]" />
                <span>Carregando coleção...</span>
              </div>
            ) : (
              <div className="bg-white border border-[#D9D1C5]/40 rounded p-12 text-center space-y-4">
                <h3 className="font-serif text-2xl text-[#242424]">Nenhuma peça encontrada</h3>
                <p className="text-sm text-[#5A5752] max-w-md mx-auto">
                  Nenhum produto corresponde aos filtros selecionados. Tente limpar os filtros ou fazer uma nova busca.
                </p>
                <button
                  onClick={resetFilters}
                  className="px-5 py-2.5 bg-[#242424] text-white text-xs sm:text-sm uppercase tracking-wider rounded hover:bg-[#A58A60] transition-colors cursor-pointer"
                >
                  Restaurar Catálogo
                </button>
              </div>
            )}

            {/* Pagination Footer */}
            <PaginationBar
              page={page}
              totalPages={effectiveTotalPages}
              totalItems={effectiveTotalItems}
              pageSize={pageSize}
              itemLabelSingular="peça"
              itemLabelPlural="peças"
              onPageChange={handlePageChange}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(1);
                scrollToTopOfCatalog();
              }}
              pageSizeOptions={[12, 24, 48]}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
