import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCategory } from '../../types/index.ts';
import { getThumbnailUrl } from '../../lib/imageUtils.ts';

export const CategoriesSection: React.FC = () => {
  const { categories, setCurrentView } = useApp();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollContainerRef.current;
    if (!el) return;

    const handleResize = () => updateScrollState();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [categories.length, updateScrollState]);

  const handleScrollBy = (direction: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = Math.max(280, el.clientWidth * 0.75);
    el.scrollBy({
      left: direction === 'right' ? distance : -distance,
      behavior: 'smooth',
    });
  };

  const handleCategoryClick = (categoryId: ProductCategory) => {
    setCurrentView('catalog');
    sessionStorage.setItem('oro_selected_category', categoryId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasOverflow = canScrollLeft || canScrollRight;

  return (
    <section className="py-20 lg:py-28 bg-[#F7F6F2] border-b border-[#D9D1C5]/30">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-[0.25em] text-[#8C734B] font-semibold">
              Categorias em Destaque
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal tracking-tight">
              A Coleção Oro Casa
            </h2>
          </div>

          <div className="flex items-center gap-4 self-start md:self-end">
            {hasOverflow && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleScrollBy('left')}
                  disabled={!canScrollLeft}
                  aria-label="Categorias anteriores"
                  title="Ver categorias anteriores"
                  className="w-9 h-9 rounded-full border border-[#D9D1C5] bg-white hover:border-[#242424] hover:bg-[#242424] hover:text-white text-[#242424] disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleScrollBy('right')}
                  disabled={!canScrollRight}
                  aria-label="Próximas categorias"
                  title="Ver mais categorias"
                  className="w-9 h-9 rounded-full border border-[#D9D1C5] bg-white hover:border-[#242424] hover:bg-[#242424] hover:text-white text-[#242424] disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem('oro_selected_category');
                setCurrentView('catalog');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs sm:text-sm uppercase tracking-[0.12em] text-[#5A5752] hover:text-[#242424] font-medium flex items-center gap-1.5 transition-colors group cursor-pointer"
            >
              <span>Ver Catálogo Completo</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>

        {/* Single Horizontal Row of Editorial Category Cards */}
        <div
          ref={scrollContainerRef}
          onScroll={updateScrollState}
          className="flex gap-6 overflow-x-auto pb-3 scroll-smooth snap-x snap-mandatory [scrollbar-width:thin] [scrollbar-color:#D9D1C5_transparent]"
        >
          {categories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => handleCategoryClick(cat.id)}
              className="group relative shrink-0 w-[82%] sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)] h-[420px] overflow-hidden rounded bg-[#242424] cursor-pointer shadow-xs transition-transform duration-300 hover:-translate-y-1 snap-start"
            >
              {cat.image && (
                <img
                  src={getThumbnailUrl(cat.image, 'card')}
                  alt={cat.name}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center filter brightness-[0.9] group-hover:scale-105 group-hover:brightness-[0.98] transition-all duration-700"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

              <div className="absolute bottom-0 left-0 right-0 p-6 text-white space-y-2">
                <span className="text-xs tracking-[0.18em] uppercase text-[#E6DFD3]">
                  Explorar Linha
                </span>
                <h3 className="font-serif text-2xl font-normal leading-snug text-white group-hover:text-[#D9D1C5] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs sm:text-[13px] text-[#E6DFD3] line-clamp-2 leading-relaxed font-normal">
                  {cat.subtitle}
                </p>
                <div className="pt-2 flex items-center gap-1.5 text-xs uppercase tracking-wider font-medium text-[#D9B982] group-hover:text-white transition-colors">
                  <span>Ver Móveis</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {hasOverflow && (
          <p className="text-xs text-[#77746F] mt-2 text-right">
            Role para o lado ou use as setas acima para ver todas as {categories.length} categorias
          </p>
        )}
      </div>
    </section>
  );
};
