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
            <span className="text-[11px] uppercase tracking-[0.3em] text-[#A58A60] font-semibold">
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
            className="text-xs uppercase tracking-[0.15em] text-[#77746F] hover:text-[#242424] flex items-center gap-1.5 transition-colors group cursor-pointer self-start md:self-end"
          >
            <span>Ver Catálogo Completo</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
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
              <img
                src={cat.image}
                alt={cat.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center filter brightness-[0.9] group-hover:scale-105 group-hover:brightness-[0.98] transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              
              <div className="absolute bottom-0 left-0 right-0 p-6 text-white space-y-2">
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#D9D1C5]">
                  Explorar Linha
                </span>
                <h3 className="font-serif text-xl sm:text-2xl font-normal leading-snug text-white group-hover:text-[#D9D1C5] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-[11px] text-[#A8A5A0] line-clamp-2 leading-relaxed font-light">
                  {cat.subtitle}
                </p>
                <div className="pt-2 flex items-center gap-1 text-[11px] uppercase tracking-wider text-[#A58A60] group-hover:text-white transition-colors">
                  <span>Acessar Peças</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
