import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowRight } from 'lucide-react';
import { ProductCategory } from '../../types/index.ts';

export const CategoriesSection: React.FC = () => {
  const { categories, setCurrentView } = useApp();

  const handleCategoryClick = (categoryId: ProductCategory) => {
    // Navigate to catalog
    setCurrentView('catalog');
    // Save selected filter in sessionStorage/state
    sessionStorage.setItem('oro_selected_category', categoryId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="py-20 lg:py-28 bg-[#F7F6F2] border-b border-[#D9D1C5]/30">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-[0.25em] text-[#8C734B] font-semibold">
              Categorias em Destaque
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal tracking-tight">
              A Coleção Oro Casa
            </h2>
          </div>
          <button
            onClick={() => {
              sessionStorage.removeItem('oro_selected_category');
              setCurrentView('catalog');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-xs sm:text-sm uppercase tracking-[0.12em] text-[#5A5752] hover:text-[#242424] font-medium flex items-center gap-1.5 transition-colors group cursor-pointer self-start md:self-end"
          >
            <span>Ver Catálogo Completo</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* 4 Large Editorial Category Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => handleCategoryClick(cat.id)}
              className="group relative h-[420px] overflow-hidden rounded bg-[#242424] cursor-pointer shadow-xs transition-transform duration-300 hover:-translate-y-1"
            >
              {cat.image && (
                <img
                  src={cat.image}
                  alt={cat.name}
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
      </div>
    </section>
  );
};
